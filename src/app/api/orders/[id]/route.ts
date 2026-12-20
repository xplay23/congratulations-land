import { NextRequest, NextResponse } from "next/server";
import { existsSync } from "node:fs";
import path from "node:path";
import { getPayload } from "@engine/lib/payload";
import { localizeSantaAdvice } from "@/lib/video/santa-labels";
import {
  cleanupExpiredOrders,
  getOrderById,
  markOrderPaid,
  setOrderMonoInvoice,
} from "@/lib/db";
import { sendPaidOrderEmail } from "@/lib/email/mailer";
import { getProgressLabel } from "@/lib/i18n";
import { fetchMonoInvoiceStatus, isMonoSandboxMode } from "@/lib/payments/mono";
import {
  getOrCreateSessionId,
  getVerifiedEmailFromCookie,
  isAdminAuthenticated,
} from "@/lib/session";
import { assertSafeId, getOrderDirs } from "@/lib/storage";
import { getTelegramBotUsername } from "@/lib/telegram/bot";
import { triggerStorybookFinalization } from "@/lib/storybook/pipeline";
import { getAppBaseUrl } from "@/lib/url";
import { getVideoTemplateBySlug } from "@/lib/video/manifest-builder";
import type { StorybookResult, VideoOrderPayload, VideoResult } from "@/lib/types";
import { getPlatformLimits } from "@/lib/settings";
import { resolveOrderFeedback } from "@/lib/order-feedback";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await cleanupExpiredOrders();
    const { id } = await context.params;
    let order = await getOrderById(assertSafeId(id));
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Reconcile Plata by mono status on redirect back (essential for localhost or missed webhooks)
    if (
      order.status === "preview_ready" &&
      order.monoInvoiceId &&
      !order.monoInvoiceId.startsWith("sandbox_")
    ) {
      try {
        const mono = await fetchMonoInvoiceStatus(order.monoInvoiceId);
        const sr = order.result as StorybookResult | null;
        const needsStage2 =
          order.productType === "storybook" && sr?.generationStage !== "complete";

        if (mono.status === "hold" || (mono.status === "success" && needsStage2)) {
          const started = await triggerStorybookFinalization(
            order.id,
            getAppBaseUrl(req),
            mono.status,
            mono.receiptUrl || null
          );
          if (started) {
            order = started;
          }
        } else if (mono.status === "success") {
          const updated = await markOrderPaid(order.id, "success", mono.receiptUrl || null);
          if (updated) {
            order = updated;
            try {
              await sendPaidOrderEmail({ order: updated, baseUrl: getAppBaseUrl(req) });
            } catch (mailErr) {
              console.error("[order-get] email error:", mailErr);
            }
          }
        } else if (mono.status && mono.status !== order.monoStatus) {
          await setOrderMonoInvoice(
            order.id,
            order.monoInvoiceId,
            order.monoPaymentUrl || "",
            mono.status
          );
          order = { ...order, monoStatus: mono.status };
        }
      } catch (monoErr) {
        console.warn("[order-get] mono status check skipped:", monoErr);
      }
    }

    const queryToken = req.nextUrl.searchParams.get("token") || "";
    const { sessionId } = await getOrCreateSessionId();
    const verifiedEmail = await getVerifiedEmailFromCookie();

    const isAdmin = await isAdminAuthenticated();

    const canDownload =
      order.status === "paid" &&
      (isAdmin ||
        queryToken === order.accessToken ||
        sessionId === order.sessionId ||
        (Boolean(verifiedEmail) &&
          Boolean(order.customerEmail) &&
          verifiedEmail === order.customerEmail?.toLowerCase()));

    let safeResult: Record<string, unknown> | null = null;
    if (order.result) {
      if (order.productType === "storybook") {
        const sr = order.result as StorybookResult;
        safeResult = {
          generationStage: sr.generationStage || "complete",
          title: sr.title,
          subtitle: sr.subtitle,
          dedication: sr.dedication,
          modeUsed: sr.modeUsed,
          writerNotes: sr.writerNotes,
          coverPreviewUrl: `/api/orders/${order.id}/preview-asset?file=${encodeURIComponent(sr.coverPreviewFile)}`,
          previewPdfUrl: `/api/orders/${order.id}/preview-asset?file=${encodeURIComponent(sr.previewPdfFile)}`,
          pages: sr.pages.map((p) => ({
            pageNumber: p.pageNumber,
            heading: p.heading,
            text: p.text,
            textZone: p.textZone,
            imageRevision: p.imageRevision || 1,
            previewImageUrl: p.previewImageFile
              ? `/api/orders/${order.id}/preview-asset?file=${encodeURIComponent(p.previewImageFile)}`
              : null,
          })),
        };
      } else {
        const vr = order.result as VideoResult;
        const vp = order.payload as VideoOrderPayload;
        let parentAdviceTitle: string | undefined;
        let parentAdviceText: string | undefined;
        if (vp?.templateSlug) {
          const tpl = await getVideoTemplateBySlug(vp.templateSlug, order.lang).catch(
            () => null
          );
          if (tpl) {
            parentAdviceTitle = tpl.parentAdviceTitle || undefined;
            parentAdviceText = tpl.slug === "santa-letter" && order.lang === "uk" && tpl.parentAdviceText
              ? localizeSantaAdvice(tpl.parentAdviceText)
              : tpl.parentAdviceText || undefined;
          }
        }
        safeResult = {
          scriptLines: vr.scriptLines,
          modeUsed: vr.modeUsed,
          previewVideoUrl: `/api/orders/${order.id}/preview-asset?file=${encodeURIComponent(vr.previewVideoFile)}`,
          ...(parentAdviceTitle ? { parentAdviceTitle } : {}),
          ...(parentAdviceText ? { parentAdviceText } : {}),
        };
      }
    }

    const isExpired = Boolean(order.expiresAt && new Date(order.expiresAt).getTime() < Date.now());
    const requestedLocale = req.nextUrl.searchParams.get("locale");
    const locale = requestedLocale === "ru" || requestedLocale === "uk" ? requestedLocale : order.lang;
    let orderFeedback;
    if (canDownload && order.productType === "video") {
      const video = order.result as VideoResult | null;
      const cleanFile = video?.cleanVideoFile;
      const hasVideo = !isExpired && typeof cleanFile === "string" && Boolean(cleanFile)
        && existsSync(path.join(getOrderDirs(order.id).clean, cleanFile));
      try {
        const payload = await getPayload();
        const settings = await payload.findGlobal({
          slug: "payment-settings", locale, fallbackLocale: false, select: { support: true, reviews: true },
        });
        orderFeedback = resolveOrderFeedback(settings, locale, hasVideo);
      } catch (error) {
        console.warn("[orders] Could not load order feedback settings", error);
      }
    }

    return NextResponse.json({
      id: order.id,
      productType: order.productType,
      lang: order.lang,
      status: order.status,
      progressStep: order.progressStep,
      progressLabel: getProgressLabel(order.progressStep, order.lang),
      progressPercent: order.progressPercent,
      payload: order.payload,
      result: safeResult,
      aiEditsUsed: order.aiEditsUsed,
      aiEditsLimit: order.aiEditsLimit,
      priceKopiykas: order.priceKopiykas,
      monoStatus: order.monoStatus,
      receiptUrl: order.receiptUrl,
      customerEmail: order.customerEmail || verifiedEmail || null,
      expiresAt: order.expiresAt,
      retentionDays: order.status === "preview_ready" ? (await getPlatformLimits()).orderRetentionDays : undefined,
      isExpired,
      orderFeedback,
      isSandboxPayment: order.monoInvoiceId
        ? order.monoInvoiceId.startsWith("sandbox_")
        : await isMonoSandboxMode(),
      telegramBotEnabled: Boolean(await getTelegramBotUsername()),
      downloadUrl: canDownload
        ? `/api/orders/${order.id}/download?token=${encodeURIComponent(order.accessToken)}`
        : null,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    });
  } catch (err) {
    console.error("[orders] Failed loading order", err);
    return NextResponse.json({ error: "Failed loading order" }, { status: 400 });
  }
}

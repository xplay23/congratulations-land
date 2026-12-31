import fs from "node:fs";
import path from "node:path";
import {
  claimOrderFinalization,
  completeOrderGeneration,
  failOrderGeneration,
  getDb,
  savePartialStorybookResult,
  updateOrderProgress,
} from "@/lib/db";
import { settleBook, withPaymentLock } from "@/lib/payments/orders";

import { deleteUploadFile, getOrderDirs, resolveUploadPath } from "@/lib/storage";
import { AiCostTracker } from "@/lib/ai-cost";
import type { OrderRecord, StorybookOrderPayload, StorybookResult } from "@/lib/types";
import { generateThreeStepStory } from "./writer";
import { extractPhotoVisualPassports } from "./vision";
import {
  generateCanonicalAnchor,
  generateCompanionAnchor,
  generatePreviewBookIllustrations,
  generateRemainingBookIllustrations,
  runSequenceConsistencyCheckAndRepair,
} from "./illustrator";
import { buildStorybookPdf } from "./pdf";

/**
 * Stage 1 (pre-payment preview): extracts factual Vision traits from any uploaded photos,
 * builds full story text + VisualBible + directed scene briefs, generates canonical anchor(s),
 * cover, and the first 2 preview pages, then builds the watermarked preview PDF.
 */
export async function runStorybookPipeline(
  orderId: string,
  payload: StorybookOrderPayload
): Promise<void> {
  const costTracker = new AiCostTracker();
  try {
    const { clean, preview } = getOrderDirs(orderId);

    const db = await getDb();
    const { rows } = await db.query("SELECT draft FROM app.book_work WHERE order_id=$1", [orderId]);
    const saved = rows[0]?.draft as Awaited<ReturnType<typeof generateThreeStepStory>> | null;
    const anchor = path.join(clean, "anchor.png");
    const companion = path.join(clean, "companion_anchor.png");
    const reuseAnchor = saved && fs.existsSync(anchor) && !resolveUploadPath(payload.photoUploadId);
    const reuseCompanion = saved && fs.existsSync(companion) && !resolveUploadPath(payload.companionPhotoUploadId);
    if ((payload.photoUploadId && !reuseAnchor && !resolveUploadPath(payload.photoUploadId)) ||
        (payload.companionPhotoUploadId && !reuseCompanion && !resolveUploadPath(payload.companionPhotoUploadId))) {
      throw new Error("Source photo unavailable, please upload again");
    }
    let written = saved;
    if (!written) {
      await updateOrderProgress(orderId, "photo_vision", 8);
      const passports = await extractPhotoVisualPassports(payload, costTracker);
      written = await generateThreeStepStory(payload, (step, pct) => {
        void updateOrderProgress(orderId, step, pct).catch(() => undefined);
      }, passports, costTracker);
      await db.query("UPDATE app.book_work SET draft=$2 WHERE order_id=$1", [orderId, JSON.stringify(written)]);
    }

    await updateOrderProgress(orderId, "anchor_portrait", 45);
    const anchorPath = reuseAnchor ? anchor : await generateCanonicalAnchor({
      payload,
      visualBible: written.visualBible,
      cleanDir: clean,
      costTracker,
    });
    // Child photo is no longer needed once canonical portrait anchor is created
    deleteUploadFile(payload.photoUploadId);

    const companionAnchorPath = reuseCompanion ? companion : await generateCompanionAnchor({
      payload,
      visualBible: written.visualBible,
      cleanDir: clean,
      costTracker,
    });
    // Family/pet photo is no longer needed once companion anchor is created
    deleteUploadFile(payload.companionPhotoUploadId);

    await updateOrderProgress(orderId, "illustrations_preview", 52);
    const art = await generatePreviewBookIllustrations({
      payload,
      visualBible: written.visualBible,
      coverPrompt: written.coverPrompt,
      pages: written.pages,
      anchorPath,
      companionAnchorPath,
      cleanDir: clean,
      previewDir: preview,
      costTracker,
      onProgress: (done, total) => {
        const pct = 52 + Math.round((done / Math.max(1, total)) * 36);
        void updateOrderProgress(orderId, "illustrations_preview", pct).catch(
          () => undefined
        );
      },
    });

    await updateOrderProgress(orderId, "pdf_compile", 92);
    const previewPdfFile = "book_preview.pdf";
    const cleanPdfFile = "book_clean.pdf";

    const result: StorybookResult = {
      generationStage: "preview_partial",
      title: written.title,
      subtitle: written.subtitle,
      dedication: payload.dedication?.trim() || undefined,
      visualBible: written.visualBible,
      anchorImageFile: path.basename(anchorPath),
      companionAnchorFile: companionAnchorPath ? path.basename(companionAnchorPath) : undefined,
      coverPrompt: written.coverPrompt,
      coverCleanFile: art.coverCleanFile,
      coverPreviewFile: art.coverPreviewFile,
      pages: art.pages,
      previewPdfFile,
      cleanPdfFile,
      modeUsed: written.modeUsed,
      writerNotes: written.writerNotes,
    };

    await buildStorybookPdf({
      result,
      layoutMode: payload.layoutMode,
      lang: payload.lang,
      cleanDir: clean,
      previewDir: preview,
      mode: "preview",
      outPath: path.join(preview, previewPdfFile),
    });

    await completeOrderGeneration(orderId, result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Storybook generation failed";
    console.error(`[storybook:${orderId}]`, err);
    await failOrderGeneration(orderId, message);
  } finally {
    await costTracker.flushToOrder(orderId).catch((e) => {
      console.error(`[storybook:${orderId}] cost flush error:`, e);
    });
    deleteUploadFile(payload.photoUploadId);
    deleteUploadFile(payload.companionPhotoUploadId);
  }
}

export async function runStorybookFinalizationWorker(
  order: OrderRecord
): Promise<void> {
  const costTracker = new AiCostTracker();
  try {
    const payload = order.payload as StorybookOrderPayload;
    const current = order.result as StorybookResult | null;
    if (!current) {
      throw new Error("Missing Stage 1 storybook draft");
    }

    const { clean, preview } = getOrderDirs(order.id);
    if (current.generationStage === "complete" && fs.existsSync(path.join(clean, current.cleanPdfFile))) {
      await settleBook(order.id);
      return;
    }
    const anchorPath = path.join(clean, current.anchorImageFile || "anchor.png");
    const companionAnchorPath = current.companionAnchorFile
      ? path.join(clean, current.companionAnchorFile)
      : null;

    const coverCleanPath = current.coverCleanFile
      ? path.join(clean, current.coverCleanFile)
      : path.join(clean, "cover.png");

    let workingResult: StorybookResult = {
      ...current,
      generationStage: "finalizing",
    };

    const renderedPages = await generateRemainingBookIllustrations({
      payload,
      visualBible: current.visualBible,
      pages: current.pages,
      anchorPath,
      companionAnchorPath,
      coverCleanPath,
      cleanDir: clean,
      previewDir: preview,
      costTracker,
      onPageComplete: async (updatedPages, done, totalRemaining) => {
        const pct = 55 + Math.round((done / Math.max(1, totalRemaining)) * 31);
        workingResult = {
          ...workingResult,
          pages: updatedPages,
        };
        await savePartialStorybookResult(order.id, workingResult, pct);
        void costTracker.flushToOrder(order.id).catch(() => undefined);
      },
    });

    await updateOrderProgress(order.id, "illustrations_sequence_qa", 88);
    const seqCheck = await runSequenceConsistencyCheckAndRepair({
      payload,
      visualBible: current.visualBible,
      pages: renderedPages,
      anchorPath,
      companionAnchorPath,
      coverCleanPath,
      cleanDir: clean,
      previewDir: preview,
      costTracker,
    });
    const completedPages = seqCheck.pages;
    const extraNotes = [...(workingResult.writerNotes || [])];
    if (seqCheck.repairedPageNumber) {
      extraNotes.push(
        `[sequence-qa] score=${(seqCheck.sequenceScore ?? 0).toFixed(2)}, repaired page ${seqCheck.repairedPageNumber}`
      );
    }

    await updateOrderProgress(order.id, "pdf_compile", 92);

    const finalResult: StorybookResult = {
      ...workingResult,
      generationStage: "complete",
      pages: completedPages,
      writerNotes: extraNotes.length > 0 ? extraNotes : workingResult.writerNotes,
    };

    await buildStorybookPdf({
      result: finalResult,
      layoutMode: payload.layoutMode,
      lang: payload.lang,
      cleanDir: clean,
      previewDir: preview,
      mode: "preview",
      outPath: path.join(preview, finalResult.previewPdfFile),
    });

    await buildStorybookPdf({
      result: finalResult,
      layoutMode: payload.layoutMode,
      lang: payload.lang,
      cleanDir: clean,
      previewDir: preview,
      mode: "clean",
      outPath: path.join(clean, finalResult.cleanPdfFile),
    });

    await savePartialStorybookResult(order.id, finalResult, 97);

    await settleBook(order.id);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Post-payment finalization failed";
    console.error(`[storybook-finalize:${order.id}]`, err);
    await failOrderGeneration(order.id, message);
  } finally {
    await costTracker.flushToOrder(order.id).catch((e) => {
      console.error(`[storybook-finalize:${order.id}] cost flush error:`, e);
    });
  }
}

// The durable generating state is the queue. The polling worker owns execution.
export async function triggerStorybookFinalization(
  orderId: string,
  _baseUrl: string,
  monoStatus: string,
  receiptUrl?: string | null
): Promise<OrderRecord | null> {
  return withPaymentLock(orderId, async current => {
    if (current.status === "generating" || current.status === "paid") return current;
    if (!current.monoInvoiceId || (!current.monoInvoiceId.startsWith("sandbox_") &&
        !["hold","success"].includes(current.monoStatus || ""))) return null;
    return claimOrderFinalization(orderId, monoStatus, receiptUrl);
  });
}

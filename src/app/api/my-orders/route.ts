import { NextResponse } from "next/server";
import { cleanupExpiredOrders, getOrdersByEmail } from "@/lib/db";
import { clearVerifiedEmailCookie, getVerifiedEmailFromCookie } from "@/lib/session";
import { listPhotoOrdersForCustomer } from "@/lib/photo-animation/orders";
import { listAlbumOrdersForCustomer } from "@/lib/photo-album/orders";
import type { StorybookResult } from "@/lib/types";

function extractOrderChildName(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const obj = payload as Record<string, unknown>;
  if (typeof obj.childName === "string" && obj.childName.trim()) {
    return obj.childName.trim();
  }
  const nested = obj.fields;
  if (nested && typeof nested === "object") {
    const rec = nested as Record<string, unknown>;
    if (typeof rec.childName === "string" && rec.childName.trim()) {
      return rec.childName.trim();
    }
    if (typeof rec.name === "string" && rec.name.trim()) {
      return rec.name.trim();
    }
  }
  return null;
}

export async function GET() {
  await cleanupExpiredOrders();
  const email = await getVerifiedEmailFromCookie();
  if (!email) {
    return NextResponse.json({ authenticated: false, email: null, orders: [] });
  }

  const orders = (await getOrdersByEmail(email)).filter(o => String(o.productType) !== "photo_album").map((o) => {
    const daysLeft = Math.max(
      0,
      Math.ceil((new Date(o.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    );
    const title =
      o.productType === "storybook"
        ? (o.result as StorybookResult | null)?.title ||
          (o.lang === "uk" ? "Персональна казка PDF" : "Персональная сказка PDF")
        : o.lang === "uk"
        ? "Відеопривітання від Святого Миколая"
        : "Видеопоздравление от Святого Николая";

    return {
      id: o.id,
      productType: o.productType,
      lang: o.lang,
      status: o.status,
      title,
      childName: extractOrderChildName(o.payload),
      priceKopiykas: o.priceKopiykas,
      createdAt: o.createdAt,
      expiresAt: o.expiresAt,
      daysLeft,
      orderUrl: `/orders/${o.id}?token=${encodeURIComponent(o.accessToken)}`,
      downloadUrl:
        o.status === "paid"
          ? `/api/orders/${o.id}/download?token=${encodeURIComponent(o.accessToken)}`
          : null,
    };
  });

  return NextResponse.json({
    authenticated: true,
    email,
    orders: [...orders, ...await listPhotoOrdersForCustomer(email), ...await listAlbumOrdersForCustomer(email)].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  });
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  return clearVerifiedEmailCookie(res);
}

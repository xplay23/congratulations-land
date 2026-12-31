import { NextRequest, NextResponse } from "next/server";
import { getOrderByInvoiceId } from "@/lib/db";
import { reconcileOrder } from "@/lib/payments/orders";
import { verifyMonoWebhookSignature } from "@/lib/payments/mono";
import { onPhotoInvoice } from "@/lib/photo-animation/orders";
import { onAlbumInvoice } from "@/lib/photo-album/orders";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const xSign = req.headers.get("x-sign");

    const valid = await verifyMonoWebhookSignature(rawBody, xSign);
    if (!valid) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const event = JSON.parse(rawBody) as {
      invoiceId: string;
      status: string;
      reference?: string;
      receiptUrl?: string;
    };

    if (await onAlbumInvoice(event.invoiceId)) return NextResponse.json({ ok: true });
    const order = await getOrderByInvoiceId(event.invoiceId);
    if (!order) {
      const handled = await onPhotoInvoice(event.invoiceId, event.status);
      return NextResponse.json({ ok: true, ignored: !handled });
    }

    await reconcileOrder(order.id, event.invoiceId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Webhook error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

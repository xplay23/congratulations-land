import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getOrderById } from "@/lib/db";
import { fetchMonoReceipt } from "@/lib/payments/mono-receipt";
import { ownedPhotoOrder } from "@/lib/photo-animation/orders";
import { albumReceiptInvoice } from "@/lib/photo-album/orders";
import { getOrCreateSessionId, getVerifiedEmailFromCookie, isAdminAuthenticated } from "@/lib/session";

function matchingToken(candidate: string, expected: string) {
  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  return a.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const email = await getVerifiedEmailFromCookie();
  let invoice: string | null | undefined;

  if (request.nextUrl.searchParams.get("product") === "photo-album") {
    if (email) invoice = await albumReceiptInvoice(id,email);
  } else if (request.nextUrl.searchParams.get("product") === "photo-animation") {
    if (email) {
      const order = await ownedPhotoOrder(id, email);
      if (order?.state === "paid" && !order.sandbox) invoice = order.invoice;
    }
  } else if (/^[a-zA-Z0-9_-]{4,64}$/.test(id)) {
    const order = await getOrderById(id);
    if (order?.status === "paid") {
      const token = request.nextUrl.searchParams.get("token") || "";
      const authorized = matchingToken(token, order.accessToken) ||
        Boolean(email && email === order.customerEmail?.toLowerCase()) ||
        (await getOrCreateSessionId()).sessionId === order.sessionId ||
        await isAdminAuthenticated();
      if (authorized) invoice = order.monoInvoiceId;
    }
  }

  if (!invoice || invoice.startsWith("sandbox_")) return new NextResponse(null, { status: 404 });

  try {
    const receipt = await fetchMonoReceipt(invoice);
    if (!receipt) return new NextResponse(null, { status: 404 });
    return new NextResponse(new Uint8Array(receipt.pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${receipt.filename}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse(null, { status: 502 });
  }
}

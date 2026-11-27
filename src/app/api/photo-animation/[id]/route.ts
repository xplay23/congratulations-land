import { NextRequest, NextResponse } from "next/server";
import { getVerifiedEmailFromCookie } from "@/lib/session";
import { ownedPhotoOrder, PhotoError, processPhotoAction, type PhotoOrder } from "@/lib/photo-animation/orders";
import { photoError } from "@/lib/photo-animation/http";
import { createPhotoTelegramLink } from "@/lib/photo-animation/telegram";

type Context = { params: Promise<{id: string}> };

function publicOrder(order: PhotoOrder) {
  return {
    state: order.state, price: order.price, sandbox: order.sandbox, deadline: order.deadline,
    reason: order.reason, error: order.error === "generation_failed" ? order.error : undefined,
    paymentUrl: order.state === "hold" ? order.paymentUrl : undefined,
    selected: order.selected, purged: order.purged, telegramDelivered: Boolean(order.telegramDeliveredAt),
    ready: order.ready,
    generationStartedAt: order.generationStartedAt ?? order.submittedAt,
    retention: order.retention,
    resolution: order.preset.resolution,
    retries: Math.max(0, order.preset.attempts - order.attempts),
  };
}

export async function GET(_req: NextRequest, { params }: Context) {
  try {
    const email = await getVerifiedEmailFromCookie();
    if (!email) throw new PhotoError("verify_email", 401);
    const order = await ownedPhotoOrder((await params).id, email);
    if (!order) throw new PhotoError("order_not_found", 404);
    return NextResponse.json(publicOrder(order), { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return photoError(error); }
}

export async function POST(req: NextRequest, { params }: Context) {
  try {
    const email = await getVerifiedEmailFromCookie();
    if (!email) throw new PhotoError("verify_email", 401);
    const { id } = await params;
    const { action, index, prompt } = await req.json();
    if (action === "telegram") {
      const order = await ownedPhotoOrder(id, email);
      if (!order) throw new PhotoError("order_not_found", 404);
      return NextResponse.json({ telegramUrl: await createPhotoTelegramLink(order) });
    }
    const order = await processPhotoAction(id, email, action, index, typeof prompt === "string" ? prompt : undefined);
    return NextResponse.json(publicOrder(order));
  } catch (error) { return photoError(error); }
}

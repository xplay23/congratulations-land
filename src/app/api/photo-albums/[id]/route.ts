import { NextRequest, NextResponse } from "next/server";
import { albumAction, readAlbum } from "@/lib/photo-album/orders";
import { PhotoError } from "@/lib/photo-animation/orders";
import { photoError } from "@/lib/photo-animation/http";
import { getVerifiedEmailFromCookie } from "@/lib/session";

import { createTelegramDeliveryToken } from "@/lib/db";
import { getTelegramBotToken, getTelegramBotUsername } from "@/lib/telegram/bot";

type Context = { params: Promise<{ id: string }> };
const headers = { "Cache-Control": "private, no-store" };

export async function GET(_req: NextRequest, { params }: Context) {
  try {
    const email = await getVerifiedEmailFromCookie();
    if (!email) throw new PhotoError("verify_email", 401);
    return NextResponse.json(await readAlbum((await params).id, email), { headers });
  } catch (error) {
    return photoError(error);
  }
}

export async function POST(req: NextRequest, { params }: Context) {
  try {
    const email = await getVerifiedEmailFromCookie();
    if (!email) throw new PhotoError("verify_email", 401);
    const data = await req.json().catch(() => null);
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new PhotoError("invalid_action", 400);
    const { id } = await params;
    if (data.action === "telegram") {
      const album = await readAlbum(id, email);
      if (!album.downloadUrl) throw new PhotoError("invalid_action", 409);
      const username = await getTelegramBotUsername();
      if (!username || !getTelegramBotToken()) throw new PhotoError("telegram_unavailable", 503);
      const token = await createTelegramDeliveryToken(id);
      return NextResponse.json({ telegramUrl: `https://t.me/${username}?start=${token}` }, { headers });
    }
    return NextResponse.json(await albumAction(id, email, data), { headers });
  } catch (error) {
    return photoError(error);
  }
}

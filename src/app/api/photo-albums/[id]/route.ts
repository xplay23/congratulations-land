import { NextRequest, NextResponse } from "next/server";
import { albumAction, readAlbum } from "@/lib/photo-album/orders";
import { PhotoError } from "@/lib/photo-animation/orders";
import { photoError } from "@/lib/photo-animation/http";
import { getVerifiedEmailFromCookie } from "@/lib/session";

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
    return NextResponse.json(await albumAction((await params).id, email, data), { headers });
  } catch (error) {
    return photoError(error);
  }
}

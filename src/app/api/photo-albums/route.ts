import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createAlbum } from "@/lib/photo-album/orders";
import { PhotoError } from "@/lib/photo-animation/orders";
import { photoError } from "@/lib/photo-animation/http";
import { getPhotoDevice, getVerifiedEmailFromCookie, setPhotoDevice } from "@/lib/session";
import { getAppBaseUrl } from "@/lib/url";

export async function POST(req: NextRequest) {
  try {
    const email = await getVerifiedEmailFromCookie();
    if (!email) throw new PhotoError("verify_email", 401);
    const data = await req.json().catch(() => null);
    if (data?.consent !== true) throw new PhotoError("consent_required", 400);
    const previous = await getPhotoDevice();
    const device = previous ?? randomBytes(16).toString("hex");
    const result = NextResponse.json(
      await createAlbum(email, data.lang === "ru" ? "ru" : "uk", getAppBaseUrl(req), device),
    );
    return previous ? result : setPhotoDevice(result, device);
  } catch (error) {
    return photoError(error);
  }
}

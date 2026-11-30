import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getPhotoDevice, getVerifiedEmailFromCookie, setPhotoDevice } from "@/lib/session";
import { getPricingConfig } from "@/lib/settings";
import { monoUsesSimulation } from "@/lib/payments/mono";
import { getMonoToken } from "@/lib/payments/mono-credentials";
import { hasDeliveryEmail } from "@/lib/email/mailer";
import { getAppBaseUrl } from "@/lib/url";
import { PhotoError, returnPath, startPhotoOrder, prepareMotion } from "@/lib/photo-animation/orders";

import { photoError } from "@/lib/photo-animation/http";

export async function POST(req: NextRequest) {
  try {
    const email = await getVerifiedEmailFromCookie();
    if (!email) throw new PhotoError("verify_email", 401);
    if (process.env.NODE_ENV === "production") {
      const configured = Boolean(await getMonoToken());
      if (!configured || monoUsesSimulation(configured) || !hasDeliveryEmail() || !process.env.APP_BASE_URL?.trim()) {
        throw new PhotoError("provider_unavailable", 503);
      }
    }
    const contentLength = Number(req.headers.get("content-length"));
    if (contentLength > 11 * 1024 * 1024) throw new PhotoError("invalid_photo", 413);
    const form = await req.formData();
    const photo = form.get("photo");
    if (!(photo instanceof File) || photo.size === 0 || photo.size > 10 * 1024 * 1024) {
      throw new PhotoError("invalid_photo", 400);
    }
    if (form.get("consent") !== "yes") throw new PhotoError("consent_required", 400);
    const service = (await getPricingConfig()).services.photo_animation;
    if (!service.enabled) throw new PhotoError("provider_unavailable", 503);
    const existingDevice = await getPhotoDevice();
    const device = existingDevice ?? randomBytes(16).toString("hex");
    const motion = String(form.get("prompt") ?? "").trim();
    const order = await startPhotoOrder({
      email, device, lang: form.get("lang") === "ru" ? "ru" : "uk", origin: getAppBaseUrl(req),
      bytes: Buffer.from(await photo.arrayBuffer()), prompt: motion ? await prepareMotion(motion) : "",
      price: service.basePriceUah * 100,
    });
    const result = NextResponse.json({ orderUrl: returnPath(order), paymentUrl: order.paymentUrl });
    return existingDevice ? result : setPhotoDevice(result, device);
  } catch (error) {
    return photoError(error);
  }
}

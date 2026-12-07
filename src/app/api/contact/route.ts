import { NextRequest, NextResponse } from "next/server";
import { getPayload } from "payload";
import { z } from "zod";
import config from "@payload-config";

const action = "contact_form";
const useTestKeys = process.env.NODE_ENV === "development"
  && !process.env.TURNSTILE_SITE_KEY && !process.env.TURNSTILE_SECRET_KEY;
const siteKey = useTestKeys ? "1x00000000000000000000AA" : process.env.TURNSTILE_SITE_KEY;
const secret = useTestKeys ? "1x0000000000000000000000000000000AA" : process.env.TURNSTILE_SECRET_KEY;

const schema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  message: z.string().trim().min(1).max(3000),
  source: z.string().max(240).regex(/^\/(?!\/)[a-z0-9/_-]*$/i),
  token: z.string().min(1).max(2048),
});

function failure(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

export function GET() {
  return NextResponse.json({ siteKey: siteKey && secret ? siteKey : null, action });
}

async function readSubmission(request: NextRequest) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return JSON.parse(text + decoder.decode()) as unknown;
      bytes += value.byteLength;
      if (bytes > 24_000) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: NextRequest) {
  if (!siteKey || !secret) return failure("unavailable", 503);

  const parsed = schema.safeParse(await readSubmission(request));
  if (!parsed.success) return failure("invalid", 400);
  const { token, ...data } = parsed.data;
  if (useTestKeys && token !== "XXXX.DUMMY.TOKEN.XXXX") return failure("captcha", 400);

  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) return failure("unavailable", 503);

    const result = await response.json();
    const allowedHostname = new URL(process.env.APP_BASE_URL || "https://videovitannya.com.ua").hostname;
    if (result.success !== true || (!useTestKeys && (
      result.action !== action || result.hostname !== allowedHostname
    ))) {
      return failure("captcha", 400);
    }

    const payload = await getPayload({ config });
    await payload.create({ collection: "contact-submissions", data, overrideAccess: true });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return failure("unavailable", 503);
  }
}

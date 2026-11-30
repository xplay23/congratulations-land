import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getPayload } from "@engine/lib/payload";
import { hasDeliveryEmail, sendEmail } from "@/lib/email/mailer";
import { getTelegramBotToken, sendTelegramTextMessage } from "@/lib/telegram/bot";

async function isAdmin() {
  const payload = await getPayload();
  const { user } = await payload.auth({ headers: await headers() });
  return user?.collection === "users";
}

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET() {
  if (!(await isAdmin())) return reply({ error: "unauthorized" }, 401);
  return reply({
    email: hasDeliveryEmail(),
    telegram: Boolean(getTelegramBotToken()),
  });
}

export async function POST(request: Request) {
  if (!(await isAdmin())) return reply({ error: "unauthorized" }, 401);
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
      request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return reply({ error: "invalid-request" }, 400);
  }
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || !("channel" in body) ||
      !("recipient" in body) || typeof body.recipient !== "string") {
    return reply({ error: "invalid-request" }, 400);
  }

  const recipient = body.recipient.trim();
  const message = "Тестовое сообщение VideoVitannya.";
  try {
    if (body.channel === "email" && recipient.length <= 254 && /^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/.test(recipient)) {
      if (!hasDeliveryEmail()) return reply({ error: "unconfigured" }, 409);
      await sendEmail({ to: recipient, subject: "VideoVitannya", text: message, html: `<p>${message}</p>` });
    } else if (body.channel === "telegram" && /^-?\d{1,16}$/.test(recipient)) {
      if (!getTelegramBotToken()) return reply({ error: "unconfigured" }, 409);
      await sendTelegramTextMessage(recipient, message);
    } else {
      return reply({ error: "invalid-recipient" }, 400);
    }
    return reply({ ok: true });
  } catch {
    return reply({ error: "delivery-failed" }, 502);
  }
}

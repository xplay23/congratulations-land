import { getPayload } from "@engine/lib/payload";

async function readSettings<S extends "analytics-settings" | "delivery-settings">(slug: S) {
  try {
    const payload = await getPayload();
    return await payload.findGlobal({ slug, depth: 0, overrideAccess: true });
  } catch {
    return null;
  }
}

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function getAnalyticsSettings() {
  const settings = await readSettings("analytics-settings");
  return {
    measurementId: settings?.gaEnabled === false ? undefined : text(settings?.measurementId) || text(process.env.GOOGLE_ANALYTICS_ID) || undefined,
    containerId: settings?.gtmEnabled === false ? undefined : text(settings?.containerId) || text(process.env.GOOGLE_TAG_MANAGER_ID) || undefined,
  };
}

export async function getDeliverySettings() {
  const settings = await readSettings("delivery-settings");
  const senderName = text(settings?.senderName);
  const senderEmail = text(settings?.senderEmail);
  const fallbackFrom = text(process.env.EMAIL_FROM) || "VideoVitannya <noreply@videovitannya.com.ua>";
  const mailbox = /^(.*?)\s*<([^<>]+)>$/.exec(fallbackFrom);

  // Quote a customised display name before combining it with the mailbox.
  const name = (senderName || mailbox?.[1] || "VideoVitannya").replace(/[\r\n"]/g, "").replace(/\\/g, "\\\\");
  const email = senderEmail || mailbox?.[2] || fallbackFrom;
  const from = senderName || senderEmail ? `"${name}" <${email}>` : fallbackFrom;

  const botUsername = (text(settings?.botUsername) || text(process.env.TELEGRAM_BOT_USERNAME)).replace(/^@/, "") || null;
  return { from, botUsername };
}

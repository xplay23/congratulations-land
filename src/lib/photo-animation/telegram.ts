import { createHash, randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { getDb } from "@/lib/db";
import { getTelegramBotToken, getTelegramBotUsername } from "@/lib/telegram/bot";
import { assetPath, markPhotoTelegramDelivered, ownedPhotoOrder, PhotoError, type PhotoOrder } from "./orders";

async function tokenDb() {
  const db = await getDb();
  await db.query(`CREATE TABLE IF NOT EXISTS app.photo_telegram_tokens (
    token_hash text PRIMARY KEY, order_id uuid NOT NULL, email text NOT NULL, expires_at timestamptz NOT NULL
  )`);
  return db;
}

function digest(token: string) { return createHash("sha256").update(token).digest("hex"); }

export async function createPhotoTelegramLink(order: PhotoOrder) {
  const username = await getTelegramBotUsername();
  if (!username || !getTelegramBotToken()) throw new PhotoError("telegram_unavailable", 503);
  if (order.state !== "paid" || order.purged || Date.now() >= (order.retention ?? 0)) {
    throw new PhotoError("invalid_action");
  }
  const token = randomBytes(24).toString("base64url");
  const db = await tokenDb();
  await db.query("DELETE FROM app.photo_telegram_tokens WHERE expires_at < NOW()");
  await db.query(`INSERT INTO app.photo_telegram_tokens (token_hash,order_id,email,expires_at)
    VALUES ($1,$2,$3,NOW() + interval '15 minutes')`, [digest(token), order.id, order.email]);
  return `https://t.me/${username}?start=photo_${token}`;
}

export async function deliverPhotoTelegram(token: string, chatId: number) {
  if (!/^[A-Za-z0-9_-]{32}$/.test(token)) return false;
  const db = await tokenDb();
  const result = await db.query<{order_id: string; email: string}>(`
    DELETE FROM app.photo_telegram_tokens WHERE token_hash=$1 AND expires_at > NOW()
    RETURNING order_id,email`, [digest(token)]);
  const record = result.rows[0];
  if (!record) return false;
  const order = await ownedPhotoOrder(record.order_id, record.email);
  if (!order?.selected || order.state !== "paid" || order.purged || Date.now() >= (order.retention ?? 0)) return false;
  const bytes = await readFile(assetPath(order, order.selected, true));
  if (bytes.length > 48 * 1024 * 1024) return false;
  const form = new FormData();
  form.set("chat_id", String(chatId));
  form.set("document", new Blob([new Uint8Array(bytes)], { type: "video/mp4" }), "videovitannya.mp4");
  const response = await fetch(`https://api.telegram.org/bot${getTelegramBotToken()}/sendDocument`, {
    method: "POST", body: form, signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) {
    console.warn("[photo-telegram] Telegram rejected delivery", { orderId: order.id, status: response.status });
    return false;
  }
  await markPhotoTelegramDelivered(order.id);
  return order.id;
}

export async function hasPendingPhotoTelegram() {
  const db = await tokenDb();
  const { rows } = await db.query<{ pending: boolean }>(
    `SELECT EXISTS (SELECT 1 FROM app.photo_telegram_tokens WHERE expires_at > NOW())
      OR EXISTS (SELECT 1 FROM app.telegram_tokens t JOIN app.orders o ON o.id=t.order_id
        WHERE o.product_type='photo_album' AND NOT t.used AND t.expires_at>NOW()) AS pending`,
  );
  return rows[0]?.pending ?? false;
}

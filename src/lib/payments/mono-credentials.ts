import crypto from "node:crypto";
import { getDb, getRuntimeState } from "@/lib/db";

export const MONO_API_BASE = "https://api.monobank.ua/api/merchant";
const stateKey = "mono.credentials.v1";

function encryptionKey() {
  const secret = process.env.PAYLOAD_SECRET;
  if (!secret) throw new Error("PAYLOAD_SECRET is missing");
  return Buffer.from(crypto.hkdfSync("sha256", secret, "videovitannya", stateKey, 32));
}

function environmentToken() {
  return process.env.MONO_TOKEN?.trim() || null;
}

type StoredCredential = { merchantId: string; iv: string; tag: string; ciphertext: string };

export async function getMonoToken(): Promise<string | null> {
  const stored = await getRuntimeState(stateKey);
  if (!stored) return environmentToken();
  const { merchantId, iv, tag, ciphertext } = JSON.parse(stored) as StoredCredential;
  const decipher = crypto.createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(iv, "base64"));
  decipher.setAAD(Buffer.from(merchantId));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([decipher.update(ciphertext, "base64"), decipher.final()]).toString("utf8");
}

export async function checkMonoMerchant(token: string): Promise<string> {
  const response = await fetch(`${MONO_API_BASE}/details`, {
    headers: { "X-Token": token },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`mono details returned ${response.status}`);
  const { merchantId } = await response.json() as { merchantId?: unknown };
  if (typeof merchantId !== "string" || !merchantId) throw new Error("mono merchant ID missing");
  return merchantId;
}

export async function replaceMonoToken(token: string): Promise<"saved" | "merchant-mismatch" | "conflict"> {
  const previous = await getRuntimeState(stateKey);
  const merchantId = await checkMonoMerchant(token);
  const fallbackToken = environmentToken();
  const previousMerchant = previous
    ? (JSON.parse(previous) as StoredCredential).merchantId
    : fallbackToken && await checkMonoMerchant(fallbackToken);

  if (previousMerchant && previousMerchant !== merchantId) return "merchant-mismatch";

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
  cipher.setAAD(Buffer.from(merchantId));
  const ciphertext = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  const value = JSON.stringify({
    merchantId,
    iv: iv.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
    ciphertext: ciphertext.toString("base64"),
  } satisfies StoredCredential);

  const pool = await getDb();
  const result = previous === null
    ? await pool.query("INSERT INTO app.runtime_state (key, value, updated_at) VALUES ($1, $2, NOW()) ON CONFLICT DO NOTHING", [stateKey, value])
    : await pool.query("UPDATE app.runtime_state SET value = $2, updated_at = NOW() WHERE key = $1 AND value = $3", [stateKey, value, previous]);
  return result.rowCount === 1 ? "saved" : "conflict";
}

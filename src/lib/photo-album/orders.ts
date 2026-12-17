import { albumCopy } from "@/lib/photo-album/copy";
import { randomBytes } from "node:crypto";
import path from "node:path";
import { copyFile, mkdir, readdir, rm } from "node:fs/promises";
import type { PoolClient } from "pg";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { sendEmail } from "@/lib/email/mailer";
import {
  cancelMonoInvoice,
  createMonoInvoice,
  fetchMonoInvoiceStatus,
  finalizeMonoInvoice,
} from "@/lib/payments/mono";
import { getFalPhotoProfile, type FalPhotoProfile } from "@/lib/photo-animation/fal-model";
import { prepareMotion, PhotoError, validateMotion } from "@/lib/photo-animation/orders";
import { getPhotoAnimationSettings } from "@/lib/photo-animation/settings";
import { getPlatformLimits } from "@/lib/settings";
import type { Lang } from "@/lib/types";
import { enqueueAlbumAssembly } from "@/lib/video/album-queue";
import {
  albumDir,
  buildPreview,
  checkMusicOffset,
  retrieveScene,
  storeMusic,
  storePhoto,
  submitScene,
  type Aspect,
  type ProviderTask,
} from "./media";
import { getPhotoAlbumSettings, resolveAlbumMusicTrack } from "./settings";
import { quotePhotoAlbum } from "./pricing";

const hour = 3600_000;
type State =
  | "draft"
  | "previewing"
  | "preview"
  | "checkout"
  | "generating"
  | "assembling"
  | "capturing"
  | "refunding"
  | "paid"
  | "failed"
  | "closed";
type Scene = {
  assetId: string;
  prompt: string;
  caption: string;
  done?: boolean;
  attempts?: number;
  translationRetries?: number;
  submittedAt?: number;
  task?: ProviderTask;
};
type Album = {
  state: State;
  origin: string;
  device: string;
  consentAt: number;
  expires: number;
  nextTick?: number;
  assets: Record<string, { kind: "photo" | "music"; duration?: number; mimeType?: string }>;
  scenes: Scene[];
  price: number;
  title?: string;
  dedication?: string;
  musicStart?: number;
  musicConsentAt?: number;
  style?: "classic" | "paper" | "retro" | "cinema";
  aspect: Aspect;
  endpoint?: string;
  profile?: FalPhotoProfile;
  durationSeconds?: number;
  musicMime?: string;
  started?: number;
  sandbox?: boolean;
  bankActionAt?: number;
  invoice?: string;
  paymentUrl?: string;
  bank?: string;
  error?: string;
  cleaned?: boolean;
  notified?: boolean;
  purged?: boolean;
};
type Row = { id: string; email: string; lang: Lang; body: Album; progress_step: string };
const readColumns = "id, customer_email AS email, lang, payload_json AS body, progress_step";

const previewSchema = z.object({
  scenes: z
    .array(
      z.object({
        assetId: z.string().regex(/^a_[a-f0-9]{16}$/),
        prompt: z.string().trim().max(400).optional(),
        caption: z.string().trim().max(80).optional(),
      }),
    )
    .min(1)
    .max(100),
  musicId: z.string().optional(),
  musicTrack: z.string().max(150).optional(),
  musicConsent: z.boolean().optional(),
  musicStart: z.number().finite().min(0).max(1800).default(0),
  title: z.string().trim().max(80).optional(),
  dedication: z.string().trim().max(160).optional(),
  style: z.enum(["classic", "paper", "retro", "cinema"]).default("classic"),
  aspect: z.enum(["16:9", "9:16"]).default("16:9"),
});

async function albumLock<T>(
  id: string,
  email: string | null,
  fn: (client: PoolClient, row: Row) => Promise<T>,
) {
  albumDir(id);
  const client = await (await getDb()).connect();
  let acquired = false;
  try {
    const lock = await client.query<{ ok: boolean }>(
      "SELECT pg_try_advisory_lock(hashtextextended($1, 31)) AS ok",
      [id],
    );
    acquired = lock.rows[0].ok;
    if (!acquired) throw new PhotoError("order_busy", 409);
    const result = await client.query<Row>(
      `SELECT ${readColumns} FROM app.orders WHERE product_type='photo_album' AND id=$1 AND ($2::text IS NULL OR customer_email=$2)`,
      [id, email],
    );
    if (!result.rows[0]) throw new PhotoError("order_not_found", 404);
    return await fn(client, result.rows[0]);
  } finally {
    let discard = false;
    if (acquired)
      await client.query("SELECT pg_advisory_unlock(hashtextextended($1, 31))", [id]).catch(() => {
        discard = true;
      });
    client.release(discard);
  }
}

async function save(client: PoolClient, row: Row) {
  const b = row.body;
  const status =
    b.state === "draft"
      ? "draft"
      : b.state === "paid"
        ? "paid"
        : ["preview", "checkout"].includes(b.state)
          ? "preview_ready"
          : ["failed", "closed", "refunding"].includes(b.state)
            ? "failed"
            : "generating";
  const percent =
    b.state === "paid"
      ? 100
      : b.scenes.length
        ? Math.round((85 * b.scenes.filter((s) => s.done).length) / b.scenes.length)
        : 0;
  await client.query(
    `UPDATE app.orders SET payload_json=$2, price_kopiykas=$3, expires_at=$4, updated_at=NOW(),
    status=CASE WHEN $5='assembling' AND progress_step='album_assembly_failed' THEN status ELSE $6 END,
    progress_step=CASE WHEN $5='assembling' AND progress_step IN ('album_queued','album_assembled','album_assembly_failed','album_assembling')
      THEN progress_step ELSE 'album_' || $5 END, progress_percent=$7, mono_invoice_id=$8, mono_payment_url=$9, mono_status=$10,
    error_message=$11 WHERE id=$1`,
    [
      row.id,
      b,
      b.price,
      new Date(b.expires),
      b.state,
      status,
      percent,
      b.invoice ?? null,
      b.paymentUrl ?? null,
      b.bank ?? null,
      b.error ?? null,
    ],
  );
}

export async function createAlbum(email: string, lang: Lang, origin: string, device: string) {
  if (!(await getPhotoAlbumSettings(lang)).enabled) throw new PhotoError("provider_unavailable", 503);
  const db = await getDb();
  const client = await db.connect();
  const id = "ord_" + randomBytes(8).toString("hex");
  const now = Date.now();
  const body: Album = {
    state: "draft",
    origin,
    device,
    consentAt: now,
    expires: now + 24 * hour,
    assets: {},
    scenes: [],
    price: 0,
    aspect: "16:9",
  };
  try {
    await client.query("BEGIN");
    for (const key of [device, email].sort())
      await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1,32))", [key]);
    const count = await client.query(
      `SELECT count(*)::int AS n FROM app.orders WHERE product_type='photo_album'
      AND created_at>NOW()-interval '24 hours' AND (customer_email=$1 OR payload_json->>'device'=$2)`,
      [email, device],
    );
    // Abandoned uploads have a separate quota from paid provider requests.
    if (count.rows[0].n >= 16) throw new PhotoError("limit_reached", 429);
    await client.query(
      `INSERT INTO app.orders (id,session_id,product_type,lang,status,progress_step,payload_json,price_kopiykas,
      customer_email,access_token,expires_at,created_at,updated_at) VALUES($1,$2,'photo_album',$3,'draft','album_draft',$4,0,$5,$6,$7,NOW(),NOW())`,
      [id, device, lang, body, email, randomBytes(20).toString("hex"), new Date(body.expires)],
    );
    await client.query("COMMIT");
    return { id };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

function ensureActive(b: Album) {
  if (Date.now() >= b.expires) throw new PhotoError("order_expired", 410);
}

export async function uploadAlbumAsset(id: string, email: string, kind: "photo" | "music", file: File) {
  return albumLock(id, email, async (client, row) => {
    const b = row.body;
    ensureActive(b);
    if (b.state !== "draft") throw new PhotoError("invalid_action");
    const settings = await getPhotoAlbumSettings(row.lang);
    if (!settings.enabled) throw new PhotoError("provider_unavailable", 503);
    const count = Object.values(b.assets).filter((asset) => asset.kind === kind).length;
    if (count >= (kind === "photo" ? settings.maxPhotos + 2 : 2)) throw new PhotoError("upload_limit", 400);
    const assetId = "a_" + randomBytes(8).toString("hex");
    const dir = albumDir(id);
    await mkdir(dir, { recursive: true });
    const dest = path.join(dir, assetId + (kind === "photo" ? ".jpg" : ".audio"));
    try {
      const audio = kind === "music" ? await storeMusic(file, dest) : undefined;
      if (kind === "photo") await storePhoto(file, dest);
      b.assets[assetId] = { kind, ...audio };
      await save(client, row);
    } catch (error) {
      await rm(dest, { force: true });
      throw error;
    }
    return { assetId };
  });
}

function returnPath(row: Row) {
  return (row.lang === "ru" ? "/ru" : "") + "/album-orders/" + row.id;
}

function publicAlbum(row: Row) {
  const b = row.body;
  const state = b.state === "capturing" ? "assembling" : b.state === "refunding" ? "failed" : b.state;
  const url = `/api/photo-albums/${row.id}/asset`;
  const canReview = ["preview", "checkout"].includes(b.state) && Date.now() < b.expires;
  return {
    id: row.id,
    state,
    priceKopiykas: b.price,
    sceneCount: b.scenes.length,
    readyScenes: b.scenes.filter((s) => s.done).length,
    expiresAt: new Date(b.expires).toISOString(),
    error: b.error,
    sandbox: b.sandbox,
    previewUrl:
      b.scenes[0]?.done && ["preview", "checkout", "generating", "assembling", "capturing"].includes(b.state)
        ? url + "?kind=preview"
        : undefined,
    downloadUrl: state === "paid" && b.expires > Date.now() ? url + "?kind=final" : undefined,
    receiptUrl:
      state === "paid" && b.invoice && !b.sandbox
        ? `/api/orders/${row.id}/receipt?product=photo-album`
        : undefined,
    title: canReview ? b.title : undefined,
    dedication: canReview ? b.dedication : undefined,
    style: b.style,
    aspect: b.aspect,
    durationSeconds: b.durationSeconds,
    scenes: canReview
      ? b.scenes.map((s) => ({ imageUrl: url + "?kind=frame&assetId=" + s.assetId, caption: s.caption }))
      : undefined,
    musicUrl: canReview ? url + "?kind=music" : undefined,
    musicMime: canReview ? b.musicMime : undefined,
    musicStart: canReview ? b.musicStart : undefined,
    paymentUrl: state === "checkout" ? b.paymentUrl : undefined,
  };
}

export async function readAlbum(id: string, email: string) {
  albumDir(id);
  const result = await (
    await getDb()
  ).query<Row>(
    `SELECT ${readColumns} FROM app.orders WHERE id=$1 AND product_type='photo_album' AND customer_email=$2`,
    [id, email],
  );
  if (!result.rows[0]) throw new PhotoError("order_not_found", 404);
  return publicAlbum(result.rows[0]);
}

export async function albumReceiptInvoice(id: string, email: string) {
  const result = await (
    await getDb()
  ).query<{ mono_invoice_id: string }>(
    `SELECT mono_invoice_id FROM app.orders
    WHERE id=$1 AND customer_email=$2 AND product_type='photo_album' AND status='paid'
    AND mono_status='success' AND COALESCE((payload_json->>'sandbox')::boolean,false)=false`,
    [id, email],
  );
  return result.rows[0]?.mono_invoice_id;
}

async function requestPreview(client: PoolClient, row: Row, data: unknown) {
  const b = row.body;
  if (b.state === "previewing" || b.state === "preview") return;
  if (b.state !== "draft") throw new PhotoError("invalid_action");
  const parsed = previewSchema.safeParse(data);
  if (!parsed.success) throw new PhotoError("invalid_album", 400);
  const input = parsed.data;
  const settings = await getPhotoAlbumSettings(row.lang);
  if (!settings.enabled) throw new PhotoError("provider_unavailable", 503);
  if (
    input.scenes.length < settings.minPhotos ||
    input.scenes.length > settings.maxPhotos ||
    new Set(input.scenes.map((s) => s.assetId)).size !== input.scenes.length ||
    input.scenes.some((s) => b.assets[s.assetId]?.kind !== "photo")
  )
    throw new PhotoError("invalid_photos", 400);
  const config = await getPhotoAnimationSettings();
  if (!config.key) throw new PhotoError("provider_unavailable", 503);
  const profile = await getFalPhotoProfile(
    config.preset.endpoint,
    config.preset.duration,
    config.preset.resolution,
  );
  const music = path.join(albumDir(row.id), "music.audio");
  if (input.musicId) {
    const asset = b.assets[input.musicId];
    if (asset?.kind !== "music" || !input.musicConsent || input.musicStart >= (asset.duration ?? 0))
      throw new PhotoError("invalid_music", 400);
    await copyFile(path.join(albumDir(row.id), input.musicId + ".audio"), music);
    b.musicConsentAt = Date.now();
    b.musicMime = asset.mimeType;
  } else {
    const track = input.musicTrack ? await resolveAlbumMusicTrack(input.musicTrack) : null;
    if (!track) throw new PhotoError("invalid_music", 400);
    await copyFile(track.filePath, music);
    await checkMusicOffset(music, input.musicStart);
    b.musicMime = track.mimeType;
  }
  const scenes = input.scenes.map((s) => ({
    assetId: s.assetId,
    prompt: validateMotion(s.prompt || config.defaultPrompt),
    caption: s.caption || "",
  }));
  Object.assign(b, {
    scenes,
    state: "previewing",
    style: input.style,
    aspect: input.aspect,
    profile,
    durationSeconds: config.preset.duration,
    endpoint: config.preset.endpoint,
    price: Math.round(100 * quotePhotoAlbum(scenes.length, settings)),
    started: Date.now(),
    title: input.title,
    dedication: input.dedication,
    musicStart: input.musicStart,
    nextTick: 0,
  });
  if (!Number.isSafeInteger(b.price) || b.price <= 0) throw new PhotoError("invalid_price", 503);
  await client.query("BEGIN");
  try {
    for (const key of [b.device, row.email].sort()) {
      await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1,33))", [key]);
    }
    const usage = await client.query(
      `SELECT count(*)::int AS attempts FROM app.orders
      WHERE product_type='photo_album' AND (payload_json->>'started')::bigint > $1
        AND (customer_email=$2 OR payload_json->>'device'=$3)`,
      [Date.now() - 24 * hour, row.email, b.device],
    );
    if (usage.rows[0].attempts >= 4) throw new PhotoError("limit_reached", 429);
    await save(client, row);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

export async function albumAction(id: string, email: string, data: Record<string, unknown>) {
  return albumLock(id, email, async (client, row) => {
    const b = row.body;
    ensureActive(b);
    if (data.action === "preview") await requestPreview(client, row, data);
    else if (data.action === "checkout") {
      if (b.state === "checkout") return publicAlbum(row);
      if (b.state !== "preview") throw new PhotoError("invalid_action");
      const invoice = await createMonoInvoice({
        orderId: id,
        amountKopiykas: b.price,
        productName: "VideoVitannya Photo Album",
        lang: row.lang,
        baseUrl: b.origin,
        paymentType: "hold",
        returnPath: returnPath(row),
      });
      if (invoice.sandbox && process.env.NODE_ENV === "production")
        throw new PhotoError("payments_unavailable", 503);
      Object.assign(b, {
        state: "checkout",
        invoice: invoice.invoiceId,
        paymentUrl: invoice.pageUrl,
        sandbox: invoice.sandbox,
        nextTick: 0,
      });
      await save(client, row);
    } else if (
      data.action === "sandbox" &&
      b.state === "checkout" &&
      b.sandbox &&
      process.env.NODE_ENV !== "production"
    ) {
      await applyBank(client, row, "hold");
    } else if (data.action === "cancel" && ["draft", "previewing", "preview", "checkout"].includes(b.state)) {
      b.state = b.invoice ? "refunding" : "closed";
      b.error = "cancelled";
      b.nextTick = 0;
      await save(client, row);
    } else throw new PhotoError("invalid_action");
    return publicAlbum(row);
  });
}

async function applyBank(client: PoolClient, row: Row, status: string) {
  const b = row.body;
  if (status === "hold" && b.state === "checkout") {
    b.state = "generating";
    b.expires = Date.now() + 7 * 24 * hour;
  } else if (status === "success" && b.state === "capturing") {
    b.state = "paid";
    b.expires = Date.now() + (await getPlatformLimits()).orderRetentionDays * 24 * hour;
  } else if (status === "success" && b.state === "checkout") {
    b.state = "generating";
    b.expires = Date.now() + 7 * 24 * hour;
  } else if (b.state === "paid" && status === "reversed") {
    b.state = "failed";
    b.error = "payment_reversed";
    b.cleaned = false;
  } else if (["failure", "expired", "reversed"].includes(status) && b.state !== "paid") {
    b.state = b.state === "refunding" && b.error === "cancelled" ? "closed" : "failed";
    b.error ??= "payment_failed";
  } else return;
  b.bank = status;
  b.nextTick = 0;
  await save(client, row);
}

async function checkedBankStatus(client: PoolClient, row: Row) {
  const b = row.body;
  if (!b.invoice) throw new Error("Missing album invoice");
  const bank = await fetchMonoInvoiceStatus(b.invoice);
  if (
    ["success", "hold"].includes(bank.status) &&
    (bank.invoiceId !== b.invoice ||
      bank.amount !== b.price ||
      bank.ccy !== 980 ||
      bank.reference !== row.id ||
      (bank.status === "success" && bank.finalAmount !== undefined && bank.finalAmount !== b.price))
  ) {
    b.state = "failed";
    b.error = "payment_verification";
    b.cleaned = false;
    await save(client, row);
    throw new Error("Album payment needs verification");
  }
  return bank.status;
}

export async function onAlbumInvoice(invoice: string) {
  const result = await (
    await getDb()
  ).query<{ id: string }>(
    "SELECT id FROM app.orders WHERE product_type='photo_album' AND mono_invoice_id=$1",
    [invoice],
  );
  if (!result.rows[0]) return false;
  await albumLock(result.rows[0].id, null, async (client, row) => {
    if (!row.body.sandbox && row.body.invoice === invoice)
      await applyBank(client, row, await checkedBankStatus(client, row));
  });
  return true;
}

function terminalFailure(b: Album, code: string) {
  b.state = b.invoice ? "refunding" : "failed";
  b.error = code;
  b.nextTick = 0;
}

async function runScene(client: PoolClient, row: Row, index: number) {
  const b = row.body;
  const scene = b.scenes[index];
  const dir = albumDir(row.id);
  const photo = path.join(dir, scene.assetId + ".jpg");
  const video = path.join(dir, scene.assetId + ".mp4");
  const now = Date.now();
  const { key } = await getPhotoAnimationSettings();
  if (!key || !b.profile || !b.endpoint) throw new Error("Album provider unavailable");
  try {
    if (scene.task) {
      if (now - (scene.submittedAt ?? 0) > 30 * 60_000) throw new PhotoError("scene_timeout");
      if (!(await retrieveScene(scene.task, key, video))) return;
      if (index === 0) await buildPreview(video, path.join(dir, "preview.mp4"), b.aspect);
      scene.done = true;
      scene.prompt = "";
      delete scene.task;
      if (b.state === "previewing") {
        b.state = "preview";
        b.expires = now + 48 * hour;
      }
      await save(client, row);
      if (index > 0) await rm(photo, { force: true });
      return;
    }
    // A crash between provider submission and recording its request ID has an unknown billing outcome.
    if (scene.submittedAt) throw new PhotoError("submission_unconfirmed");
    const prompt = await prepareMotion(scene.prompt);
    scene.prompt = prompt;
    scene.attempts = (scene.attempts ?? 0) + 1;
    scene.submittedAt = now;
    await save(client, row);
    scene.task = await submitScene({
      key,
      profile: b.profile,
      endpoint: b.endpoint,
      aspect: b.aspect,
      file: photo,
      prompt,
    });
    await save(client, row);
  } catch (error) {
    if (error instanceof PhotoError) {
      if (error.message === "prompt_english_required" && (scene.translationRetries ?? 0) < 3) {
        scene.translationRetries = (scene.translationRetries ?? 0) + 1;
        b.nextTick = Date.now() + scene.translationRetries * 60_000;
      } else if (error.message === "provider_busy" && (scene.attempts ?? 0) < 3) {
        delete scene.submittedAt;
        b.nextTick = Date.now() + (scene.attempts ?? 1) * 30_000;
      } else if (error.message === "scene_rejected" && (scene.attempts ?? 0) < 2) {
        delete scene.task;
        delete scene.submittedAt;
      } else {
        terminalFailure(b, error.message);
      }
      await save(client, row);
    } else throw error;
  }
}

async function clean(row: Row, keepFinal: boolean) {
  const dir = albumDir(row.id);
  if (!keepFinal) await rm(dir, { recursive: true, force: true });
  else {
    for (const name of await readdir(dir)) {
      if (name !== "album.mp4") await rm(path.join(dir, name), { recursive: true, force: true });
    }
  }
  const b = row.body;
  b.assets = {};
  delete b.profile;
  delete b.title;
  delete b.dedication;
  for (const scene of b.scenes) {
    scene.prompt = "";
    scene.caption = "";
    delete scene.task;
  }
  b.cleaned = true;
}

async function tick(client: PoolClient, row: Row) {
  const b = row.body;
  const now = Date.now();
  const dir = albumDir(row.id);
  b.nextTick = now + 5_000;
  // Write the polling interval without overwriting progress reported by the assembly worker.
  await client.query(
    "UPDATE app.orders SET payload_json=jsonb_set(payload_json,'{nextTick}',to_jsonb($2::bigint)) WHERE id=$1",
    [row.id, b.nextTick],
  );
  if (
    ["draft", "preview", "previewing", "checkout", "generating", "assembling", "capturing"].includes(
      b.state,
    ) &&
    now >= b.expires
  ) {
    terminalFailure(b, "order_expired");
    await save(client, row);
  }
  if (b.state === "previewing" || b.state === "generating") {
    const index = b.state === "previewing" ? 0 : b.scenes.findIndex((scene) => !scene.done);
    if (index >= 0) await runScene(client, row, index);
    else {
      // enqueueAlbumAssembly updates app.orders and inserts the queue job in the same transaction.
      await client.query("BEGIN");
      try {
        b.state = "assembling";
        await save(client, row);
        await enqueueAlbumAssembly(
          row.id,
          {
            scenes: b.scenes.map((s) => ({ file: path.join(dir, s.assetId + ".mp4"), caption: s.caption })),
            music: path.join(dir, "music.audio"),
            output: path.join(dir, "album.mp4"),
            title: b.title,
            dedication: b.dedication,
            musicStart: b.musicStart,
            style: b.style,
            aspect: b.aspect,
          },
          client,
        );
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
    return;
  }
  if (b.state === "assembling") {
    if (row.progress_step === "album_assembly_failed") terminalFailure(b, "assembly_failed");
    else if (row.progress_step === "album_assembled") b.state = "capturing";
    else return;
    await save(client, row);
  }
  if (b.state === "checkout" && !b.sandbox && b.invoice) {
    b.nextTick = now + 20_000;
    await save(client, row);
    await applyBank(client, row, await checkedBankStatus(client, row));
  }
  if ((b.state === "refunding" || b.state === "capturing") && b.invoice) {
    if (b.sandbox) {
      if (process.env.NODE_ENV === "production") throw new Error("Sandbox order on production");
      await applyBank(client, row, b.state === "refunding" ? "reversed" : "success");
    } else {
      const status = await checkedBankStatus(client, row);
      await applyBank(client, row, status);
      if (
        now >= (b.bankActionAt ?? 0) &&
        ((b.state === "capturing" && status === "hold") ||
          (b.state === "refunding" && ["hold", "success"].includes(status)))
      ) {
        b.bankActionAt = now + 60_000;
        await save(client, row);
        if (b.state === "capturing") await finalizeMonoInvoice(b.invoice, b.price);
        else await cancelMonoInvoice(b.invoice, row.id);
      }
    }
  }
  if (b.state === "paid") {
    if (now >= b.expires) {
      await clean(row, false);
      b.purged = true;
      await save(client, row);
      return;
    }
    if (!b.cleaned) {
      await clean(row, true);
      await save(client, row);
    }
    if (!b.notified) {
      b.nextTick = now + 15 * 60_000;
      await save(client, row);
      const subject = albumCopy(row.lang)("Ваш фотоальбом готов");
      const url = b.origin + returnPath(row);
      const text =
        albumCopy(row.lang)("Откройте заказ, чтобы скачать семейный фильм.");
      const safeUrl = url.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
      await sendEmail({
        to: row.email,
        subject,
        text: text + "\n" + url,
        html: `<p><a href="${safeUrl}">${text}</a></p>`,
      });
      b.notified = true;
      await save(client, row);
    }
  } else if (["failed", "closed", "refunding"].includes(b.state) && !b.cleaned) {
    await clean(row, false);
    await save(client, row);
  }
}

let running = false;
export async function tickPhotoAlbums() {
  if (running) return;
  running = true;
  try {
    const { rows } = await (
      await getDb()
    ).query<{ id: string }>(
      `SELECT id FROM app.orders WHERE product_type='photo_album'
      AND COALESCE((payload_json->>'nextTick')::bigint,0)<=$1 AND CASE payload_json->>'state'
        WHEN 'paid' THEN NOT COALESCE((payload_json->>'purged')::boolean,false)
          AND (NOT COALESCE((payload_json->>'notified')::boolean,false) OR expires_at<=NOW())
        WHEN 'draft' THEN expires_at<=NOW() WHEN 'preview' THEN expires_at<=NOW()
        WHEN 'failed' THEN NOT COALESCE((payload_json->>'cleaned')::boolean,false)
        WHEN 'closed' THEN NOT COALESCE((payload_json->>'cleaned')::boolean,false) ELSE TRUE END
      ORDER BY COALESCE((payload_json->>'nextTick')::bigint,0),created_at LIMIT 12`,
      [Date.now()],
    );
    for (const { id } of rows) {
      try {
        await albumLock(id, null, tick);
      } catch (error) {
        if (!(error instanceof PhotoError && error.message === "order_busy"))
          console.warn("[photo-album] processing deferred", id);
      }
    }
  } finally {
    running = false;
  }
}

export async function listAlbumOrdersForCustomer(email: string) {
  const { rows } = await (
    await getDb()
  ).query<Row & { created_at: Date; status: string }>(
    `SELECT ${readColumns},created_at,status FROM app.orders
    WHERE product_type='photo_album' AND customer_email=$1 AND expires_at>NOW() ORDER BY created_at DESC LIMIT 50`,
    [email],
  );
  return rows.map((row) => {
    const view = publicAlbum(row);
    return {
      id: row.id,
      productType: "photo_album",
      lang: row.lang,
      status: row.status,
      title: albumCopy(row.lang)("Оживление фотоальбома"),
      priceKopiykas: view.priceKopiykas,
      createdAt: row.created_at.toISOString(),
      expiresAt: view.expiresAt,
      daysLeft: Math.max(0, Math.ceil((row.body.expires - Date.now()) / (24 * hour))),
      orderUrl: "/album-orders/" + row.id,
      downloadUrl: view.downloadUrl ?? null,
    };
  });
}

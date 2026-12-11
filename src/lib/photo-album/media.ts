import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile, rename, rm, writeFile } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import sharp from "sharp";
import { getStoragePaths } from "@/lib/storage";
import { PhotoError } from "@/lib/photo-animation/orders";
import type { FalPhotoProfile } from "@/lib/photo-animation/fal-model";

const run = promisify(execFile);
export const MB = 1024 * 1024;
export type Aspect = "16:9" | "9:16";
export type ProviderTask = { request_id: string; status_url: string; response_url: string };

export function albumDir(id: string) {
  if (!/^ord_[a-f0-9]{16}$/.test(id)) throw new PhotoError("order_not_found", 404);
  return path.join(getStoragePaths().STORAGE_ROOT, "photo-albums", id);
}

export async function storePhoto(file: File, dest: string) {
  if (!file.size || file.size > 10 * MB) throw new PhotoError("invalid_photo", 400);
  const photo = sharp(Buffer.from(await file.arrayBuffer()), {
    limitInputPixels: 48_000_000,
    failOn: "warning",
  });
  try {
    const { width, height, format, pages } = await photo.metadata();
    if (
      !width ||
      !height ||
      width < 128 ||
      height < 128 ||
      (pages ?? 1) !== 1 ||
      !["jpeg", "png", "webp"].includes(format ?? "")
    )
      throw new Error("Invalid image");
    await photo
      .autoOrient()
      .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
      .toColorspace("srgb")
      .flatten({ background: "#202020" })
      .jpeg({ quality: 90 })
      .toFile(dest);
  } catch {
    throw new PhotoError("invalid_photo", 400);
  }
}

export async function storeMusic(file: File, dest: string) {
  if (!file.size || file.size > 20 * MB) throw new PhotoError("invalid_music", 400);
  await writeFile(dest, Buffer.from(await file.arrayBuffer()));
  try {
    const { stdout } = await run(
      "ffprobe",
      [
        "-v",
        "error",
        "-protocol_whitelist",
        "file,pipe",
        "-format_whitelist",
        "mov,mp3,wav",
        "-show_entries",
        "format=duration:stream=codec_type,codec_name",
        "-of",
        "json",
        dest,
      ],
      { timeout: 8000, maxBuffer: 16 * 1024 },
    );
    const info = JSON.parse(stdout) as {
      format?: { duration?: string };
      streams?: { codec_type: string; codec_name: string }[];
    };
    const audio = info.streams?.filter((s) => s.codec_type === "audio");
    const duration = Number(info.format?.duration);
    if (
      audio?.length !== 1 ||
      !/^(mp3|aac|alac|pcm_[a-z0-9]+)$/.test(audio[0].codec_name) ||
      !Number.isFinite(duration) ||
      duration <= 0 ||
      duration > 1800
    )
      throw new Error("Invalid audio");
    const mimeType =
      audio[0].codec_name === "mp3"
        ? "audio/mpeg"
        : audio[0].codec_name.startsWith("pcm_")
          ? "audio/wav"
          : "audio/mp4";
    return { duration, mimeType };
  } catch {
    throw new PhotoError("invalid_music", 400);
  }
}

export async function checkMusicOffset(file: string, start: number) {
  const { stdout } = await run(
    "ffprobe",
    [
      "-v",
      "error",
      "-protocol_whitelist",
      "file,pipe",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      file,
    ],
    { timeout: 8000, maxBuffer: 1024 },
  );
  const duration = Number(stdout.trim());
  if (!Number.isFinite(duration) || start >= duration) throw new PhotoError("invalid_music", 400);
}

function falUrl(value: string, queue: boolean) {
  const uri = new URL(value);
  if (
    uri.protocol !== "https:" ||
    uri.port ||
    uri.username ||
    uri.password ||
    (queue ? uri.hostname !== "queue.fal.run" : !uri.hostname.endsWith(".fal.media"))
  )
    throw new Error("Unexpected provider URL");
  return uri;
}

export async function submitScene(input: {
  endpoint: string;
  key: string;
  profile: FalPhotoProfile;
  aspect: Aspect;
  file: string;
  prompt: string;
}) {
  const horizontal = input.aspect === "16:9";
  const formatted = await sharp(await readFile(input.file))
    .resize(horizontal ? 1920 : 1080, horizontal ? 1080 : 1920, { fit: "contain", background: "#202020" })
    .jpeg({ quality: 90 })
    .toBuffer();
  const profile = input.profile[input.aspect];
  const response = await fetch(falUrl(`https://queue.fal.run/${input.endpoint}`, true), {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(25_000),
    headers: {
      Authorization: `Key ${input.key}`,
      "Content-Type": "application/json",
      "X-Fal-Store-IO": "0",
      "X-Fal-Object-Lifecycle-Preference": '{"expiration_duration_seconds":3600}',
    },
    body: JSON.stringify({
      ...profile.parameters,
      [profile.imageField]: `data:image/jpeg;base64,${formatted.toString("base64")}`,
      prompt: input.prompt,
    }),
  });
  if (response.status === 429) throw new PhotoError("provider_busy", 429);
  if (!response.ok) throw new Error("Provider rejected submission");
  const job = (await response.json()) as ProviderTask;
  if (!job.request_id) throw new Error("Missing request ID");
  falUrl(job.status_url, true);
  falUrl(job.response_url, true);
  return job;
}

export async function retrieveScene(task: ProviderTask, key: string, dest: string) {
  const options = { headers: { Authorization: `Key ${key}` }, redirect: "error" as const };
  const progress = await fetch(falUrl(task.status_url, true), {
    ...options,
    signal: AbortSignal.timeout(12_000),
  });
  if (!progress.ok) throw new Error("Provider status unavailable");
  if ((await progress.json()).status !== "COMPLETED") return false;
  const result = await fetch(falUrl(task.response_url, true), {
    ...options,
    signal: AbortSignal.timeout(12_000),
  });
  if (!result.ok) {
    if (result.status >= 400 && result.status < 500 && result.status !== 429)
      throw new PhotoError("scene_rejected");
    throw new Error("Provider result unavailable");
  }
  const data = (await result.json()) as { video?: { url?: string } };
  if (!data.video?.url) throw new PhotoError("scene_rejected");
  const download = await fetch(falUrl(data.video.url, false), {
    redirect: "error",
    signal: AbortSignal.timeout(35_000),
  });
  if (!download.ok || !download.body) throw new Error("Provider video unavailable");
  const temp = dest + ".part";
  let size = 0;
  try {
    await pipeline(
      Readable.fromWeb(download.body as Parameters<typeof Readable.fromWeb>[0]),
      new Transform({
        transform(chunk: Buffer, _enc, callback) {
          size += chunk.length;
          callback(size > 64 * MB ? new Error("Oversized video") : null, chunk);
        },
      }),
      createWriteStream(temp),
    );
    if (!size) throw new Error("Empty video");
    await rename(temp, dest);
  } finally {
    await rm(temp, { force: true });
  }
  return true;
}

export async function buildPreview(file: string, preview: string, aspect: Aspect) {
  const temp = preview + ".part.mp4";
  const scale = aspect === "16:9" ? "scale=-2:480" : "scale=480:-2";
  try {
    await run(
      "ffmpeg",
      [
        "-nostdin",
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-threads",
        "1",
        "-i",
        file,
        "-an",
        "-filter_threads",
        "1",
        "-vf",
        `${scale},drawtext=fontfile=georgia.ttf:text=VideoVitannya:fontcolor=white@0.75:fontsize=26:x=(w-tw)/2:y=h-th-20:box=1:boxcolor=black@0.4`,
        "-c:v",
        "libx264",
        "-threads",
        "1",
        "-preset",
        "veryfast",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        temp,
      ],
      { cwd: getStoragePaths().FONTS_DIR, timeout: 45_000, maxBuffer: 20_000, windowsHide: true },
    );
    await rename(temp, preview);
  } finally {
    await rm(temp, { force: true });
  }
}

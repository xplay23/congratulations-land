import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFile, mkdir, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { assertSafeId } from "../safe-id";

export interface AlbumManifest {
  scenes: { file: string; caption?: string }[];
  music: string;
  musicStart?: number;
  output: string;
  title?: string;
  dedication?: string;
  style?: "classic" | "paper" | "retro" | "cinema";
  aspect?: "16:9" | "9:16";
}

const execute = promisify(execFile);
const fps = 24;

async function probe(file: string) {
  const { stdout } = await execute(
    "ffprobe",
    [
      "-v",
      "error",
      "-protocol_whitelist",
      "file",
      "-show_entries",
      "stream=codec_type,duration,width,height:format=duration",
      "-of",
      "json",
      file,
    ],
    { timeout: 15000, windowsHide: true },
  );
  return JSON.parse(stdout) as {
    streams: {
      codec_type: string;
      duration?: string;
      width?: number;
      height?: number;
    }[];
    format: { duration?: string };
  };
}

function ffmpeg(cwd: string, args: string[]) {
  return execute(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-nostdin",
      "-y",
      "-filter_threads",
      "1",
      ...args,
    ],
    { cwd, timeout: 180000, killSignal: "SIGKILL", windowsHide: true },
  );
}

function captionLines(value: string, columns: number) {
  const lines: string[] = [];
  let current = "";
  for (const word of value.trim().replace(/\s+/g, " ").split(" ")) {
    if (current && current.length + word.length >= columns) {
      lines.push(current);
      current = "";
    }
    const parts = word.match(new RegExp(`.{1,${columns}}`, "gu")) ?? [];
    for (const part of parts) {
      if (current.length >= columns) {
        lines.push(current);
        current = "";
      }
      current = current ? current + " " + part : part;
    }
  }
  if (current) lines.push(current);
  return lines.join("\n");
}

// Only the shared video worker calls this renderer. Each child process ends
// before the next scene starts. Final muxing does not decode the video again.
export async function renderAlbum(orderId: string, manifest: AlbumManifest) {
  const root = path.resolve("storage", "photo-albums", assertSafeId(orderId));
  const cache = path.join(root, "render-cache");
  const localFile = (file: string) => {
    if (typeof file !== "string" || !path.isAbsolute(file))
      throw new Error("Invalid album file");
    const relative = path.relative(root, file);
    if (!relative || relative.startsWith("..") || path.isAbsolute(relative))
      throw new Error("Invalid album path");
    return path.resolve(file);
  };
  if (
    !Array.isArray(manifest.scenes) ||
    manifest.scenes.length < 5 ||
    manifest.scenes.length > 15
  ) {
    throw new Error("Expected 5 to 15 album scenes");
  }
  const music = localFile(manifest.music);
  const portrait = manifest.aspect === "9:16";
  const [width, height] = portrait ? [1080, 1920] : [1920, 1080];
  const style = manifest.style ?? "classic";
  const paper = style === "paper";
  const inset = paper ? 96 : style === "retro" ? 42 : 0;
  const output = localFile(manifest.output);
  const musicStart = manifest.musicStart ?? 0;
  const soundtrack = await probe(music);
  if (
    !soundtrack.streams.some((stream) => stream.codec_type === "audio") ||
    !Number.isFinite(musicStart) ||
    musicStart < 0 ||
    musicStart >= Number(soundtrack.format.duration)
  ) {
    throw new Error("Invalid album soundtrack or start time");
  }
  await mkdir(cache, { recursive: true });
  await copyFile(
    path.resolve("assets/fonts/georgia.ttf"),
    path.join(cache, "album.ttf"),
  );
  const playlist: string[] = [];
  let total = 0;
  for (const [index, scene] of manifest.scenes.entries()) {
    const input = localFile(scene.file);
    const media = await probe(input);
    const video = media.streams.find((stream) => stream.codec_type === "video");
    const duration = Number(video?.duration ?? media.format.duration);
    if (
      !video ||
      !Number.isFinite(duration) ||
      duration < 0.5 ||
      duration > 16
    ) {
      throw new Error("Invalid album scene");
    }
    const frames = Math.round(duration * fps);
    const seconds = frames / fps;
    const texts = [
      scene.caption || "",
      index === 0 ? manifest.title || "" : "",
      index === manifest.scenes.length - 1 ? manifest.dedication || "" : "",
    ];
    const meta = await stat(input);
    const key = createHash("sha256")
      .update(
        JSON.stringify([
          7,
          style,
          width,
          height,
          input,
          meta.size,
          meta.mtimeMs,
          frames,
          texts,
        ]),
      )
      .digest("hex");
    const name = key + ".mp4";
    const ready = path.join(cache, name);
    const exists = await stat(ready).catch(() => null);
    if (!exists?.size) {
      const filters = [
        `fps=${fps}`,
        `scale=${width - inset}:${height - inset}:force_original_aspect_ratio=decrease:force_divisible_by=2`,
        `pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:color=${paper ? "0xf7edd9" : style === "retro" ? "0x473226" : "0x191714"}`,
        "setsar=1",
        "format=yuv420p",
      ];
      if (style === "retro")
        filters.push("hue=s=0.55", "colorbalance=rs=0.09:bs=-0.09");
      if (style === "cinema")
        filters.push("eq=contrast=1.06:saturation=0.9", "vignette=PI/6");
      for (const [i, text] of texts.entries()) {
        if (!text.trim()) continue;
        const file = `text-${i}.txt`;
        await writeFile(
          path.join(cache, file),
          captionLines(text, portrait ? 21 : 38),
          "utf8",
        );
        const y = i === 0 ? "h-th-74" : "70";
        filters.push(
          `drawtext=fontfile=album.ttf:textfile=${file}:expansion=none:fontsize=46:` +
            `fontcolor=${paper ? "0x39251b" : "white"}:box=1:boxcolor=${paper ? "0xfff8ed@0.92" : "black@0.56"}:boxborderw=12:x=(w-tw)/2:y=${y}`,
        );
      }
      filters.push("fade=t=in:s=0:n=4", `fade=t=out:s=${frames - 5}:n=4`);
      await ffmpeg(cache, [
        "-threads",
        "1",
        "-protocol_whitelist",
        "file",
        "-i",
        input,
        "-map",
        "0:v:0",
        "-an",
        "-sn",
        "-dn",
        "-map_metadata",
        "-1",
        "-vf",
        filters.join(","),
        "-frames:v",
        String(frames),
        "-c:v",
        "libx264",
        "-threads",
        "1",
        "-preset",
        "superfast",
        "-tune",
        "zerolatency",
        "-crf",
        "22",
        "-maxrate",
        "4M",
        "-bufsize",
        "4M",
        "-bf",
        "0",
        // Keep seek points on closed GOP boundaries, including after fades.
        "-g",
        String(fps * 2),
        "-sc_threshold",
        "0",
        "-video_track_timescale",
        "24000",
        "scene.partial.mp4",
      ]);
      await rename(path.join(cache, "scene.partial.mp4"), ready);
    }
    playlist.push(`file '${name}'`);
    total += seconds;
  }
  await writeFile(
    path.join(cache, "clips.txt"),
    playlist.join("\n") + "\n",
    "utf8",
  );
  const durationText = total.toFixed(3);
  await ffmpeg(cache, [
    "-f",
    "concat",
    "-safe",
    "1",
    "-i",
    "clips.txt",
    "-threads",
    "1",
    "-stream_loop",
    "-1",
    "-ss",
    String(musicStart),
    "-protocol_whitelist",
    "file",
    "-i",
    music,
    "-map",
    "0:v:0",
    "-map",
    "1:a:0",
    "-map_metadata",
    "-1",
    "-c:v",
    "copy",
    "-t",
    durationText,
    "-af",
    `afade=t=in:d=0.25,afade=t=out:st=${(total - 1).toFixed(3)}:d=1`,
    "-c:a",
    "aac",
    "-b:a",
    "160k",
    "-ar",
    "48000",
    "-ac",
    "2",
    "-threads",
    "1",
    "-movflags",
    "+faststart",
    "film.partial.mp4",
  ]);
  const staged = path.join(cache, "film.partial.mp4");
  const result = await probe(staged);
  const visual = result.streams.find((stream) => stream.codec_type === "video");
  const audio = result.streams.find((stream) => stream.codec_type === "audio");
  if (
    !visual ||
    visual.width !== width ||
    visual.height !== height ||
    !audio ||
    !(Math.abs(Number(visual.duration) - total) < 0.25) ||
    !(Math.abs(Number(audio.duration) - total) < 0.25)
  ) {
    throw new Error("Incomplete album render");
  }
  await rename(staged, output);
}

import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { NextRequest } from "next/server";
import { readAlbum } from "@/lib/photo-album/orders";
import { albumDir } from "@/lib/photo-album/media";
import { getVerifiedEmailFromCookie } from "@/lib/session";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const email = await getVerifiedEmailFromCookie();
    if (!email) return new Response(null, { status: 401 });
    const { id } = await params;
    const album = await readAlbum(id, email);
    const kind = req.nextUrl.searchParams.get("kind");
    const assetId = req.nextUrl.searchParams.get("assetId") ?? "";
    const frame =
      kind === "frame" &&
      /^a_[a-f0-9]{16}$/.test(assetId) &&
      album.scenes?.some((s) => s.imageUrl.endsWith("&assetId=" + assetId));
    if (
      Date.parse(album.expiresAt) <= Date.now() ||
      !(
        (kind === "preview" && album.previewUrl) ||
        (kind === "final" && album.downloadUrl) ||
        (kind === "music" && album.musicUrl) ||
        frame
      )
    ) {
      return new Response(null, { status: 404 });
    }
    const file = path.join(
      albumDir(id),
      frame
        ? assetId + ".jpg"
        : kind === "music"
          ? "music.audio"
          : kind === "final"
            ? "album.mp4"
            : "preview.mp4",
    );
    const { size } = await stat(file);
    const headers = new Headers({
      "content-type": frame
        ? "image/jpeg"
        : kind === "music"
          ? (album.musicMime ?? "application/octet-stream")
          : "video/mp4",
      "cache-control": "private, no-store",
      "accept-ranges": "bytes",
      "x-content-type-options": "nosniff",
    });
    if (kind === "final" && req.nextUrl.searchParams.get("inline") !== "1")
      headers.set("content-disposition", 'attachment; filename="photo-album.mp4"');
    const range = req.headers.get("range");
    const match = range && /^bytes=(\d*)-(\d*)$/.exec(range);
    const start = match ? (match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]))) : 0;
    const end = match && match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
    if (range && (!match || !(match[1] || match[2]) || !Number.isSafeInteger(start) || start > end)) {
      headers.set("content-range", `bytes */${size}`);
      return new Response(null, { status: 416, headers });
    }
    headers.set("content-length", String(end - start + 1));
    if (range) headers.set("content-range", `bytes ${start}-${end}/${size}`);
    return new Response(Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream, {
      status: range ? 206 : 200,
      headers,
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}

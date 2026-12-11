import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { resolveAlbumMusicTrack } from "@/lib/photo-album/settings";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^asset-[1-9]\d*$/.test(id)) return new Response(null, { status: 404 });
  const track = await resolveAlbumMusicTrack(id);
  if (!track) return new Response(null, { status: 404 });
  const info = await stat(track.filePath).catch(() => null);
  if (!info?.isFile()) return new Response(null, { status: 404 });
  return new Response(Readable.toWeb(createReadStream(track.filePath)) as ReadableStream, {
    headers: {
      "Content-Type": track.mimeType,
      "Content-Length": String(info.size),
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

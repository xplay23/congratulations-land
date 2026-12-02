import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { NextRequest } from "next/server";
import { getVerifiedEmailFromCookie } from "@/lib/session";
import { assetPath, ownedPhotoOrder } from "@/lib/photo-animation/orders";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const email = await getVerifiedEmailFromCookie();
    if (!email) return new Response(null, { status: 401 });
    const order = await ownedPhotoOrder((await params).id, email);
    const index = Number(req.nextUrl.searchParams.get("version"));
    const full = req.nextUrl.searchParams.get("full") === "1";
    const inline = req.nextUrl.searchParams.get("inline") === "1";
    if (!order || order.purged || !order.ready.includes(index)) return new Response(null, { status: 404 });
    if (full ? order.state !== "paid" || order.selected !== index || Date.now() >= (order.retention ?? 0)
             : !["preview", "queued", "rendering", "submitting", "capturing"].includes(order.state)) {
      return new Response(null, { status: 404 });
    }
    const file = assetPath(order, index, full);
    const { size } = await stat(file);
    const headers = new Headers({ "Content-Type": "video/mp4", "Cache-Control": "private, no-store", "Accept-Ranges": "bytes" });
    if (full && !inline) headers.set("Content-Disposition", 'attachment; filename="videovitannya.mp4"');
    const range = req.headers.get("range");
    if (!range) {
      headers.set("Content-Length", String(size));
      return new Response(Readable.toWeb(createReadStream(file)) as ReadableStream, { headers });
    }
    const match = /^bytes=(\d+)-(\d*)$/.exec(range);
    const start = Number(match?.[1]);
    const end = Math.min(match?.[2] ? Number(match[2]) : size - 1, size - 1);
    if (!match || start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    headers.set("Content-Length", String(end - start + 1));
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    return new Response(Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream, { status: 206, headers });
  } catch {
    return new Response(null, { status: 404 });
  }
}

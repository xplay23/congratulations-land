import { NextRequest, NextResponse } from "next/server";
import { uploadAlbumAsset, readAlbum } from "@/lib/photo-album/orders";
import { MB } from "@/lib/photo-album/media";
import { PhotoError } from "@/lib/photo-animation/orders";
import { photoError } from "@/lib/photo-animation/http";
import { getVerifiedEmailFromCookie } from "@/lib/session";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const email = await getVerifiedEmailFromCookie();
    if (!email) throw new PhotoError("verify_email", 401);
    const { id } = await params;
    if ((await readAlbum(id, email)).state !== "draft") throw new PhotoError("invalid_action");
    const limit = 20 * MB + 16 * 1024;
    const contentType = req.headers.get("content-type") ?? "";
    if (!req.body || !contentType.startsWith("multipart/form-data"))
      throw new PhotoError("invalid_upload", 400);
    if (Number(req.headers.get("content-length")) > limit) throw new PhotoError("upload_too_large", 413);
    let bytes = 0;
    const bounded = req.body.pipeThrough(
      new TransformStream<Uint8Array, Uint8Array>({
        transform(chunk, controller) {
          bytes += chunk.length;
          if (bytes > limit) throw new PhotoError("upload_too_large", 413);
          controller.enqueue(chunk);
        },
      }),
    );
    const form = await new Response(bounded, { headers: { "content-type": contentType } })
      .formData()
      .catch(() => {
        throw new PhotoError(
          bytes > limit ? "upload_too_large" : "invalid_upload",
          bytes > limit ? 413 : 400,
        );
      });
    const kind = form.get("kind");
    const file = form.get("file");
    if ((kind !== "photo" && kind !== "music") || !(file instanceof File))
      throw new PhotoError("invalid_upload", 400);
    return NextResponse.json(await uploadAlbumAsset(id, email, kind, file));
  } catch (error) {
    return photoError(error);
  }
}

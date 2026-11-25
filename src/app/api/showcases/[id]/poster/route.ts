import { execFile } from "node:child_process";
import { realpath } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { getPayload } from "engine/lib/payload";

const renderPage = promisify(execFile);

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return new Response(null, { status: 404 });

  try {
    const payload = await getPayload();
    const showcase = await payload.findByID({
      collection: "showcases",
      id,
      depth: 1,
      overrideAccess: false,
      disableErrors: true,
    });
    if (showcase?.kind !== "storybook_pdf" || !showcase.usePdfFirstPage) {
      return new Response(null, { status: 404 });
    }

    const upload = showcase.mediaFile;
    const relativePdf = upload && typeof upload === "object" && upload.filename
      ? `media/${upload.filename}`
      : showcase.mediaUrl?.startsWith("/") && showcase.mediaUrl.slice(1);
    if (!relativePdf || !relativePdf.toLowerCase().endsWith(".pdf")) {
      return new Response(null, { status: 404 });
    }

    const publicDirectory = await realpath(path.resolve("public"));
    const pdf = await realpath(path.resolve(publicDirectory, relativePdf));
    const relativePath = path.relative(publicDirectory, pdf);
    if (!relativePath || relativePath.startsWith(`..${path.sep}`) || path.isAbsolute(relativePath)) {
      return new Response(null, { status: 404 });
    }

    const { stdout } = await renderPage(
      "pdftoppm",
      ["-f", "1", "-l", "1", "-scale-to", "1200", "-singlefile", "-jpeg", pdf],
      { encoding: "buffer", timeout: 10000, maxBuffer: 4 * 1024 * 1024 },
    );
    return new Response(new Uint8Array(stdout), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}

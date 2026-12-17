import fs from "node:fs";
import path from "node:path";
import { getPayload } from "@engine/lib/payload";

import { probeMediaFile } from "@/lib/video/ffprobe";

type AssetKind =
  "video" | "voice_static" | "bgm" | "ambient" | "image" | "font";
type AssetLang = "any" | "uk" | "ru";

export async function ensurePipelineAsset(
  payload: Awaited<ReturnType<typeof getPayload>>,
  opts: {
    label: string;
    filePath: string;
    assetKind: AssetKind;
    lang: AssetLang;
    mimeType: string;
    notes?: string;
  },
): Promise<{ id: number; durationSec?: number }> {
  const existing = await payload.find({
    collection: "pipeline-assets" as never,
    where: { label: { equals: opts.label } },
    limit: 1,
    overrideAccess: true,
  });

  if (existing.docs.length > 0) {
    const doc = existing.docs[0] as unknown as {
      id: number | string;
      durationSec?: number;
    };
    return { id: Number(doc.id), durationSec: doc.durationSec };
  }

  if (!fs.existsSync(opts.filePath)) {
    throw new Error(`Missing source file for seed: ${opts.filePath}`);
  }

  const dataBuf = fs.readFileSync(opts.filePath);
  const probed = await probeMediaFile(opts.filePath);
  const ext = path.extname(opts.filePath);
  const baseName = `${opts.label.replace(/[^a-zA-Z0-9_-]+/g, "_").toLowerCase()}${ext}`;

  const created = await payload.create({
    collection: "pipeline-assets" as never,
    overrideAccess: true,
    context: { skipMediaProbe: true },
    data: {
      label: opts.label,
      assetKind: opts.assetKind,
      lang: opts.lang,
      durationSec: probed.durationSec,
      width: probed.width,
      height: probed.height,
      fps: probed.fps,
      notes:
        opts.notes ||
        `Seeded from ${path.relative(process.cwd(), opts.filePath)}`,
    } as never,
    file: {
      data: dataBuf,
      mimetype: opts.mimeType,
      name: baseName,
      size: dataBuf.length,
    },
  });

  const cDoc = created as unknown as {
    id: number | string;
    durationSec?: number;
  };
  console.log(
    `[seed-video] Created PipelineAsset #${cDoc.id}: ${opts.label} (${probed.durationSec ?? "?"}s)`,
  );
  return { id: Number(cDoc.id), durationSec: probed.durationSec };
}

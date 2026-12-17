import { albumCopy } from "@/lib/photo-album/copy";
import path from "node:path";
import { getPayload } from "@engine/lib/payload";
import { PIPELINE_ASSETS_DIR } from "@engine/collections/PipelineAssets";
import type { Lang } from "@/lib/types";
import { PHOTO_ALBUM_LIMITS, PHOTO_ALBUM_TARIFF } from "./pricing";

import { library } from "./library";

const contentTypes: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
};

async function readAlbumCatalog(lang: Lang) {
  const payload = await getPayload();
  const [services, assets] = await Promise.all([
    payload.find({
      collection: "services",
      locale: lang,
      where: { serviceKey: { equals: "photo_album" } },
      depth: 0,
      limit: 1,
      select: {
        status: true,
        albumBuiltinMusic: true,
        albumAssemblyPriceUah: true,
        albumPerPhotoPriceUah: true,
      },
    }),
    payload.find({
      collection: "pipeline-assets",
      where: {
        and: [
          { assetKind: { equals: "bgm" } },
          { albumMusicAllowed: { equals: true } },
        ],
      },
      select: {
        label: true,
        filename: true,
        albumMusicLicense: true,
        albumMood: true,
        albumInstruments: true,
        albumArtist: true,
        albumStart: true,
        albumSort: true,
        durationSec: true,
      },
      sort: "label",
      depth: 0,
      pagination: false,
      overrideAccess: true,
    }),
  ]);
  const service = services.docs[0];
  const t = albumCopy(lang);
  const builtins =
    service?.albumBuiltinMusic === false
      ? []
      : library.map((track, index) => {
          const previewUrl = `/samples/photo-album/music/${track.id}.mp3`;
          return {
            ...track,
            title: t(track.title),
            mood: t(track.mood),
            instruments: "",
            start: 0,
            sort: 10 + index * 10,
            previewUrl,
            filePath: path.join(process.cwd(), "public", previewUrl),
            mimeType: "audio/mpeg",
          };
        });
  const tracks = [...builtins];
  for (const asset of assets.docs) {
    const filename = asset.filename;
    if (
      typeof filename !== "string" ||
      typeof asset.label !== "string" ||
      typeof asset.albumMusicLicense !== "string" ||
      !asset.albumMusicLicense.trim() ||
      !filename ||
      /[\\/:]/.test(filename) ||
      filename !== path.basename(filename)
    )
      continue;
    const mimeType = contentTypes[path.extname(filename).toLowerCase()];
    if (!mimeType) continue;
    const id = `asset-${asset.id}`;
    const meta = asset as typeof asset & {
      albumStart?: number;
      albumSort?: number;
      albumArtist?: string;
      albumMood?: string;
      albumInstruments?: string;
      durationSec?: number;
    };
    const duration = meta.durationSec || 0;
    tracks.push({
      mood: meta.albumMood?.trim() || t("Другие"),
      artist: meta.albumArtist || "",
      instruments: meta.albumInstruments || "",
      start:
        meta.albumStart && meta.albumStart < duration ? meta.albumStart : 0,
      duration: Math.round(duration),
      sort: meta.albumSort ?? 1000,
      id,
      title: asset.label,
      previewUrl: `/api/photo-album/music/${id}`,
      filePath: path.join(PIPELINE_ASSETS_DIR, filename),
      mimeType,
    });
  }
  return { service, tracks: tracks.sort((a, b) => a.sort - b.sort) };
}

export async function getPhotoAlbumSettings(lang: Lang = "ru") {
  const { service, tracks } = await readAlbumCatalog(lang);
  return {
    enabled: service?.status === "active",
    ...PHOTO_ALBUM_LIMITS,
    assemblyPriceUah:
      typeof service?.albumAssemblyPriceUah === "number"
        ? service.albumAssemblyPriceUah
        : PHOTO_ALBUM_TARIFF.assemblyPriceUah,
    perPhotoPriceUah:
      typeof service?.albumPerPhotoPriceUah === "number"
        ? service.albumPerPhotoPriceUah
        : PHOTO_ALBUM_TARIFF.perPhotoPriceUah,
    tracks: tracks.map(
      ({
        id,
        title,
        previewUrl,
        mood,
        artist,
        instruments,
        start,
        duration,
      }) => ({
        id,
        title,
        previewUrl,
        mood,
        artist,
        instruments,
        start,
        duration,
      }),
    ),
  };
}

export async function resolveAlbumMusicTrack(id: string) {
  const { tracks } = await readAlbumCatalog("ru");
  return tracks.find((track) => track.id === id) ?? null;
}

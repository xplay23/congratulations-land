import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { getPayload } from "@engine/lib/payload";
import { parseTimelineConfig } from "@/lib/video/template-schema";
import {
  getVideoTemplateBySlug,
  buildAssembleManifestFromTemplate,
  runAssembleVideoScript,
} from "@/lib/video/manifest-builder";
import { ensurePipelineAsset } from "./video-assets";
import { elf, record, root, santa, scripts } from "./santa-audio";

const slug = "santa-letter";
const poster = "/samples/santa_preview.jpg";
const keys =
  "01 02 02b 03 04 05 06 07 08 08b 09 10 11 11b 11c 12 13 14a 14launch 14b".split(
    " ",
  );
const timings: Record<string, [number, number]> = {
  "03": [0.14, 4.18],
  "06": [0.39, 7.25],
  "07": [0.12, 4.65],
  "08": [0.1, 6.65],
  "10": [1.2, 3],
  "11": [0.12, 30],
  "12": [0.35, 7.2],
  "13": [0.08, 7.62],
  "14launch": [0.1, 2],
};
const locales = ["uk", "ru"] as const;
type Locale = (typeof locales)[number];
const labels = {
  uk: scripts.uk.labels,
  ru: {
    title: "Персональное видеопоздравление от Санты",
    sender: "От кого письмо? Например, от Андрюши",
    mischief: "Маленькая шалость (по желанию)",
    photo: "Фото в книге Санты",
    advice:
      "Санта обещает подарок. Подготовьте его заранее, чтобы вручить после просмотра.",
  },
};

async function seed() {
  const db = await getPayload();
  const parent = (
    await db.find({
      collection: "services",
      where: { slug: { equals: "svyatyj-mykolaj" } },
      depth: 0,
      limit: 1,
    })
  ).docs[0];
  if (!parent) throw Error("Seed the video service first");
  const shots = [];
  async function asset(
    filePath: string,
    key: string,
    assetKind: "video" | "voice_static" | "bgm",
    lang: Locale | "any" = "any",
  ) {
    const hash = createHash("sha256")
      .update(fs.readFileSync(filePath))
      .digest("hex")
      .slice(0, 12);
    return ensurePipelineAsset(db, {
      label: ["santa", key, lang, hash].join("_"),
      assetKind,
      lang,
      filePath,
      mimeType: assetKind === "video" ? "video/mp4" : "audio/mpeg",
    });
  }
  for (const key of keys) {
    const video = await asset(root + "/videos/" + key + ".mp4", key, "video");
    const voiceLines: Record<Locale, unknown[]> = { uk: [], ru: [] };
    for (const lang of locales) {
      const text = (scripts[lang].lines as Record<string, string>)[key];
      if (!text) continue;
      const audio = await asset(
        root + "/audio/" + lang + "_" + key + ".mp3",
        key,
        "voice_static",
        lang,
      );
      const [offsetSec, autoFitTargetSec] = timings[key];
      voiceLines[lang].push({
        id: "line_" + key,
        mode: text.includes("{") ? "dynamic" : "static",
        text,
        offsetSec,
        sampleDurationSec: audio.durationSec,
        audioAssetId: audio.id,
        voiceId: key === "03" ? elf : undefined,
        autoFitTargetSec,
        autoFitMaxTempo: key === "11" ? 1 : 1.2,
      });
    }
    const photo = key === "10";
    const fit = ["03", "06", "13"].includes(key);
    const duration = video.durationSec!;
    shots.push({
      id: "santa_" + key,
      key,
      videoAssetId: video.id,
      sourceDurationSec: duration,
      voiceLines,
      durationMode: fit ? "fit_to_speech" : "fixed",
      fixedDuration: duration,
      fitToSpeech: fit
        ? {
            voiceLineId: "line_" + key,
            minDur: duration,
            maxDur: duration * 1.35,
            overflowStrategy: "slow_video",
            padAfterSpeech: 0.24,
          }
        : undefined,
      speechGroup: key.startsWith("11") ? "year" : undefined,
      transitionIn: {
        type: "fade",
        duration: photo ? 0.45 : key.startsWith("11") ? 0.2 : 0.083,
      },
      photoZoom: photo,
      overlays: photo
        ? [
            {
              id: "book_photo",
              photoFieldKey: "photo",
              cx: 352,
              cy: 360,
              width: 382,
              height: 458,
              borderRadius: 5,
              framePreset: "none",
              fadeInStart: 0,
              fadeInDuration: 0,
            },
          ]
        : [],
      keepClipAudioVolume: [
        "01",
        "02",
        "02b",
        "05",
        "14a",
        "14launch",
        "14b",
      ].includes(key)
        ? 0.14
        : 0,
    });
  }
  const medium = { uk: scripts.uk.sample, ru: scripts.ru.sample };
  function preset(lang: Locale, size: "short" | "max") {
    const sample = medium[lang];
    const first = sample.achievement.split(". ")[0];
    return size === "short"
      ? { ...sample, achievement: first }
      : { ...sample, mischief: scripts[lang].exampleMischief };
  }
  const timelineConfig = parseTimelineConfig({
    shots,
    samplePresets: {
      medium,
      short: { uk: preset("uk", "short"), ru: preset("ru", "short") },
      max: { uk: preset("uk", "max"), ru: preset("ru", "max") },
    },
  });
  const bgm = await asset("video-pipeline/audio/bgm_suno.mp3", "music", "bgm");
  let id = (await getVideoTemplateBySlug(slug))?.id;
  let variationId = (
    await db.find({
      collection: "service-variations",
      where: { variationSlug: { equals: slug } },
      limit: 1,
    })
  ).docs[0]?.id;
  for (const locale of locales) {
    const copy = labels[locale];
    const base = await getVideoTemplateBySlug("st-nicholas-room", locale);
    if (!base?.formFields?.length) throw Error("Run seed:video first");
    const fields = JSON.parse(
      JSON.stringify(base.formFields, (key, value) =>
        key === "id" ? undefined : value,
      ),
    );
    const field = (key: string) =>
      fields.find((f: { fieldKey: string }) => f.fieldKey === key);
    const text = (
      fieldKey: "sender" | "mischief",
      required: boolean,
      maxLength: number,
      placeholder: string,
    ) => ({
      fieldKey,
      blockType: "textField",
      label: copy[fieldKey],
      placeholder,
      required,
      minLength: 2,
      maxLength,
      width: "full",
      enableVocative: false,
    });
    const formFields = [
      field("gender"),
      field("childName"),
      text("sender", true, 20, medium[locale].sender),
      {
        ...field("achievement"),
        minLength: 5,
        maxLength: 210,
        optimalMin: 30,
        optimalMax: 160,
        spokenPreviewTemplate: scripts[locale].lines["11"],
      },
      text("mischief", false, 55, ""),
      {
        ...field("photo"),
        label: copy.photo,
        mockupShotKey: "10",
        mockupOverlayId: "book_photo",
      },
    ];
    const existing = await getVideoTemplateBySlug(slug, locale);
    const current = existing?.formFields as typeof formFields | undefined;
    for (const f of formFields) {
      const prev = current?.find((v) => v.fieldKey === f.fieldKey);
      if (prev) f.id = prev.id;
      for (const preset of f.presets || [])
        preset.id = prev?.presets?.find(
          (p: { presetId: string }) => p.presetId === preset.presetId,
        )?.id;
    }
    const data = {
      title: copy.title,
      slug,
      enabled: true,
      elevenLabsVoiceId: santa,
      elevenLabsModelId: "eleven_v4",
      bgmAsset: bgm.id,
      bgmVolume: 0.29,
      ambientMode: "none",
      outputWidth: 1280,
      outputHeight: 720,
      fps: 24,
      cardTitle: copy.title,
      cardBadge: "~ 1:45",
      cardPreviewFallbackUrl: poster,
      cardDescription: scripts[locale].lines["08"],
      parentAdviceTitle: base.parentAdviceTitle,
      parentAdviceText: copy.advice,
      formFields,
      timelineConfig,
    };
    const tpl = {
      collection: "video-templates" as const,
      locale,
      data: data as never,
    };
    id = (id ? await db.update({ ...tpl, id }) : await db.create(tpl)).id;
    const variation = {
      collection: "service-variations" as const,
      locale,
      data: {
        title: copy.title,
        variationSlug: slug,
        service: parent.id,
        videoTemplate: id,
        pipelineTemplateId: slug,
        shortBadge: "~ 1:45",
        description: scripts[locale].lines["08"],
        enabled: true,
        isDefault: false,
        sortOrder: 20,
        fallbackPosterUrl: poster,
        demoVideoUrl: "/samples/demo_santa_{lang}.mp4",
      } as never,
    };
    variationId = (
      variationId
        ? await db.update({ ...variation, id: variationId })
        : await db.create(variation)
    ).id;
  }
  console.log("Santa template", id, "variation", variationId);
}

async function main() {
  if (process.argv.includes("--record")) await record();
  if (!process.argv.includes("--demo")) return seed();
  for (const lang of locales) {
    const template = await getVideoTemplateBySlug(slug, lang);
    if (!template) throw Error("Missing Santa template");
    const { manifest } = await buildAssembleManifestFromTemplate({
      template,
      lang,
      tag: "santa_" + lang,
      fields: scripts[lang].sample,
      uploadPaths: { photo: path.resolve(root, "demo.jpg") },
      dynamicAudioByLineId: {},
    });
    const master = path.resolve(
      "video-pipeline/build/santa/master_" + lang + ".mp4",
    );
    console.log(
      await runAssembleVideoScript({
        manifest,
        manifestPath: path.resolve(
          "video-pipeline/build/santa/" + lang + "-manifest.json",
        ),
        outPath: master,
      }),
    );
    execFileSync("ffmpeg", [
      "-v",
      "error",
      "-y",
      "-i",
      master,
      "-c:v",
      "libx264",
      "-preset",
      "fast",
      "-crf",
      "21",
      "-c:a",
      "copy",
      "-movflags",
      "+faststart",
      path.resolve("public/samples/demo_santa_" + lang + ".mp4"),
    ]);
  }
}
main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e.message, e.data?.errors);
    process.exit(1);
  });

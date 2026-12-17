import { parseTimelineConfig } from "@/lib/video/template-schema";
import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs";
import { getCmsServiceVariations } from "@/lib/cms-content";
import { getPublicVideoTemplateConfig } from "@/lib/video/public-template";
import { santaCopy } from "@/lib/video/santa-copy";
import { normalizeLetterSender, validateDynamicVideoSubmission } from "@/lib/video/form-config";
import {
  buildTemplateVars,
  interpolateVideoText,
} from "@/lib/video/template-vars";
import {
  buildAssembleManifestFromTemplate,
  getVideoTemplateBySlug,
  runAssembleVideoScript,
} from "@/lib/video/manifest-builder";
import { synthesizeElevenLabsBuffer } from "@/lib/video/elevenlabs";
import { elf, root, santa, scripts } from "./santa-audio";

async function main() {
  for (const lang of ["ru", "uk"] as const) {
    const list = await getCmsServiceVariations(lang, "svyatyj-mykolaj");
    console.log(
      lang,
      list.map((v) => [v.variationSlug, v.demoVideoUrl, v.videoTemplateId]),
    );
    const variation = list.find((v) => v.variationSlug === "santa-letter");
    assert(
      variation?.videoTemplateId &&
        variation.demoVideoUrl.endsWith("_" + lang + ".mp4"),
    );
    assert(list.some((v) => v.variationSlug === "st-nicholas-room"));
    for (const item of list.filter((v) =>
      ["st-nicholas-room", "santa-letter"].includes(v.variationSlug),
    )) {
      assert(fs.existsSync("public" + item.demoVideoUrl));
    }
    const cfg = await getPublicVideoTemplateConfig(
      variation.videoTemplateId,
      lang,
    );
    assert(cfg);
    assert.equal(cfg.overlayMockups.photo?.width, 382);
    const saved = await getVideoTemplateBySlug("santa-letter", lang);
    assert.equal(saved?.elevenLabsVoiceId, santa);
    const { shots } = parseTimelineConfig(saved?.timelineConfig);
    const portrait = shots.find((s) => s.key === "10")?.overlays?.[0];
    assert.equal(portrait?.fadeInStart, 0);
    assert.equal(portrait?.fadeInDuration, 0);
    const speech = (key: string) =>
      shots.find((s) => s.key === key)?.voiceLines[lang];
    assert.equal(speech("03")?.[0]?.voiceId, elf);
    assert.equal(speech("04")?.length, 0);
    for (const [key, duration] of [
      ["04", 4],
      ["05", 2],
    ] as const) {
      const shot = shots.find((s) => s.key === key);
      assert.equal(shot?.sourceDurationSec, duration);
      assert.equal(shot?.fixedDuration, duration);
      assert.equal(shot?.trimStart, 0);
    }
    const { formFields } = cfg;
    const validate = (fields: Record<string, string>) =>
      validateDynamicVideoSubmission({
        lang,
        formFields,
        fields,
        uploads: { photo: "test" },
        parentalConsent: true,
      }).ok;
    const { sample, lines } = scripts[lang];
    assert.equal(santaCopy[lang].elf, lines["03"]);
    assert.equal(santaCopy[lang].greeting, lines["06"]);
    assert.equal(santaCopy[lang].gift, lines["12"]);
    assert.equal(normalizeLetterSender("от Андрюши"), "Андрюши");
    assert(validate(sample));
    const withoutMischief: Record<string, string> = { ...sample };
    delete withoutMischief.mischief;
    assert(validate(withoutMischief));
    assert.equal(
      interpolateVideoText(lines["11"], buildTemplateVars({ lang, fields: withoutMischief })),
      interpolateVideoText(lines["11"], buildTemplateVars({ lang, fields: { ...sample, mischief: "" } })),
    );
    assert(!validate({ ...sample, sender: "" }));
    assert(!validate({ ...sample, achievement: "x".repeat(211) }));
    for (const gender of ["boy", "girl"]) {
      const vars = buildTemplateVars({ lang, fields: { ...sample, gender } });
      for (const line of Object.values(lines))
        assert(!/[{}|]/.test(interpolateVideoText(line, vars)));
    }
  }
  if (!process.argv.includes("--render")) return;
  const lang = "ru";
  const template = await getVideoTemplateBySlug("santa-letter", lang);
  assert(template);
  const dir = path.resolve("video-pipeline/build/santa");
  fs.mkdirSync(dir, { recursive: true });
  for (const size of ["short", "long"]) {
    const fields = {
      ...scripts.ru.sample,
      achievement:
        size === "short"
          ? "научился плавать"
          : scripts.ru.sample.achievement +
            ". А ещё сам сделал открытки для бабушки и дедушки",
      mischief:
        size === "short"
          ? ""
          : "Иногда, правда, забывал убирать за собой игрушки",
    };
    assert(fields.achievement.length <= 210 && fields.mischief.length <= 55);
    const audio = path.join(dir, santa + "_" + size + ".mp3");
    const text = interpolateVideoText(
      scripts.ru.lines["11"],
      buildTemplateVars({ lang, fields }),
    );
    if (!fs.existsSync(audio)) {
      if (!process.argv.includes("--record"))
        throw Error("Pass --record to synthesize missing test audio");
      fs.writeFileSync(
        audio,
        (
          await synthesizeElevenLabsBuffer({
            text,
            languageCode: lang,
            voiceId: santa,
            allowVoiceFallback: false,
            modelId: "eleven_v4",
          })
        ).buffer,
      );
    }
    const { manifest } = await buildAssembleManifestFromTemplate({
      template,
      lang,
      tag: "santa_" + size,
      fields,
      uploadPaths: { photo: path.resolve(root, "demo.jpg") },
      dynamicAudioByLineId: { line_11: audio },
    });
    manifest.shots = manifest.shots.filter((s) =>
      ["10", "11", "11b", "11c", "12"].includes(s.key),
    );
    const result = await runAssembleVideoScript({
      manifest,
      manifestPath: path.join(dir, size + ".json"),
      outPath: path.join(dir, size + ".mp4"),
    });
    console.log(size, result.shotStarts, result.durationSec);
    const { shotStarts } = result;
    assert(shotStarts["12"] > shotStarts["11"]);
    assert.equal("11c" in shotStarts, size === "long");
    assert.equal("11_portrait" in shotStarts, size === "long");
  }
}
main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e.message);
    process.exit(1);
  });

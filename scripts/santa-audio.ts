import fs from "node:fs";
import { synthesizeElevenLabsBuffer } from "@/lib/video/elevenlabs";
import {
  buildTemplateVars,
  interpolateVideoText,
} from "@/lib/video/template-vars";
import { getCmsAiConfig } from "@/lib/cms-ai-config";
import ru from "../video-pipeline/santa/ru.json";
import uk from "../video-pipeline/santa/uk.json";

export const root = "video-pipeline/santa";
export const scripts = { ru, uk };
export const santa = "MDLAMJ0jxkpYkjXbmG4t";
export const elf = "IKne3meq5aSn9XLyUdCD";
export async function record() {
  const cmsConfig = await getCmsAiConfig();
  for (const lang of ["ru", "uk"] as const) {
    const { lines, sample } = scripts[lang];
    const vars = buildTemplateVars({ lang, fields: sample });
    for (const [key, line] of Object.entries(lines)) {
      const file = root + "/audio/" + lang + "_" + key + ".mp3";
      if (fs.existsSync(file)) continue;
      const text = interpolateVideoText(line, vars);
      if (/[{}]/.test(text)) throw Error("Unresolved fields in " + key);
      const voiceId = key === "03" ? elf : santa;
      const result = await synthesizeElevenLabsBuffer({
        text,
        voiceId,
        allowVoiceFallback: false,
        languageCode: lang,
        modelId: "eleven_v4",
        cmsConfig,
      });
      if (result.voiceIdUsed !== voiceId) throw Error("Unexpected voice");
      fs.writeFileSync(file, result.buffer);
      console.log(file, result.buffer.length);
    }
  }
}

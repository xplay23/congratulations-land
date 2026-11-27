import { getPayload } from "@engine/lib/payload";
import { normalizeFalEndpoint, VEO_FAST, VEO_LITE } from "./fal-model";
import { DEFAULT_PHOTO_MOTION } from "./defaults";
import { decryptFalKey } from "./secrets";

const models = {
  "veo-lite": { endpoint: "fal-ai/veo3.1/lite/image-to-video", rate: { "720p": 0.03, "1080p": 0.05 } },
  "veo-fast": { endpoint: "fal-ai/veo3.1/fast/image-to-video", rate: { "720p": 0.08, "1080p": 0.10 } },
} as const;

export async function getPhotoAnimationSettings() {
  const payload = await getPayload();
  const settings = await payload.findGlobal({ slug: "photo-animation-settings", overrideAccess: true });
  const encrypted = typeof settings.encryptedFalKey === "string" ? settings.encryptedFalKey : "";
  const endpoint = normalizeFalEndpoint(settings.model);
  const model = endpoint === VEO_FAST ? models["veo-fast"] : endpoint === VEO_LITE ? models["veo-lite"] : undefined;
  const resolution: "720p" | "1080p" = settings.resolution === "720p" ? "720p" : "1080p";
  return {
    estimatedRate: model?.rate[resolution],
    defaultPrompt: (typeof settings.defaultPrompt === "string" && settings.defaultPrompt.trim()) || DEFAULT_PHOTO_MOTION,
    key: encrypted ? decryptFalKey(encrypted) : process.env.FAL_KEY?.trim() || "",
    keySource: encrypted ? "payload" : process.env.FAL_KEY?.trim() ? "environment" : null,
    preset: {
      endpoint,
      resolution,
      duration: [4, 6, 8].includes(Number(settings.durationSeconds)) ? Number(settings.durationSeconds) : 4,
      attempts: 1 + Math.floor(settings.regenerations ?? 1),
      decisionHours: settings.decisionHours ?? 48,
      reminderHours: settings.reminderHours ?? 24,
    },
    refusalLimit: settings.refusalLimit ?? 2,
    expiryLimit: settings.expiryLimit ?? 2,
    limitDays: settings.limitDays ?? 30,
  };
}
export type PhotoPreset = Awaited<ReturnType<typeof getPhotoAnimationSettings>>["preset"];

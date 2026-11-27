import { ValidationError, type GlobalConfig } from "payload";
import { falEndpoint, getFalPhotoProfile, normalizeFalEndpoint } from "@/lib/photo-animation/fal-model";
import { DEFAULT_PHOTO_MOTION } from "@/lib/photo-animation/defaults";
import { encryptFalKey } from "@/lib/photo-animation/secrets";

export const PhotoAnimationSettings: GlobalConfig = {
  slug: "photo-animation-settings",
  label: { ru: "Оживление фото", en: "Photo animation" },
  admin: { group: { ru: "Настройки", en: "Settings" } },
  access: { read: ({ req }) => Boolean(req.user), update: ({ req }) => Boolean(req.user) },
  hooks: {
    beforeChange: [async ({ data, originalDoc }) => {
      const endpoint = normalizeFalEndpoint(data.model ?? originalDoc?.model);
      try {
        await getFalPhotoProfile(endpoint, Number(data.durationSeconds ?? originalDoc?.durationSeconds ?? 4),
          (data.resolution ?? originalDoc?.resolution) === "720p" ? "720p" : "1080p");
      } catch (error) {
        throw new ValidationError({ errors: [{ path: "model", message: error instanceof Error ? error.message : "Не удалось проверить модель." }] });
      }
      const replacement = typeof data?.replaceFalKey === "string" ? data.replaceFalKey.trim() : "";
      if (replacement) data.encryptedFalKey = encryptFalKey(replacement);
      else data.encryptedFalKey = originalDoc?.encryptedFalKey;
      delete data.replaceFalKey;
      return data;
    }],
  },
  fields: [
    { name: "replaceFalKey", type: "text", virtual: true, label: "Replace fal API key",
      admin: { components: { Field: "engine/components/admin/SecretKeyField#FalApiKeyField" } } },
    { name: "encryptedFalKey", type: "text", admin: { hidden: true }, access: { read: () => false } },
    {
      name: "model", type: "text", required: true, defaultValue: "veo-lite",
      validate: (value: unknown) => value === "veo-lite" || value === "veo-fast" || falEndpoint.safeParse(value).success || "Некорректный идентификатор модели.",
      admin: { components: { Field: "engine/components/admin/PhotoAnimationSettings#FalModelField" } },
    },
    { name: "resolution", type: "select", required: true, defaultValue: "1080p", options: ["720p", "1080p"] },
    { name: "durationSeconds", type: "select", required: true, defaultValue: "4", options: ["4", "6", "8"] },
    {
      name: "defaultPrompt",
      type: "textarea",
      label: { ru: "Промпт по умолчанию", en: "Default motion prompt" },
      defaultValue: DEFAULT_PHOTO_MOTION,
      maxLength: 2000,
      admin: {
        description: {
          ru: "Введите инструкцию на английском. Она используется, когда клиент оставляет описание движения пустым.",
          en: "Enter an English instruction. It is used when the customer leaves the motion description blank.",
        },
      },
    },
    { name: "regenerations", type: "number", min: 0, max: 3, defaultValue: 1 },
    { name: "decisionHours", type: "number", min: 2, max: 168, defaultValue: 48 },
    { name: "reminderHours", type: "number", min: 1, max: 167, defaultValue: 24,
      validate: (value: unknown, { data }: { data: unknown }) => Number(value) < Number((data as { decisionHours?: number }).decisionHours ?? 48) || "Reminder must precede the deadline." },
    { name: "refusalLimit", type: "number", min: 1, max: 30, defaultValue: 2 },
    { name: "expiryLimit", type: "number", min: 1, max: 30, defaultValue: 2 },
    { name: "limitDays", type: "number", min: 1, max: 365, defaultValue: 30 },
  ],
};

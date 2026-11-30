import type { GlobalConfig } from "payload";

export const AnalyticsSettings: GlobalConfig = {
  slug: "analytics-settings",
  label: { ru: "Аналитика", uk: "Аналітика", en: "Analytics" },
  admin: {
    group: { ru: "Настройки", uk: "Налаштування", en: "Settings" },
    description: {
      ru: "Аналитика загружается после согласия посетителя. Пустые идентификаторы берутся из окружения, если подключение включено.",
      uk: "Аналітика завантажується після згоди відвідувача. Порожні ідентифікатори беруться із середовища, якщо підключення ввімкнено.",
      en: "Analytics loads after consent. Enabled integrations with empty IDs use the environment settings.",
    },
  },
  fields: [
    {
      type: "group",
      label: "Google Analytics 4",
      fields: [
        { name: "gaEnabled", type: "checkbox", defaultValue: true, label: { ru: "Подключать GA4", uk: "Підключати GA4", en: "Enable GA4" } },
        {
          name: "measurementId", type: "text", label: "Measurement ID",
          validate: (value: string | null | undefined) => !value?.trim() || /^G-[A-Z0-9]+$/.test(value.trim()) || "Expected format: G-XXXXXXXXXX",
          admin: { placeholder: "G-XXXXXXXXXX" },
        },
      ],
    },
    {
      type: "group",
      label: "Google Tag Manager",
      fields: [
        { name: "gtmEnabled", type: "checkbox", defaultValue: true, label: { ru: "Подключать GTM", uk: "Підключати GTM", en: "Enable GTM" } },
        {
          name: "containerId", type: "text", label: "Container ID",
          validate: (value: string | null | undefined) => !value?.trim() || /^GTM-[A-Z0-9]+$/.test(value.trim()) || "Expected format: GTM-XXXXXXX",
          admin: { placeholder: "GTM-XXXXXXX" },
        },
      ],
    },
  ],
};

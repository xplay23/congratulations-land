import type { GlobalConfig } from "payload";

export const AssistantSettings: GlobalConfig = {
  slug: "assistant-settings",
  label: { ru: "ИИ-помощник", en: "AI Assistant" },
  admin: {
    group: { ru: "Настройки", en: "Settings" },
    description: { ru: "Инструкция редактируется в разделе «Промпты» (assistant-system). Услуги и цены загружаются из каталога.", en: "Edit assistant-system under AI Prompts. Services and prices come from the catalog." },
  },
  access: { read: ({ req }) => Boolean(req.user) },
  fields: [
    { name: "enabled", type: "checkbox", defaultValue: true, label: { ru: "Включить виджет", en: "Enable widget" } },
    { name: "greeting", type: "text", localized: true, maxLength: 240, label: { ru: "Приветствие", en: "Greeting" } },
    {
      name: "supportUrl", type: "text", defaultValue: "/kontakty",
      label: { ru: "Ссылка на поддержку", en: "Support link" },
      validate: (value: string | null | undefined) => !value || /^\/(?!\/)[a-z0-9/-]*$/i.test(value) || /^https:\/\/[^\s\\]+$/i.test(value)
        || "Use an internal path or an HTTPS URL.",
    },
    {
      name: "faq", type: "array", maxRows: 25,
      label: { ru: "Частые вопросы", en: "Frequently asked questions" },
      fields: [
        { name: "question", type: "text", localized: true, required: true, maxLength: 200, label: { ru: "Вопрос", en: "Question" } },
        { name: "answer", type: "textarea", localized: true, required: true, maxLength: 1200, label: { ru: "Ответ", en: "Answer" } },
      ],
    },
  ],
};

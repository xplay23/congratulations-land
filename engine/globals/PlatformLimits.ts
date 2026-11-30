import type { GlobalConfig } from "payload";
import { invalidateLimitsCache } from "@/lib/cms-cache";

export const PlatformLimits: GlobalConfig = {
  slug: "platform-limits",
  label: { ru: "Лимиты", uk: "Ліміти", en: "Limits" },
  admin: {
    group: { ru: "Настройки", uk: "Налаштування", en: "Settings" },
  },
  hooks: {
    afterChange: [
      () => {
        invalidateLimitsCache();
      },
    ],
  },
  fields: [
    {
      type: "ui",
      name: "limitsDivider",
      admin: {
        components: {
          Field:
            "engine/components/admin/SectionDivider#PlatformLimitsDivider",
        },
      },
    },
    {
      name: "maxPreviewOrdersPerSession",
      type: "number",
      label: {
        ru: "Максимум превью на сессию",
        uk: "Максимум прев'ю на сесію",
        en: "Max Previews Per Session",
      },
      defaultValue: 3,
      min: 1,
      max: 100,
      required: true,
      admin: {
        description: {
          ru: "Защита от злоупотребления бесплатной генерацией превью в одной пользовательской сессии.",
          uk: "Захист від зловживання безкоштовною генерацією прев'ю в одній користувацькій сесії.",
          en: "Anti-abuse limit for free preview generations per browser session.",
        },
      },
    },
    {
      name: "maxAiEditsPerBook",
      type: "number",
      label: {
        ru: "ИИ-правок на одну сказку",
        uk: "ШІ-правок на одну казку",
        en: "AI Edits Per Storybook",
      },
      defaultValue: 3,
      min: 0,
      max: 20,
      required: true,
      admin: {
        description: {
          ru: "Количество бесплатных AI-перегенераций текста или иллюстрации страницы в одном заказе сказки.",
          uk: "Кількість безкоштовних AI-перегенерацій тексту або ілюстрації сторінки в одному замовленні казки.",
          en: "Number of free AI text/page edits included per storybook order.",
        },
      },
    },
    {
      name: "maxAiEditsPerVideo",
      type: "number",
      label: {
        ru: "ИИ-правок на одно видео",
        uk: "ШІ-правок на одне відео",
        en: "AI Edits Per Video",
      },
      defaultValue: 1,
      min: 0,
      max: 20,
      required: true,
      admin: {
        description: {
          ru: "Лимит повторных генераций для одного заказа видеопоздравления.",
          uk: "Ліміт повторних генерацій для одного замовлення відеопривітання.",
          en: "Maximum re-generations included per video greeting order.",
        },
      },
    },
    {
      name: "orderRetentionDays",
      type: "number",
      label: {
        ru: "Хранение готовых файлов (дней)",
        uk: "Зберігання готових файлів (днів)",
        en: "Order File Retention (Days)",
      },
      defaultValue: 30,
      min: 1,
      max: 365,
      required: true,
      admin: {
        description: {
          ru: "Срок хранения готовых PDF и видеофайлов заказа до автоматической очистки по TTL.",
          uk: "Термін зберігання готових PDF і відеофайлів замовлення до автоматичного очищення за TTL.",
          en: "Days before generated PDFs and videos are eligible for TTL cleanup.",
        },
      },
    },
    {
      name: "photoTtlHours",
      type: "number",
      label: { ru: "Хранение временных фото (часы)", uk: "Зберігання тимчасових фото (години)", en: "Temporary Photo Retention (Hours)" },
      min: 1,
      max: 168,
      admin: {
        placeholder: "24",
        step: 1,
        description: {
          ru: "Срок для резервной очистки временных файлов. Пустое поле использует настройку окружения или 24 часа.",
          uk: "Термін для резервного очищення тимчасових файлів. Порожнє поле використовує налаштування середовища або 24 години.",
          en: "Fallback cleanup for temporary files. An empty field uses the environment setting or 24 hours.",
        },
      },
    },
  ],
};

import type { GlobalConfig } from "payload";
import { invalidateModelsCache } from "@/lib/ai-model-cache";
import { invalidateCmsAiConfigCache } from "@/lib/cms-ai-config";

const REASONING_EFFORT_OPTIONS = [
  {
    label: {
      ru: "По умолчанию модели (auto)",
      uk: "За замовчуванням моделі (auto)",
      en: "Model default (auto)",
    },
    value: "auto",
  },
  {
    label: {
      ru: "Без размышлений (none)",
      uk: "Без міркувань (none)",
      en: "None",
    },
    value: "none",
  },
  {
    label: {
      ru: "Минимальный (minimal)",
      uk: "Мінімальний (minimal)",
      en: "Minimal",
    },
    value: "minimal",
  },
  {
    label: {
      ru: "Низкий — быстро (low)",
      uk: "Низький — швидко (low)",
      en: "Low (fast)",
    },
    value: "low",
  },
  {
    label: {
      ru: "Средний — баланс (medium)",
      uk: "Середній — баланс (medium)",
      en: "Medium (balanced)",
    },
    value: "medium",
  },
  {
    label: {
      ru: "Высокий — глубокий анализ (high)",
      uk: "Високий — глибокий аналіз (high)",
      en: "High (deep reasoning)",
    },
    value: "high",
  },
];

export const StorybookAISettings: GlobalConfig = {
  slug: "storybook-ai-settings",
  label: { ru: "ИИ-сказки", uk: "ШІ-казки", en: "AI Storybooks" },
  admin: {
    group: { ru: "Настройки", uk: "Налаштування", en: "Settings" },
  },
  hooks: {
    afterChange: [
      () => {
        invalidateModelsCache();
        invalidateCmsAiConfigCache();
      },
    ],
  },
  fields: [
    // ── Section 1: Story Writer & Proofreader ─────────────────────────────────
    {
      type: "ui",
      name: "storybookWriterDivider",
      admin: {
        components: {
          Field: "engine/components/admin/SectionDivider#StorybookWriterDivider",
        },
      },
    },
    {
      name: "writerProvider",
      type: "select",
      label: { ru: "Провайдер текста", uk: "Провайдер тексту", en: "Writer Provider" },
      defaultValue: "openai",
      options: [
        { label: "OpenAI", value: "openai" },
        { label: "Anthropic", value: "anthropic" },
        { label: "Google", value: "google" },
      ],
    },
    {
      name: "writerApiKey",
      type: "text",
      label: { ru: "API-ключ (Текст сказки)", uk: "API-ключ (Текст казки)", en: "Writer API Key" },
      admin: {
        components: {
          Field:
            "engine/components/admin/SecretKeyField#StorybookWriterApiKeyField",
        },
      },
      access: {
        read: ({ req: { user } }) => Boolean(user),
      },
    },
    {
      name: "writerModel",
      type: "text",
      label: {
        ru: "Модель писателя и корректора",
        uk: "Модель письменника та коректора",
        en: "Writer / Proofreader Model",
      },
      defaultValue: "gpt-6.2-astra",
      admin: {
        components: {
          Field: "engine/components/admin/HiddenModelField/StorybookWriterModel",
        },
      },
    },
    {
      name: "writerReasoningEffort",
      type: "select",
      label: {
        ru: "Уровень размышления (Текст)",
        uk: "Рівень міркувань (Текст)",
        en: "Writer Reasoning Effort",
      },
      defaultValue: "low",
      options: REASONING_EFFORT_OPTIONS,
    },

    // ── Section 2: Visual Director & Vision QA ────────────────────────────────
    {
      type: "ui",
      name: "storybookDirectorDivider",
      admin: {
        components: {
          Field:
            "engine/components/admin/SectionDivider#StorybookDirectorDivider",
        },
      },
    },
    {
      name: "directorProvider",
      type: "select",
      label: {
        ru: "Провайдер режиссуры и Vision",
        uk: "Провайдер режисури та Vision",
        en: "Director & Vision Provider",
      },
      defaultValue: "openai",
      options: [
        { label: "OpenAI", value: "openai" },
        { label: "Anthropic", value: "anthropic" },
        { label: "Google", value: "google" },
      ],
    },
    {
      name: "directorApiKey",
      type: "text",
      label: {
        ru: "API-ключ (Режиссёр и Vision QA)",
        uk: "API-ключ (Режисер та Vision QA)",
        en: "Director API Key",
      },
      admin: {
        components: {
          Field:
            "engine/components/admin/SecretKeyField#StorybookDirectorApiKeyField",
        },
      },
      access: {
        read: ({ req: { user } }) => Boolean(user),
      },
    },
    {
      name: "directorModel",
      type: "text",
      label: {
        ru: "Модель режиссуры и Vision QA",
        uk: "Модель режисури та Vision QA",
        en: "Director & Vision QA Model",
      },
      defaultValue: "gpt-6.2-sol",
      admin: {
        components: {
          Field:
            "engine/components/admin/HiddenModelField/StorybookDirectorModel",
        },
      },
    },
    {
      name: "directorReasoningEffort",
      type: "select",
      label: {
        ru: "Уровень размышления (Режиссёр / Vision)",
        uk: "Рівень міркувань (Режисер / Vision)",
        en: "Director Reasoning Effort",
      },
      defaultValue: "low",
      options: REASONING_EFFORT_OPTIONS,
    },
    {
      name: "visionQaEnabled",
      type: "checkbox",
      label: {
        ru: "Включить Vision QA-проверку иллюстраций",
        uk: "Увімкнути Vision QA-перевірку ілюстрацій",
        en: "Vision QA Gate Enabled",
      },
      defaultValue: true,
      admin: {
        description: {
          ru: "Автоматическая проверка готовых страниц через Vision (сравнение с якорем персонажа + защита от motif bleed) с безопасным Best-of-2 ретраем.",
          uk: "Автоматична перевірка готових сторінок через Vision (порівняння з якорем персонажа + захист від motif bleed) із безпечним Best-of-2 ретраєм.",
          en: "Automatically inspect generated illustrations against canonical character anchor(s) and retry once with Best-of-2 selection.",
        },
      },
    },
    {
      name: "sequenceQaEnabled",
      type: "checkbox",
      label: {
        ru: "Включить сквозную проверку всей книги (Sequence QA / TCC)",
        uk: "Увімкнути наскрізну перевірку всієї книги (Sequence QA / TCC)",
        en: "Whole-Book Sequence QA (TCC)",
      },
      defaultValue: true,
      admin: {
        description: {
          ru: "После генерации всех страниц 1 мультимодальный вызов проверяет единство героя, пропсов и стиля по всей книге и точечно чинит до 1 выбивающейся страницы.",
          uk: "Після генерації всіх сторінок 1 мультимодальний виклик перевіряє єдність героя, пропсів і стилю по всій книзі та точково виправляє до 1 проблемної сторінки.",
          en: "Runs one whole-book multimodal consistency check after Stage 2 and repairs at most 1 outlier page.",
        },
      },
    },
    {
      name: "styleRefEnabled",
      type: "checkbox",
      label: {
        ru: "Использовать обложку как эталон стиля для страниц (Style Reference)",
        uk: "Використовувати обкладинку як еталон стилю для сторінок (Style Reference)",
        en: "Cover Style-Only Reference",
      },
      defaultValue: true,
      admin: {
        description: {
          ru: "Передаёт готовую обложку как STYLE-ONLY референс (палитра/мазок/свет без копирования позы) для выравнивания стиля между страницами.",
          uk: "Передає готову обкладинку як STYLE-ONLY референс (палітра/мазок/світло без копіювання пози) для вирівнювання стилю між сторінками.",
          en: "Passes the generated cover as a style-only reference (palette/brush/lighting only) to keep pages cohesive.",
        },
      },
    },

    // ── Section 3: Storybook Illustrations ────────────────────────────────────
    {
      type: "ui",
      name: "storybookImagesDivider",
      admin: {
        components: {
          Field: "engine/components/admin/SectionDivider#StorybookImagesDivider",
        },
      },
    },
    {
      name: "imageProvider",
      type: "select",
      label: {
        ru: "Провайдер иллюстраций",
        uk: "Провайдер ілюстрацій",
        en: "Image Provider",
      },
      defaultValue: "openai",
      options: [
        { label: "OpenAI", value: "openai" },
        { label: "Google", value: "google" },
      ],
    },
    {
      name: "imageApiKey",
      type: "text",
      label: {
        ru: "API-ключ (Иллюстрации сказок)",
        uk: "API-ключ (Ілюстрації казок)",
        en: "Image API Key",
      },
      admin: {
        components: {
          Field:
            "engine/components/admin/SecretKeyField#StorybookImageApiKeyField",
        },
      },
      access: {
        read: ({ req: { user } }) => Boolean(user),
      },
    },
    {
      name: "imageModel",
      type: "text",
      label: {
        ru: "Модель иллюстраций",
        uk: "Модель ілюстрацій",
        en: "Image Model",
      },
      defaultValue: "gpt-image-2.5-sunburst-2026-09-08",
      admin: {
        components: {
          Field: "engine/components/admin/HiddenModelField/StorybookImageModel",
        },
      },
    },
    {
      name: "imageQuality",
      type: "select",
      label: {
        ru: "Качество иллюстраций",
        uk: "Якість ілюстрацій",
        en: "Image Quality",
      },
      defaultValue: "medium",
      options: [
        { label: "Low", value: "low" },
        { label: "Medium", value: "medium" },
        { label: "High", value: "high" },
        { label: "Auto", value: "auto" },
      ],
    },
  ],
};

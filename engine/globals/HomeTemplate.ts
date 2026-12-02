import type { GlobalConfig } from "payload";
import { homeBuilderBlocks } from "@engine/blocks";
import { invalidateCmsContentCache } from "@/lib/cms-cache";

export const HomeTemplate: GlobalConfig = {
  slug: "home-template",
  label: {
    ru: "Главная страница",
    uk: "Головна сторінка",
    en: "Home Page",
  },
  admin: {
    group: { ru: "Шаблоны", uk: "Шаблони", en: "Templates" },
    description: {
      ru: "Обязательный неудаляемый шаблон главной страницы, собранный из блоков конструктора.",
      uk: "Обов'язковий шаблон головної сторінки, зібраний із блоків конструктора.",
      en: "Mandatory non-deletable home page template built from visual blocks.",
    },
  },
  hooks: {
    afterChange: [
      () => {
        invalidateCmsContentCache(["/", "/ru"]);
      },
    ],
  },
  fields: [
    {
      name: "translateBar",
      type: "ui",
      admin: {
        components: {
          Field: "engine/components/admin/TranslateLocaleButton",
        },
      },
    },
    {
      name: "sections",
      type: "blocks",
      localized: true,
      blocks: homeBuilderBlocks,
      label: {
        ru: "Блоки главной страницы",
        uk: "Блоки головної сторінки",
        en: "Home Page Blocks",
      },
      admin: {
        initCollapsed: true,
        description: {
          ru: "Редактируйте тексты главной: Hero, первый блок «Преимущества» (полоса доверия под Hero), Шаги, Приватность, Отзывы, FAQ, Блог и CTA подставляются в дизайн главной; блок «Баннер» выводится над Hero, а дополнительные блоки — перед финальным CTA. Примеры работ и стили сказок управляются в коллекциях Showcases и StorybookStyles.",
          uk: "Редагуйте тексти головної: Hero, перший блок «Переваги» (смуга довіри під Hero), Кроки, Приватність, Відгуки, FAQ, Блог і CTA підставляються у дизайн головної; блок «Банер» виводиться над Hero, а додаткові блоки — перед фінальним CTA. Приклади робіт і стилі казок керуються у колекціях Showcases та StorybookStyles.",
          en: "Edit home page copy: Hero, first Features block (trust strip under Hero), Steps, Privacy, Reviews, FAQ, Blog, and CTA map directly into the redesigned layout; Banner renders above Hero, and extra blocks render before the final CTA. Examples and storybook styles come from Showcases and StorybookStyles.",
        },
      },
    },
  ],
};

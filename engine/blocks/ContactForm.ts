import type { Block } from "payload";

export const ContactFormBlock: Block = {
  slug: "contact-form",
  labels: {
    singular: { ru: "Форма обратной связи", uk: "Форма зворотного зв’язку", en: "Contact form" },
    plural: { ru: "Формы обратной связи", uk: "Форми зворотного зв’язку", en: "Contact forms" },
  },
  fields: [
    { name: "heading", type: "text", localized: true, label: { ru: "Заголовок", uk: "Заголовок", en: "Heading" } },
    {
      name: "subtitle",
      type: "textarea",
      localized: true,
      label: { ru: "Текст под заголовком", uk: "Текст під заголовком", en: "Subtitle" },
    },
  ],
};

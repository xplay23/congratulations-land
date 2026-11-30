import type { GlobalConfig } from "payload";

export const DeliverySettings: GlobalConfig = {
  slug: "delivery-settings",
  label: { ru: "Доставка", uk: "Доставка", en: "Delivery" },
  admin: {
    group: { ru: "Настройки", uk: "Налаштування", en: "Settings" },
    description: {
      ru: "Пустые поля используют значения окружения. Имя и адрес отправителя по умолчанию — VideoVitannya и noreply@videovitannya.com.ua.",
      uk: "Порожні поля використовують значення середовища. Типове ім’я та адреса відправника — VideoVitannya і noreply@videovitannya.com.ua.",
      en: "Empty fields use environment values. The default sender is VideoVitannya <noreply@videovitannya.com.ua>.",
    },
  },
  fields: [
    {
      type: "group",
      label: "Email",
      fields: [
        { name: "senderName", type: "text", label: { ru: "Имя отправителя", uk: "Ім’я відправника", en: "Sender Name" }, maxLength: 100, admin: { placeholder: "VideoVitannya" } },
        { name: "senderEmail", type: "email", label: { ru: "Адрес отправителя", uk: "Адреса відправника", en: "Sender Email" }, admin: { placeholder: "noreply@videovitannya.com.ua" } },
      ],
    },
    {
      type: "group",
      label: "Telegram",
      fields: [{
        name: "botUsername", type: "text",
        label: { ru: "Имя бота", uk: "Ім’я бота", en: "Bot Username" },
        validate: (value: string | null | undefined) => !value?.trim() || /^@?[A-Za-z0-9_]{5,32}$/.test(value.trim()) || "Expected a Telegram username, for example @example_bot",
      }],
    },
    { name: "deliveryChecks", type: "ui", admin: { components: { Field: "engine/components/admin/DeliveryChecks" } } },
  ],
};

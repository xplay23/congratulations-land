import type { GlobalConfig } from "payload";
import { supportTelegramUrl, trustpilotReviewUrl } from "@/lib/order-feedback";

export const PaymentSettings: GlobalConfig = {
  slug: "payment-settings",
  label: { ru: "Оплата и заказы", uk: "Оплата й замовлення", en: "Payments and orders" },
  admin: { group: { ru: "Настройки", uk: "Налаштування", en: "Settings" } },
  access: {
    read: ({ req }) => req.user?.collection === "users",
    update: ({ req }) => req.user?.collection === "users",
  },
  fields: [
    {
      name: "monoConnection",
      type: "ui",
      admin: { components: { Field: "engine/components/admin/MonoConnectionField" } },
    },
    {
      name: "support",
      type: "group",
      label: { ru: "Поддержка на странице заказа", uk: "Підтримка на сторінці замовлення", en: "Order support" },
      fields: [
        { name: "enabled", type: "checkbox", defaultValue: true, label: { ru: "Показывать поддержку", uk: "Показувати підтримку", en: "Show support" } },
        { name: "heading", type: "text", localized: true, maxLength: 100, label: { ru: "Заголовок", uk: "Заголовок", en: "Heading" } },
        { name: "description", type: "textarea", localized: true, maxLength: 500, label: { ru: "Описание", uk: "Опис", en: "Description" } },
        { name: "email", type: "email", defaultValue: "help@videovitannya.com.ua", label: "Email" },
        {
          name: "telegramUrl", type: "text", maxLength: 200, label: { ru: "Ссылка на Telegram", uk: "Посилання на Telegram", en: "Telegram link" },
          validate: (value?: string | null) =>
            !value?.trim() || Boolean(supportTelegramUrl(value)) || "Используйте ссылку вида https://t.me/username.",
        },
      ],
    },
    {
      name: "reviews",
      type: "group",
      label: { ru: "Отзывы на странице заказа", uk: "Відгуки на сторінці замовлення", en: "Order reviews" },
      fields: [
        {
          name: "enabled", type: "checkbox", defaultValue: false, label: { ru: "Показывать отзывы", uk: "Показувати відгуки", en: "Show reviews" },
          validate: (value, { siblingData }) => {
            const url = siblingData && "trustpilotUrl" in siblingData ? siblingData.trustpilotUrl : undefined;
            return !value || (typeof url === "string" && Boolean(trustpilotReviewUrl(url)))
              || "Сначала укажите ссылку на профиль Trustpilot.";
          },
        },
        { name: "heading", type: "text", localized: true, maxLength: 100, label: { ru: "Заголовок", uk: "Заголовок", en: "Heading" } },
        { name: "description", type: "textarea", localized: true, maxLength: 500, label: { ru: "Описание", uk: "Опис", en: "Description" } },
        { name: "buttonLabel", type: "text", localized: true, maxLength: 100, label: { ru: "Текст кнопки", uk: "Текст кнопки", en: "Button label" } },
        {
          name: "trustpilotUrl", type: "text", maxLength: 200, label: { ru: "Ссылка на Trustpilot", uk: "Посилання на Trustpilot", en: "Trustpilot link" },
          validate: (value?: string | null) =>
            !value?.trim() || Boolean(trustpilotReviewUrl(value)) || "Укажите ссылку Trustpilot для videovitannya.com.ua.",
        },
      ],
    },
  ],
};

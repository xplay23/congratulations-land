import type { GlobalConfig } from "payload";

export const PaymentSettings: GlobalConfig = {
  slug: "payment-settings",
  label: { ru: "Оплата", uk: "Оплата", en: "Payments" },
  admin: { group: { ru: "Настройки", uk: "Налаштування", en: "Settings" } },
  access: {
    read: ({ req }) => req.user?.collection === "users",
    update: () => false,
  },
  fields: [{
    name: "monoConnection",
    type: "ui",
    admin: { components: { Field: "engine/components/admin/MonoConnectionField" } },
  }],
};

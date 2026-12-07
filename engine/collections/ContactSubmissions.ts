import type { CollectionConfig } from "payload";

export const ContactSubmissions: CollectionConfig = {
  slug: "contact-submissions",
  labels: {
    singular: { ru: "Обращение", uk: "Звернення", en: "Contact submission" },
    plural: { ru: "Обращения", uk: "Звернення", en: "Contact submissions" },
  },
  admin: {
    useAsTitle: "email",
    defaultColumns: ["email", "name", "handled", "source", "createdAt"],
  },
  access: {
    create: () => false,
    read: ({ req }) => req.user?.collection === "users",
    update: ({ req }) => req.user?.collection === "users",
    delete: ({ req }) => req.user?.collection === "users",
  },
  fields: [
    { name: "name", type: "text", required: true, maxLength: 100, label: { ru: "Имя", uk: "Ім’я", en: "Name" }, admin: { readOnly: true } },
    { name: "email", type: "email", required: true, admin: { readOnly: true } },
    { name: "message", type: "textarea", required: true, maxLength: 3000, label: { ru: "Сообщение", uk: "Повідомлення", en: "Message" }, admin: { readOnly: true } },
    { name: "source", type: "text", required: true, maxLength: 240, label: { ru: "Страница", uk: "Сторінка", en: "Page" }, admin: { readOnly: true } },
    { name: "handled", type: "checkbox", defaultValue: false, label: { ru: "Обработано", uk: "Опрацьовано", en: "Handled" } },
  ],
};

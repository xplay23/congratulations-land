import path from "node:path";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";
import { buildConfig } from "payload";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { seoPlugin } from "@payloadcms/plugin-seo";
import { ru } from "@payloadcms/translations/languages/ru";
import { uk } from "@payloadcms/translations/languages/uk";
import { en } from "@payloadcms/translations/languages/en";

import { Users } from "./engine/collections/Users";
import { Media } from "./engine/collections/Media";
import { PipelineAssets } from "./engine/collections/PipelineAssets";
import { VideoTemplates } from "./engine/collections/VideoTemplates";
import { StorybookStyles } from "./engine/collections/StorybookStyles";
import { Pages } from "./engine/collections/Pages";
import { ContactSubmissions } from "./engine/collections/ContactSubmissions";
import { Services } from "./engine/collections/Services";
import { ServiceVariations } from "./engine/collections/ServiceVariations";
import { Showcases } from "./engine/collections/Showcases";
import { Reviews } from "./engine/collections/Reviews";
import { PostCategories } from "./engine/collections/PostCategories";
import { Authors } from "./engine/collections/Authors";
import { Posts } from "./engine/collections/Posts";

import { HomeTemplate } from "./engine/globals/HomeTemplate";
import { StorybookConfig } from "./engine/globals/StorybookConfig";
import { SiteSettings } from "./engine/globals/SiteSettings";
import { HeaderNav } from "./engine/globals/HeaderNav";
import { FooterNav } from "./engine/globals/FooterNav";
import { AISettings } from "./engine/globals/AISettings";
import { StorybookAISettings } from "./engine/globals/StorybookAISettings";
import { PhotoAnimationSettings } from "./engine/globals/PhotoAnimationSettings";
import { ElevenLabsSettings } from "./engine/globals/ElevenLabsSettings";
import { PaymentSettings } from "./engine/globals/PaymentSettings";
import { AnalyticsSettings } from "./engine/globals/AnalyticsSettings";
import { DeliverySettings } from "./engine/globals/DeliverySettings";
import { AIPrompts } from "./engine/globals/AIPrompts";
import { AssistantSettings } from "./engine/globals/AssistantSettings";
import { PlatformLimits } from "./engine/globals/PlatformLimits";
import { AiEconomics } from "./engine/globals/AiEconomics";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

// Ensure .env.local is loaded when running Payload CLI (`npx payload ...`)
if (!process.env.DATABASE_URL || !process.env.PAYLOAD_SECRET) {
  const loadEnv =
    nextEnv.loadEnvConfig ??
    (nextEnv as unknown as { default?: { loadEnvConfig?: typeof nextEnv.loadEnvConfig } })
      .default?.loadEnvConfig;
  loadEnv?.(dirname);
}

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_URL ?? process.env.APP_BASE_URL ?? "",
  i18n: {
    supportedLanguages: { ru, uk, en },
    fallbackLanguage: "ru",
  },
  localization: {
    locales: [
      { label: "Українська (UA)", code: "uk" },
      { label: "Русский (RU)", code: "ru" },
    ],
    defaultLocale: "uk",
    fallback: true,
  },
  admin: {
    user: "users",
    importMap: {
      baseDir: path.resolve(dirname, "src", "app", "(payload)").replace(/\\/g, "/"),
    },
    components: {
      Nav: "engine/components/admin/Nav#AdminNav",
      actions: [
        "engine/views/AdminLangSwitcher/index",
        "engine/views/AdminHeaderLink/index",
      ],
      views: {
        dashboard: {
          Component: "engine/views/Dashboard/index",
        },
        Orders: {
          Component: "engine/views/Orders/index#OrdersPageView",
          path: "/orders",
        },
      },
      graphics: {
        Logo: "engine/views/AdminLogo/index",
        Icon: "engine/views/AdminIcon/index",
      },
    },
  },
  editor: lexicalEditor(),
  collections: [
    Pages,
    ContactSubmissions,
    Services,
    ServiceVariations,
    VideoTemplates,
    PipelineAssets,
    StorybookStyles,
    Showcases,
    Reviews,
    Posts,
    PostCategories,
    Authors,
    Media,
    Users,
  ],
  globals: [
    HomeTemplate,
    StorybookConfig,
    SiteSettings,
    HeaderNav,
    FooterNav,
    AISettings,
    StorybookAISettings,
    ElevenLabsSettings,
    PaymentSettings,
    AnalyticsSettings,
    DeliverySettings,
    PhotoAnimationSettings,
    AIPrompts,
    AssistantSettings,
    PlatformLimits,
    AiEconomics,
  ],
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL ?? "",
    },
    push: process.env.PAYLOAD_DB_PUSH !== "false",
  }),
  plugins: [
    seoPlugin({
      collections: ["pages", "services", "posts"],
      globals: ["home-template"],
      uploadsCollection: "media",
      tabbedUI: true,
      fields: ({ defaultFields }) => [
        {
          name: "aiSeoGenerate",
          type: "ui",
          admin: {
            components: {
              Field: "engine/components/admin/PageSeoButton",
            },
          },
        },
        ...defaultFields,
      ],
    }),
  ],
  typescript: {
    outputFile: path.resolve(dirname, "engine", "types", "payload.ts"),
  },
  secret: process.env.PAYLOAD_SECRET ?? "",
});

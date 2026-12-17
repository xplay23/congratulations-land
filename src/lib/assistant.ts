import { getPayload } from "@engine/lib/payload";
import { getCmsServices, getCmsServiceVariations, type CmsBlock } from "@/lib/cms-content";
import { getOrderById } from "@/lib/db";
import { getProgressLabel } from "@/lib/i18n";
import { localizeHref, stripLocalePrefix } from "@/lib/locale";
import { ownedPhotoOrder } from "@/lib/photo-animation/orders";
import { getStorybookPriceFromConfig } from "@/lib/pricing-defaults";
import { getOrCreateSessionId, getVerifiedEmailFromCookie } from "@/lib/session";
import { getPlatformLimits, getPricingConfig } from "@/lib/settings";
import { getStorybookRuntimeConfig } from "@/lib/storybook/config";
import { getPublicVideoTemplateConfig } from "@/lib/video/public-template";
import type { Lang, StorybookResult } from "@/lib/types";

export async function getAssistantSettings(locale: Lang) {
  try {
    const payload = await getPayload();
    const settings = await payload.findGlobal({
      slug: "assistant-settings", locale, depth: 0, overrideAccess: true,
    }) as {
      enabled?: boolean;
      greeting?: string;
      supportUrl?: string;
      faq?: Array<{ question?: string; answer?: string }>;
    };
    return {
      enabled: settings.enabled !== false,
      greeting: settings.greeting ?? "",
      supportUrl: localizeHref(settings.supportUrl || "/kontakty", locale),
      faq: (settings.faq ?? []).flatMap(({ question, answer }) =>
        question && answer ? [{ question, answer }] : []),
    };
  } catch (error) {
    console.error("[assistant] Settings unavailable", error);
    return { enabled: false, greeting: "", supportUrl: "/kontakty", faq: [] };
  }
}

function serviceBlockKnowledge(block: CmsBlock) {
  switch (block.blockType) {
    case "steps":
      return { heading: block.heading, steps: block.steps };
    case "features":
      return { heading: block.heading, features: block.items.map(({ title, description }) => ({ title, description })) };
    case "icon-list":
      return { heading: block.heading, points: block.items.map(({ text }) => text) };
    case "privacy-trust":
      return { heading: block.title, text: block.text };
    case "text":
    case "text-image":
    case "manifesto":
      return { heading: block.heading, text: block.contentHtml
        .replace(/<\/?(?:p|li|h[2-4]|blockquote)\b[^>]*>|<br\s*\/?>/gi, " ")
        .replace(/<[^>]*>/g, "")
        .replace(/&lt;|&gt;|&quot;|&amp;/g, (entity) => (
          { "&lt;": "<", "&gt;": ">", "&quot;": '"', "&amp;": "&" }[entity] ?? entity
        ))
        .replace(/\s+/g, " ").trim() };
    default:
      return undefined;
  }
}

export async function getAssistantCatalog(lang: Lang) {
  const [services, variations, pricing, limits, storybook] = await Promise.all([
    getCmsServices(lang), getCmsServiceVariations(lang), getPricingConfig(), getPlatformLimits(), getStorybookRuntimeConfig(),
  ]);
  const storybookTiers = storybook.pageVolumes.filter(({ enabled }) => enabled).map(({ pages }) => ({
    pages, priceUah: getStorybookPriceFromConfig(pricing, pages),
  }));
  return {
    currency: pricing.currency,
    retentionDays: limits.orderRetentionDays,
    services: services.filter(({ status }) => status !== "hidden").map((service) => {
      const entry = service.serviceKey === "custom" ? undefined : pricing.services[service.serviceKey];
      const available = service.status === "active" && entry?.enabled !== false && entry?.comingSoon !== true;
      const basePrice = service.serviceKey === "storybook"
        ? getStorybookPriceFromConfig(pricing, storybook.defaultPageCount)
        : service.serviceKey === "photo_animation" ? entry?.basePriceUah : service.basePriceUah || entry?.basePriceUah;
      return {
        slug: service.slug,
        title: service.title,
        available,
        page: localizeHref(`/${service.slug}`, lang),
        demo: service.showcaseKind !== "none" ? {
          kind: service.showcaseKind,
          page: localizeHref(`/${service.slug}#demo`, lang),
        } : undefined,
        orderPage: available && service.ctaOrderUrl ? localizeHref(service.ctaOrderUrl, lang) : undefined,
        description: service.shortDescription,
        intro: service.intro,
        features: service.features,
        sections: service.sections.map(({ title, text, steps }) => ({ title, text, steps })),
        details: service.extraBlocks.map(serviceBlockKnowledge).filter(Boolean),
        help: service.extraBlocks.flatMap((block) => {
          if (block.blockType === "faq") return block.items;
          return [];
        }),
        priceUah: available && basePrice ? basePrice : undefined,
        tiers: available && service.serviceKey === "storybook"
          ? storybookTiers
          : available ? service.pricingTiers : undefined,
        variants: available ? variations.filter((v) => v.enabled && v.serviceSlug === service.slug).map((v) => ({
          slug: v.variationSlug, title: v.title, description: v.description,
          priceUah: v.priceOverrideUah ?? basePrice,
          ...(v.variationSlug === "santa-letter" ? {
            page: localizeHref("/santa", lang),
            orderPage: localizeHref("/create/video?variation=santa-letter", lang),
          } : {}),
        })) : undefined,
      };
    }),
  };
}

const storySteps = [
  "Choose the main character and optionally add a photo.",
  "Choose layout and illustration style.",
  "Choose the setting, story and page count. The user may create the book from this step or continue personalizing.",
  "Optionally add a companion. This step can be skipped.",
  "Optionally add a favorite object and dedication, then create the storybook. Personalization can be skipped.",
];

export async function getAssistantPageContext(lang: Lang, input: {
  path: string;
  step?: number;
  variation?: string;
  service?: string;
  pages?: number;
  photoStage?: "email" | "code" | "photo" | "payment";
  token?: string;
}) {
  const path = stripLocalePrefix(input.path).replace(/\/$/, "") || "/";
  if (path === "/create/storybook") {
    return { path, step: input.step, instructions: storySteps[(input.step ?? 1) - 1], pages: input.pages };
  }
  if (path === "/santa") {
    const offer = (await getCmsServiceVariations(lang, "svyatyj-mykolaj")).find(v => v.variationSlug === "santa-letter");
    return { path, title: offer?.title, variation: offer?.variationSlug, orderUrl: offer ? localizeHref("/create/video?variation=santa-letter", lang) : undefined,
      instructions: "Santa reads the child's letter, shows their photo and praises achievements. The sender is the child's name in the genitive case. Mischief is optional. No age required." };
  }
  if (path === "/create/video") {
    const service = input.service ?? "svyatyj-mykolaj";
    const variations = await getCmsServiceVariations(lang, service === "all" ? undefined : service);
    const variation = variations.find((item) => item.variationSlug === input.variation);
    const templateId = variation?.videoTemplateId ?? variation?.videoTemplateSlug;
    const template = templateId ? await getPublicVideoTemplateConfig(templateId, lang) : null;
    return {
      path,
      service: variation?.serviceSlug ?? service,
      variation: variation?.variationSlug,
      fields: template?.formFields.map((field) => ({
        type: field.blockType,
        label: field.label,
        required: "required" in field ? field.required : undefined,
        maxLength: "maxLength" in field ? field.maxLength : undefined,
      })),
      instructions: "Select a video variant and fill in its personalization form. The fields can vary by template.",
    };
  }
  if (path === "/create/photo-animation") {
    return { path, step: input.photoStage, instructions: "Verify your email, upload a photo, optionally describe the motion, and authorize a temporary payment hold. Choose a generated clip to complete payment." };
  }
  if (path === "/my-orders") return { path, instructions: "Customers can sign in with a code sent by email and open their orders here." };
  const match = /^\/(orders|photo-orders)\/([\w-]{8,64})$/.exec(path);
  if (!match) return { path };

  // Order identifiers and credentials are used for authorization only.
  const [, kind, id] = match;
  const orderPage = kind === "orders" ? "/orders/[id]" : "/photo-orders/[id]";
  const email = await getVerifiedEmailFromCookie();
  if (kind === "photo-orders") {
    const order = email && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)
      ? await ownedPhotoOrder(id, email) : null;
    return order
      ? {
        path: orderPage, access: "verified", product: "photo_animation", status: order.state,
        closureReason: order.reason, readyClips: order.ready.length, priceUah: order.price / 100,
        canChooseClip: order.state === "preview" && order.ready.length > 0 && (order.deadline ?? 0) > Date.now(),
        canCancel: ["hold", "queued", "rendering", "submitting", "preview"].includes(order.state),
      }
      : { path: orderPage, access: "unverified" };
  }

  const { sessionId } = await getOrCreateSessionId();
  const order = await getOrderById(id);
  if (!order || Date.parse(order.expiresAt) <= Date.now() ||
    !(sessionId === order.sessionId || (input.token && input.token === order.accessToken) ||
      (email && email === order.customerEmail?.toLowerCase()))) {
    return { path: orderPage, access: "unverified" };
  }
  return {
    path: orderPage,
    access: "verified",
    product: order.productType,
    status: order.status,
    progress: order.status === "generating" ? getProgressLabel(order.progressStep, lang) : undefined,
    priceUah: order.priceKopiykas / 100,
    paymentStatus: order.monoStatus,
    generationStage: order.productType === "storybook" ? (order.result as StorybookResult | null)?.generationStage : undefined,
  };
}

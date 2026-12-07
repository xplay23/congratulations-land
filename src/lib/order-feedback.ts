import type { Lang } from "./types";

export interface OrderFeedback {
  support: {
    heading: string;
    description: string;
    telegramLabel: string;
    email: string | null;
    telegramUrl: string | null;
  } | null;
  review: {
    heading: string;
    description: string;
    buttonLabel: string;
    url: string;
  } | null;
}

const defaults = {
  ru: {
    supportHeading: "Нужна помощь?",
    supportDescription: "Если возникли трудности со скачиванием или есть вопрос по заказу, напишите нам.",
    telegramLabel: "Написать в Telegram",
    reviewHeading: "Как вам подарок?",
    reviewDescription: "Если уже посмотрели видео, поделитесь впечатлениями.",
    reviewButtonLabel: "Оставить отзыв на Trustpilot",
  },
  uk: {
    supportHeading: "Потрібна допомога?",
    supportDescription: "Якщо виникли труднощі із завантаженням або є запитання щодо замовлення, напишіть нам.",
    telegramLabel: "Написати в Telegram",
    reviewHeading: "Як вам подарунок?",
    reviewDescription: "Якщо вже переглянули відео, поділіться враженнями.",
    reviewButtonLabel: "Залишити відгук на Trustpilot",
  },
};

function httpsUrl(value: string | null | undefined, hosts: string[]) {
  try {
    const url = new URL(value?.trim() ?? "");
    return url.protocol === "https:" && hosts.includes(url.hostname)
      && !url.username && !url.password && !url.port ? url : null;
  } catch {
    return null;
  }
}

export function supportTelegramUrl(value?: string | null) {
  const url = httpsUrl(value, ["t.me"]);
  return url && /^\/[a-z0-9_]{5,32}\/?$/i.test(url.pathname) && !url.search && !url.hash
    ? url.href : null;
}

export function trustpilotReviewUrl(value?: string | null) {
  const url = httpsUrl(value, ["trustpilot.com", "www.trustpilot.com"]);
  return url && /^\/(review|evaluate)\/videovitannya\.com\.ua\/?$/i.test(url.pathname) && !url.search && !url.hash
    ? url.href : null;
}

type FeedbackSettings = {
  support?: {
    enabled?: boolean | null;
    heading?: string | null;
    description?: string | null;
    email?: string | null;
    telegramUrl?: string | null;
  } | null;
  reviews?: {
    enabled?: boolean | null;
    heading?: string | null;
    description?: string | null;
    buttonLabel?: string | null;
    trustpilotUrl?: string | null;
  } | null;
};

export function resolveOrderFeedback(settings: FeedbackSettings, lang: Lang, hasVideo: boolean): OrderFeedback {
  const copy = defaults[lang];
  const { support, reviews } = settings;
  const telegramUrl = supportTelegramUrl(support?.telegramUrl);
  const email = support?.email?.trim() || "help@videovitannya.com.ua";
  const reviewUrl = trustpilotReviewUrl(reviews?.trustpilotUrl);

  return {
    support: support?.enabled !== false ? {
      heading: support?.heading?.trim() || copy.supportHeading,
      description: support?.description?.trim() || copy.supportDescription,
      telegramLabel: copy.telegramLabel,
      email: /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(email) ? email : null,
      telegramUrl,
    } : null,
    review: hasVideo && reviews?.enabled && reviewUrl ? {
      heading: reviews.heading?.trim() || copy.reviewHeading,
      description: reviews.description?.trim() || copy.reviewDescription,
      buttonLabel: reviews.buttonLabel?.trim() || copy.reviewButtonLabel,
      url: reviewUrl,
    } : null,
  };
}

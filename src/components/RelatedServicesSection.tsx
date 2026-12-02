"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Clock,
  ImagePlay,
  Info,
  ListChecks,
  Sparkles,
  Video,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { usePricing } from "@/components/PricingContext";
import {
  IconGiftPreview,
  IconLivingPhoto,
  IconStorybook,
  IconVideoGift,
} from "@/components/TactileIcons";
import type { CmsServiceItem } from "@/lib/cms-content";

function getRelatedCardTheme(rel: CmsServiceItem) {
  if (rel.serviceKey === "storybook" || rel.slug === "kazka") {
    return {
      cardClass: "card-pattern-butter border-[var(--color-butter-border)]",
      inkClass: "text-[var(--color-butter-ink)]",
      icon: <IconStorybook className="h-11 w-11 shrink-0" />,
      ctaIcon: <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />,
      pricePrefix: true,
    };
  }
  if (rel.serviceKey === "photo_animation" || rel.slug === "ozhyvyty-foto") {
    return {
      cardClass: "card-pattern-sage border-[var(--color-sage-border)]",
      inkClass: "text-[var(--color-sage-ink)]",
      icon: <IconLivingPhoto className="h-11 w-11 shrink-0" />,
      ctaIcon: <ImagePlay className="h-3.5 w-3.5" aria-hidden="true" />,
      pricePrefix: false,
    };
  }
  if (rel.serviceKey === "video" || rel.slug === "svyatyj-mykolaj") {
    return {
      cardClass: "card-pattern-sky border-[var(--color-sky-border)]",
      inkClass: "text-[var(--color-sky-ink)]",
      icon: <IconVideoGift className="h-11 w-11 shrink-0" />,
      ctaIcon: <Video className="h-3.5 w-3.5" aria-hidden="true" />,
      pricePrefix: false,
    };
  }
  return {
    cardClass: "card-pattern-blush border-[oklch(88.2%_0.036_34)]",
    inkClass: "text-[var(--color-accent)]",
    icon: <IconGiftPreview className="h-11 w-11 shrink-0" />,
    ctaIcon: <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />,
    pricePrefix: false,
  };
}

export function RelatedServicesSection({
  items,
  subtitle,
}: {
  items: CmsServiceItem[];
  subtitle?: { uk: string; ru: string };
}) {
  const { lang, l } = useLanguage();
  const { pricing, getServicePrice } = usePricing();
  const isUk = lang === "uk";

  if (!items.length) return null;

  const resolvedSubtitle =
    subtitle?.[lang] ??
    (isUk
      ? "Оберіть ще один теплий формат подарунка з переглядом до оплати."
      : "Выберите ещё один тёплый формат подарка с просмотром до оплаты.");

  return (
    <section className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h2 className="font-display text-3xl font-extrabold text-[var(--color-ink)] sm:text-4xl">
            {isUk ? "Інші подарунки VideoVitannya" : "Другие подарки VideoVitannya"}
          </h2>
          <p className="text-base text-[var(--color-ink-2)]">{resolvedSubtitle}</p>
        </div>
        <Link href={l("/tsiny")} className="btn-secondary px-5 py-2.5 text-sm">
          <ListChecks className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
          {isUk ? "Усі ціни" : "Все цены"}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {items.map((rel) => {
          const relKey = rel.serviceKey !== "custom" ? rel.serviceKey : undefined;
          const relSvc = relKey ? pricing.services[relKey] : undefined;
          const relPrice = relKey
            ? getServicePrice(
                relKey,
                relKey === "storybook" ? { pageCount: 6 } : undefined
              )
            : rel.basePriceUah > 0
              ? rel.basePriceUah
              : null;
          const relOrderable = Boolean(
            rel.ctaOrderUrl &&
              rel.status === "active" &&
              (relSvc ? relSvc.enabled && !relSvc.comingSoon : true)
          );
          const theme = getRelatedCardTheme(rel);

          return (
            <div
              key={rel.slug}
              className={`group flex min-w-0 flex-col justify-between overflow-hidden rounded-[28px] border p-5 transition duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)] ${theme.cardClass}`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  {theme.icon}
                  {rel.status === "active" && relPrice !== null && relPrice > 0 ? (
                    <span
                      className={`rounded-full bg-[var(--color-surface)] px-3.5 py-1 text-sm font-bold shadow-xs ${theme.inkClass}`}
                    >
                      {theme.pricePrefix
                        ? isUk
                          ? `від ${relPrice} ₴`
                          : `от ${relPrice} ₴`
                        : `${relPrice} ₴`}
                    </span>
                  ) : (
                    <span className="rounded-full bg-[var(--color-surface)]/90 px-3.5 py-1 text-xs font-bold text-[var(--color-accent)] shadow-xs">
                      {isUk ? "Скоро" : "Скоро"}
                    </span>
                  )}
                </div>

                <div className="overflow-hidden rounded-2xl bg-[var(--color-surface)]">
                  <img
                    src={rel.coverImageUrl}
                    alt={rel.label}
                    className="aspect-[16/10] w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-display text-xl font-extrabold text-[var(--color-ink)]">
                    {rel.label}
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                    {rel.shortDescription}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <Link
                  href={l(`/${rel.slug}`)}
                  className="btn-secondary flex-1 px-3.5 py-2.5 text-xs"
                >
                  <Info className={`h-3.5 w-3.5 ${theme.inkClass}`} aria-hidden="true" />
                  {isUk ? "Детальніше" : "Подробнее"}
                </Link>
                {relOrderable && rel.ctaOrderUrl ? (
                  <Link
                    href={l(rel.ctaOrderUrl)}
                    className="btn-primary flex-1 px-3.5 py-2.5 text-xs"
                  >
                    {theme.ctaIcon}
                    {isUk ? "Замовити" : "Создать"}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                ) : (
                  <span className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[oklch(86%_0.048_32)] bg-[var(--color-accent-soft)] px-3.5 py-2.5 text-xs font-semibold text-[var(--color-accent)]">
                    <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {isUk ? "Готується" : "Готовится"}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

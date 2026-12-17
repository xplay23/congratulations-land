"use client";

import { DemoVideo } from "@/components/DemoVideo";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as LucideIcons from "lucide-react";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  ImagePlay,
  Info,
  Instagram,
  Minus,
  PlayCircle,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Video,
  X,
} from "lucide-react";
import { resolveSpacingClass } from "@engine/lib/blocks/spacing";
import { useLanguage } from "@/components/LanguageContext";
import { usePricing } from "@/components/PricingContext";
import { openCookieSettings } from "@/components/CookieConsent";
import { PhotoAnimationShowcase } from "@/components/PhotoAnimationShowcase";
import { ContactForm } from "@/components/ContactForm";
import { StorybookShowcaseReader } from "@/components/StorybookShowcaseReader";
import { VideoShowcasePlayer } from "@/components/VideoShowcasePlayer";
import { ArticleCards } from "@/components/ArticleCards";
import { PriceTicket } from "@/components/PriceTicket";
import { SectionIndexEyebrow } from "@/components/SectionIndexEyebrow";
import {
  IconDeliverySend,
  IconLivingPhoto,
  IconOneTimePay,
  IconPreviewEye,
  IconStorybook,
  IconVideoGift,
} from "@/components/TactileIcons";
import { UI_TEXT } from "@/lib/i18n";
import type {
  CmsBlock,
  CmsBlogPostItem,
  CmsReviewItem,
  CmsServiceItem,
  CmsShowcasesBundle,
} from "@/lib/cms-content";

function toInstagramEmbedUrl(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  const m = rawUrl.match(/instagram\.com\/(p|reel|tv)\/([A-Za-z0-9_-]+)/i);
  if (!m) return null;
  return `https://www.instagram.com/${m[1].toLowerCase()}/${m[2]}/embed/captioned/`;
}

type DemoTab = "video" | "storybook" | "photo_animation";

function HomeHeroExamples({
  showcases,
  onSelect,
}: {
  showcases?: CmsShowcasesBundle;
  onSelect: (tab: DemoTab) => void;
}) {
  const video = showcases?.videos.find((item) => item.lang === "ru") ?? showcases?.videos[0];
  const book = showcases?.storybooks.find((item) => item.lang === "ru") ?? showcases?.storybooks[0];
  const photo = showcases?.photoAnimations.find((item) => item.featuredOnHome && item.posterUrl);
  const photoAfter = photo?.videoUrl === "/samples/photo-animation/8317785.mp4"
    ? "/samples/photo-animation/8317785-after.webp"
    : undefined;
  const examples = [
    { tab: "video", title: "Видео от Николая", image: video?.posterUrl, icon: PlayCircle },
    {
      tab: "storybook", title: "Именная сказка", image: book?.coverImage,
      detail: book?.firstPagePosterUrl || book?.pages[0]?.image, icon: BookOpen,
    },
    {
      tab: "photo_animation", title: "Оживление фото", image: photo?.posterUrl,
      detail: photoAfter, icon: PlayCircle,
    },
  ] as const;

  return (
    <ul aria-label="Примеры подарков" className="mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2 sm:grid sm:grid-cols-[1.15fr_1fr_1fr] sm:gap-4">
      {examples.map(({ tab, title, image, icon: Icon, ...example }) => image && (
        <li key={tab} className="w-[78%] shrink-0 snap-start sm:w-auto">
          <a
            href="#live-demos"
            onClick={() => onSelect(tab)}
            className="tactile-card tactile-card-interactive group block overflow-hidden"
          >
            <div className="relative flex aspect-[16/10] overflow-hidden bg-[var(--color-paper-2)]">
              <img src={image} alt="" className="min-w-0 flex-1 object-cover" />
              {"detail" in example && example.detail && (
                <img src={example.detail} alt="" className="min-w-0 flex-1 border-l border-[var(--color-rule)] object-cover" />
              )}
              <Icon aria-hidden="true" className="absolute bottom-3 right-3 h-9 w-9 rounded-full bg-[var(--color-surface)]/90 p-2 text-[var(--color-ink)] shadow-sm transition group-hover:text-[var(--color-accent)]" />
            </div>
            <span className="font-display block px-3.5 py-3 text-sm font-extrabold text-[var(--color-ink)]">{title}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

function HeroBlockView({
  block,
  services,
  compactHome,
  showcases,
  onSelectDemo,
}: {
  block: Extract<CmsBlock, { blockType: "hero" }>;
  compactHome: boolean;
  showcases?: CmsShowcasesBundle;
  onSelectDemo: (tab: DemoTab) => void;
  services: CmsServiceItem[];
}) {
  const router = useRouter();
  const { lang, l } = useLanguage();
  const { pricing, getStorybookPrice, getVideoPrice } = usePricing();
  const isUk = lang === "uk";

  const vidEnabled = pricing.services.video?.enabled ?? true;
  const sbEnabled = pricing.services.storybook?.enabled ?? true;
  const videoPrice = getVideoPrice();
  const sbBasePrice = getStorybookPrice(6);

  const [quickService, setQuickService] = useState<string>(
    vidEnabled ? "video" : "storybook"
  );

  const quickMatch = services.find(
    (s) => (s.serviceKey !== "custom" ? s.serviceKey : s.slug) === quickService
  );
  const quickTargetHref =
    quickMatch?.ctaOrderUrl || `/${quickMatch?.slug || "kazka"}`;

  return (
    <section className="relative overflow-hidden rounded-[32px] border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-7 sm:p-12">
      <div className={compactHome ? "mx-auto max-w-3xl space-y-5 text-center" : "max-w-3xl space-y-5"}>
        {block.badge && (
          <div className="inline-flex items-center gap-2 rounded-full bg-[var(--color-surface)] px-3.5 py-1 text-xs font-semibold text-[var(--color-accent)] shadow-xs">
            <Sparkles className="h-3.5 w-3.5" />
            {block.badge}
          </div>
        )}
        <h1 className="font-display text-3xl font-extrabold leading-[1.1] text-[var(--color-ink)] sm:text-5xl">
          {block.heading}
        </h1>
        {block.subtitle && (
          <p className="text-base leading-relaxed text-[var(--color-ink-2)] sm:text-lg">
            {block.subtitle}
          </p>
        )}

        {compactHome && (
          <div className="flex flex-wrap justify-center gap-3">
            <a href="#gifts" className="btn-primary px-6 py-3 text-sm">
              Выбрать подарок
              <ArrowRight className="h-4 w-4" />
            </a>
            <a href="#live-demos" className="btn-secondary px-6 py-3 text-sm">
              Смотреть примеры
              <PlayCircle aria-hidden="true" className="h-4 w-4" />
            </a>
          </div>
        )}
        {compactHome && <p className="text-sm text-[var(--color-muted)]">Посмотрите результат до оплаты</p>}

        {block.showQuickPicker && (
          <div className="space-y-3 pt-1">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                router.push(l(quickTargetHref));
              }}
              className="flex flex-col gap-2 sm:max-w-xl sm:flex-row"
            >
              <label htmlFor="hero-service-select" className="sr-only">
                {isUk ? "Оберіть подарунок" : "Выберите подарок"}
              </label>
              <select
                id="hero-service-select"
                value={quickService}
                onChange={(e) => setQuickService(e.target.value)}
                className="flex-1 rounded-full border border-[var(--color-rule)] bg-[var(--color-surface)] px-4 py-3 text-sm font-medium text-[var(--color-ink)] focus:border-[var(--color-accent)] focus:outline-none"
              >
                {vidEnabled && (
                  <option value="video">
                    {isUk
                      ? `Відео від Святого Миколая — ${videoPrice} ₴`
                      : `Видео от Святого Николая — ${videoPrice} ₴`}
                  </option>
                )}
                {sbEnabled && (
                  <option value="storybook">
                    {isUk
                      ? `Іменна казка PDF — від ${sbBasePrice} ₴`
                      : `Именная сказка PDF — от ${sbBasePrice} ₴`}
                  </option>
                )}
                {pricing.services.photo_animation.enabled && (
                  <option value="photo_animation">
                    {pricing.services.photo_animation.title[lang]} — {pricing.services.photo_animation.basePriceUah} ₴
                  </option>
                )}
                <option value="song">
                  {isUk ? "Іменна пісня (скоро)" : "Именная песня (скоро)"}
                </option>
              </select>
              <button
                type="submit"
                className="btn-primary px-6 py-3 text-sm"
              >
                {isUk ? "Перейти" : "Перейти"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="flex flex-wrap gap-2.5 pt-1">
              {vidEnabled && (
                <Link
                  href={l("/create/video")}
                  className="btn-secondary px-4 py-2 text-xs"
                >
                  <Video className="h-4 w-4 text-[var(--color-sky-ink)]" />
                  {isUk ? "Замовити відео від Миколая" : "Заказать видео от Николая"}
                </Link>
              )}
              {sbEnabled && (
                <Link
                  href={l("/create/storybook")}
                  className="btn-secondary px-4 py-2 text-xs"
                >
                  <BookOpen className="h-4 w-4 text-[var(--color-butter-ink)]" />
                  {isUk ? "Створити іменну казку" : "Создать именную сказку"}
                </Link>
              )}
              <a
                href="#live-demos"
                className="btn-secondary px-4 py-2 text-xs"
              >
                <PlayCircle className="h-4 w-4 text-[var(--color-accent)]" />
                {isUk ? "Дивитись приклади" : "Смотреть примеры"}
              </a>
            </div>
          </div>
        )}
      </div>
      {compactHome && <HomeHeroExamples showcases={showcases} onSelect={onSelectDemo} />}
    </section>
  );
}

function LiveDemosBlockView({
  block,
  showcases,
  selectedTab,
  onSelect,
}: {
  block: Extract<CmsBlock, { blockType: "live-demos" }>;
  showcases?: CmsShowcasesBundle;
  selectedTab?: DemoTab;
  onSelect: (tab: DemoTab) => void;
}) {
  const { lang } = useLanguage();
  const isUk = lang === "uk";
  const [localTab, setLocalTab] = useState<DemoTab>(block.defaultTab);
  const demoTab = selectedTab ?? localTab;
  const setDemoTab = selectedTab === undefined ? setLocalTab : onSelect;
  const photoAnimations = showcases?.photoAnimations.filter((item) => item.featuredOnHome) ?? [];

  return (
    <section id="live-demos" className="scroll-mt-24 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          {block.eyebrow && (
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-accent)]">
              {block.eyebrow}
            </span>
          )}
          <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
            {block.heading ||
              (isUk
                ? "Подивіться й послухайте перед замовленням"
                : "Посмотрите и послушайте перед заказом")}
          </h2>
        </div>

        <div className="inline-flex flex-wrap rounded-full border border-[var(--color-rule)] bg-[var(--color-surface)] p-1">
          <button
            type="button"
            aria-pressed={demoTab === "video"}
            onClick={() => setDemoTab("video")}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
              demoTab === "video"
                ? "bg-[var(--color-ink)] text-[var(--color-surface)]"
                : "text-[var(--color-ink-2)] hover:text-[var(--color-ink)]"
            }`}
          >
            <Video className="h-4 w-4" />
            {isUk ? "Відео від Миколая" : "Видео от Николая"}
          </button>
          <button
            type="button"
            aria-pressed={demoTab === "storybook"}
            onClick={() => setDemoTab("storybook")}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
              demoTab === "storybook"
                ? "bg-[var(--color-ink)] text-[var(--color-surface)]"
                : "text-[var(--color-ink-2)] hover:text-[var(--color-ink)]"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            {isUk ? "Готова казка PDF" : "Готовая сказка PDF"}
          </button>
          {photoAnimations.length > 0 && (
            <button
              type="button"
              aria-pressed={demoTab === "photo_animation"}
              onClick={() => setDemoTab("photo_animation")}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-[var(--color-ink-2)] transition hover:text-[var(--color-ink)] aria-pressed:bg-[var(--color-ink)] aria-pressed:text-[var(--color-surface)]"
            >
              {isUk ? "Оживлення фото" : "Оживление фото"}
            </button>
          )}
        </div>
      </div>

      {demoTab === "photo_animation" && photoAnimations.length > 0 ? (
        <PhotoAnimationShowcase items={photoAnimations} />
      ) : demoTab === "video" ? (
        <VideoShowcasePlayer videos={showcases?.videos} />
      ) : (
        <StorybookShowcaseReader storybooks={showcases?.storybooks} />
      )}
    </section>
  );
}

function ServicesCatalogBlockView({
  block,
  services,
  compactHome,
}: {
  block: Extract<CmsBlock, { blockType: "services-catalog" }>;
  compactHome: boolean;
  services: CmsServiceItem[];
}) {
  const { lang, l } = useLanguage();
  const { getServicePrice, getStorybookPrice } = usePricing();
  const isUk = lang === "uk";

  const activeServices = services.filter(
    (s) => s.status === "active" && s.ctaOrderUrl
  );
  const upcomingServices = services.filter(
    (s) => s.status === "coming_soon" && s.serviceKey !== "custom"
  );

  return (
    <section id="gifts" className="scroll-mt-24 space-y-6">
      <div className="space-y-2">
        <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
          {block.heading ||
            (isUk
              ? "Особистий подарунок. Для кожної вашої людини."
              : "Личный подарок для каждого дорогого человека")}
        </h2>
        {block.subtitle && (
          <p className="max-w-2xl text-sm text-[var(--color-ink-2)] sm:text-base">{block.subtitle}</p>
        )}
      </div>

      {activeServices.length === 0 ? (
        <div className="tactile-card p-8 text-center text-sm text-[var(--color-ink-2)]">
          {isUk
            ? "Сервіси тимчасово недоступні для нових замовлень. Будь ласка, завітайте пізніше."
            : "Сервисы временно недоступны для новых заказов. Пожалуйста, загляните позже."}
        </div>
      ) : (
        <div
          className={`grid gap-6 ${
            activeServices.length === 1
              ? "mx-auto max-w-xl"
              : activeServices.length === 3
                ? "md:grid-cols-3"
                : "md:grid-cols-2"
          }`}
        >
          {activeServices.map((svc) => {
            const isSb = svc.serviceKey === "storybook";
            const price =
              svc.serviceKey !== "custom"
                ? getServicePrice(
                    svc.serviceKey,
                    isSb ? { pageCount: 6 } : undefined
                  )
                : svc.basePriceUah;
            const sbLong = isSb ? getStorybookPrice(8) : null;

            return (
              <div
                key={svc.slug}
                className="tactile-card tactile-card-interactive group flex flex-col justify-between overflow-hidden"
              >
                <Link
                  href={l(`/${svc.slug}`)}
                  className="relative block aspect-[16/10] w-full overflow-hidden bg-[var(--color-paper-2)]"
                >
                  <img
                    src={svc.coverImageUrl}
                    alt={svc.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  {!compactHome && svc.badge && (
                    <span className="absolute left-3.5 top-3.5 rounded-full bg-[var(--color-surface)]/95 px-3 py-1 text-xs font-semibold text-[var(--color-ink)] shadow-xs">
                      {svc.badge}
                    </span>
                  )}
                  {price > 0 && (
                    <span className="absolute bottom-3 right-3.5 rounded-full bg-[var(--color-ink)] px-3.5 py-1 text-xs font-bold text-[var(--color-surface)] shadow-sm">
                      {isSb
                        ? isUk
                          ? `від ${price} ₴`
                          : `от ${price} ₴`
                        : `${price} ₴`}
                    </span>
                  )}
                </Link>

                <div className="flex flex-1 flex-col justify-between space-y-5 p-6">
                  <div className="space-y-3">
                    <Link
                      href={l(`/${svc.slug}`)}
                      className="font-display block text-xl font-extrabold text-[var(--color-ink)] transition hover:text-[var(--color-accent)]"
                    >
                      {svc.title}
                    </Link>
                    <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                      {svc.shortDescription}
                    </p>
                    {!compactHome && isSb && sbLong && (
                      <div className="text-xs font-semibold text-[var(--color-butter-ink)]">
                        {isUk
                          ? `4–6 стор. — ${price} ₴ · 8 стор. — ${sbLong} ₴`
                          : `4–6 стр. — ${price} ₴ · 8 стр. — ${sbLong} ₴`}
                      </div>
                    )}
                    {!compactHome && svc.features.length > 0 && (
                      <ul className="space-y-1.5 pt-1 text-xs text-[var(--color-ink-2)]">
                        {svc.features.slice(0, 3).map((feat) => (
                          <li key={feat} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-sage-ink)]" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className={compactHome ? "pt-1" : "flex flex-wrap gap-2.5 pt-1"}>
                    <Link
                      href={l(`/${svc.slug}`)}
                      className="btn-secondary flex-1 px-4 py-2.5 text-xs"
                    >
                      {isUk ? "Детальніше" : "Подробнее"}
                    </Link>
                    {!compactHome && svc.ctaOrderUrl && (
                      <Link
                        href={l(svc.ctaOrderUrl)}
                        className="btn-primary flex-1 px-4 py-2.5 text-xs"
                      >
                        {isUk ? "Замовити" : "Заказать"}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {block.showUpcoming && upcomingServices.length > 0 && (
        <div className="rounded-3xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-6">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-accent)]">
              {isUk
                ? "Нові формати подарунків (незабаром)"
                : "Новые форматы подарков (скоро)"}
            </span>
            <Link
              href={l("/tsiny")}
              className="text-xs font-semibold text-[var(--color-ink-2)] hover:text-[var(--color-accent)]"
            >
              {isUk ? "Тарифи та формати →" : "Тарифы и форматы →"}
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {upcomingServices.map((item) => (
              <Link
                key={item.slug}
                href={l(`/${item.slug}`)}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--color-rule)] bg-[var(--color-surface)] px-4 py-3.5 transition hover:border-[var(--color-accent)]"
              >
                <div>
                  <div className="font-display text-sm font-extrabold text-[var(--color-ink)]">
                    {item.label}
                  </div>
                  <div className="text-xs text-[var(--color-muted)]">{item.badge}</div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--color-accent)]" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function PricingTableBlockView({
  block,
  services,
}: {
  block: Extract<CmsBlock, { blockType: "pricing-table" }>;
  services: CmsServiceItem[];
}) {
  const { lang, l } = useLanguage();
  const { pricing, santa, getStorybookPrice, getServicePrice } = usePricing();
  const isUk = lang === "uk";

  const sbBasePrice = getStorybookPrice(6);
  const sbLongPrice = getStorybookPrice(8);

  const pricedServices = services.filter(
    (item) =>
      item.status !== "hidden" &&
      (item.serviceKey !== "custom" || item.basePriceUah > 0)
  );

  const activeServices: CmsServiceItem[] = [];
  const upcomingServices: CmsServiceItem[] = [];

  for (const item of pricedServices) {
    const svcKey = item.serviceKey !== "custom" ? item.serviceKey : undefined;
    const svc = svcKey ? pricing.services[svcKey] : undefined;
    const isOrderable = Boolean(
      item.ctaOrderUrl &&
        item.status === "active" &&
        (svc ? svc.enabled && !svc.comingSoon : true)
    );
    if (isOrderable) activeServices.push(item);
    else upcomingServices.push(item);
  }

  const getCardStyle = (item: CmsServiceItem) => {
    if (item.serviceKey === "video" || item.slug === "svyatyj-mykolaj") {
      return {
        cardClass: "card-pattern-sky border-[var(--color-sky-border)]",
        inkClass: "text-[var(--color-sky-ink)]",
        ticketVariant: "sky" as const,
        cutoutBg: "bg-[var(--color-sky-bg)]",
        icon: <IconVideoGift className="h-11 w-11 shrink-0" />,
        ctaIcon: <Video className="h-4 w-4" aria-hidden="true" />,
        ctaLabel: isUk ? "Створити відео" : "Создать видео",
        facts: isUk
          ? ["~49 сек · HD 720p · UA / RU", "Прев’ю зі звуком до оплати", "Зберігання 30 днів і Telegram"]
          : ["~49 сек · HD 720p · RU / UA", "Превью со звуком до оплаты", "Хранение 30 дней и Telegram"],
      };
    }
    if (item.serviceKey === "storybook" || item.slug === "kazka") {
      return {
        cardClass: "card-pattern-butter border-[var(--color-butter-border)]",
        inkClass: "text-[var(--color-butter-ink)]",
        ticketVariant: "butter" as const,
        cutoutBg: "bg-[var(--color-butter-bg)]",
        icon: <IconStorybook className="h-11 w-11 shrink-0" />,
        ctaIcon: <BookOpen className="h-4 w-4" aria-hidden="true" />,
        ctaLabel: isUk ? "Створити казку" : "Создать сказку",
        facts: isUk
          ? ["6 художніх стилів і 2 формати верстки", "Безкоштовне прев’ю тексту й 2 сторінок", "Холд Plata by mono · друкований PDF"]
          : ["6 художественных стилей и 2 формата вёрстки", "Бесплатное превью текста и 2 страниц", "Холд Plata by mono · печатный PDF"],
      };
    }
    return {
      cardClass: "card-pattern-sage border-[var(--color-sage-border)]",
      inkClass: "text-[var(--color-sage-ink)]",
      ticketVariant: "sage" as const,
      cutoutBg: "bg-[var(--color-sage-bg)]",
      icon: <IconLivingPhoto className="h-11 w-11 shrink-0" />,
      ctaIcon: <ImagePlay className="h-4 w-4" aria-hidden="true" />,
      ctaLabel: isUk ? "Оживити фото" : "Оживить фото",
      facts: isUk
        ? ["Full HD 1080p без водяних знаків", "Безкоштовний повтор до оплати", "Скасування холду в один клік"]
        : ["Full HD 1080p без водяных знаков", "Бесплатный повтор до оплаты", "Отмена холда в один клик"],
    };
  };

  const includedIcons = [
    <IconPreviewEye key="eye" className="h-11 w-11 shrink-0" />,
    <IconDeliverySend key="send" className="h-11 w-11 shrink-0" />,
    <IconOneTimePay key="pay" className="h-11 w-11 shrink-0" />,
  ];

  return (
    <div className="space-y-14 sm:space-y-16">
      {/* Active Services — 3 Tactile Pastel Pricing Cards */}
      {activeServices.length > 0 && (
        <section className="grid gap-6 lg:grid-cols-3">
          {activeServices.map((item) => {
            const svcKey = item.serviceKey !== "custom" ? item.serviceKey : undefined;
            const priceUah = svcKey
              ? getServicePrice(
                  svcKey,
                  svcKey === "storybook" ? { pageCount: 6 } : undefined
                )
              : item.basePriceUah;
            const style = getCardStyle(item);
            const isStorybook = svcKey === "storybook";

            return (
              <article
                key={item.slug}
                className={`flex flex-col justify-between gap-6 rounded-[30px] border p-6 shadow-[var(--shadow-card)] transition duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)] ${style.cardClass}`}
              >
                <div className="space-y-5">
                  <div className="flex items-center gap-3">
                    {style.icon}
                    <Link
                      href={l(`/${item.slug}`)}
                      className="font-display text-xl font-extrabold leading-snug text-[var(--color-ink)] transition hover:text-[var(--color-accent)] sm:text-2xl"
                    >
                      {item.label}
                    </Link>
                  </div>

                  <Link
                    href={l(`/${item.slug}`)}
                    className="block overflow-hidden rounded-2xl bg-[var(--color-surface)] shadow-xs"
                  >
                    <img
                      src={item.coverImageUrl}
                      alt={item.label}
                      className="aspect-[16/10] w-full object-cover transition duration-300 hover:scale-[1.03]"
                    />
                  </Link>

                  <div className="flex justify-start pt-0.5">
                    <PriceTicket
                      variant={style.ticketVariant}
                      surfaceClass="bg-[var(--color-surface)]"
                      cutoutBgClass={style.cutoutBg}
                      price={
                        isStorybook
                          ? isUk
                            ? `від ${sbBasePrice} ₴`
                            : `от ${sbBasePrice} ₴`
                          : `${priceUah} ₴`
                      }
                      details={
                        isStorybook ? (
                          <>
                            <div>
                              {isUk ? "4–6 стор. — " : "4–6 стр. — "}
                              <strong className="font-extrabold text-[var(--color-accent)]">
                                {sbBasePrice} ₴
                              </strong>
                            </div>
                            <div>
                              {isUk ? "8 стор. — " : "8 стр. — "}
                              <strong className="font-extrabold text-[var(--color-accent)]">
                                {sbLongPrice} ₴
                              </strong>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="font-semibold text-[var(--color-ink)]">
                              {isUk ? "Разова оплата" : "Разовая оплата"}
                            </div>
                            <div>{isUk ? "без підписок" : "без подписок"}</div>
                          </>
                        )
                      }
                    />
                  </div>

                  <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                    {item.shortDescription}
                  </p>
                  {svcKey === "video" && santa && (
                    <Link href={l("/santa")} className="flex items-center gap-3 rounded-2xl bg-[var(--color-surface)] p-3 text-sm font-bold hover:underline">
                      <img src={santa.posterUrl} alt="" className="h-12 w-16 rounded-lg object-cover" />
                      <span>{santa.title} · {santa.price} ₴</span>
                    </Link>
                  )}

                  <ul className="space-y-2 border-t border-[var(--color-ink)]/10 pt-4 text-xs font-semibold text-[var(--color-ink)]">
                    {style.facts.map((fact) => (
                      <li key={fact} className="flex items-start gap-2">
                        <CheckCircle2
                          className={`mt-0.5 h-4 w-4 shrink-0 ${style.inkClass}`}
                          aria-hidden="true"
                        />
                        <span>{fact}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap gap-2.5 pt-1">
                  <Link
                    href={l(`/${item.slug}`)}
                    className="btn-secondary flex-1 px-4 py-3 text-xs"
                  >
                    <Info className={`h-3.5 w-3.5 ${style.inkClass}`} aria-hidden="true" />
                    {isUk ? "Детальніше" : "Подробнее"}
                  </Link>
                  {item.ctaOrderUrl && (
                    <Link
                      href={l(item.ctaOrderUrl)}
                      className="btn-primary flex-1 px-4 py-3 text-xs"
                    >
                      {style.ctaIcon}
                      {style.ctaLabel}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Upcoming Formats — Warm Blush Tactile Cards */}
      {upcomingServices.length > 0 && (
        <section className="space-y-6">
          <div className="space-y-2">
            <SectionIndexEyebrow
              number="02"
              label={isUk ? "Готуються до запуску" : "Готовятся к запуску"}
              accentClass="text-[var(--color-accent)]"
            />
            <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
              {isUk ? "Майбутні формати подарунків" : "Будущие форматы подарков"}
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {upcomingServices.map((item) => (
              <article
                key={item.slug}
                className="card-pattern-blush flex flex-col justify-between gap-5 rounded-[28px] border border-[oklch(88.2%_0.036_34)] p-5 shadow-xs sm:flex-row sm:items-center sm:p-6"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={item.coverImageUrl}
                    alt={item.label}
                    className="h-20 w-24 shrink-0 rounded-2xl object-cover shadow-xs"
                  />
                  <div className="space-y-1">
                    <Link
                      href={l(`/${item.slug}`)}
                      className="font-display block text-lg font-extrabold text-[var(--color-ink)] transition hover:text-[var(--color-accent)]"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs leading-relaxed text-[var(--color-ink-2)] sm:text-sm">
                      {item.shortDescription}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-stretch">
                  <span className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[oklch(86%_0.048_32)] bg-[var(--color-accent-soft)] px-4 py-2 text-xs font-semibold text-[var(--color-accent)]">
                    <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {isUk ? "Скоро запуск" : "Скоро запуск"}
                  </span>
                  <Link
                    href={l(`/${item.slug}`)}
                    className="btn-secondary px-4 py-2 text-xs"
                  >
                    <Info className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
                    {isUk ? "Детальніше" : "Подробнее"}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* What's Included — 3 Tactile Guarantee Cards */}
      {block.includedBullets.length > 0 && (
        <section className="space-y-6">
          <div className="space-y-1.5">
            <SectionIndexEyebrow
              number="03"
              label={isUk ? "Гарантії та умови" : "Гарантии и условия"}
              accentClass="text-[var(--color-sage-ink)]"
            />
            <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
              {block.includedHeading ||
                (isUk ? "Що входить у ціну" : "Что входит в цену")}
            </h2>
            {block.includedSubtitle && (
              <p className="text-sm text-[var(--color-ink-2)] sm:text-base">
                {block.includedSubtitle}
              </p>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {block.includedBullets.map((bullet, idx) => (
              <div
                key={bullet}
                className="tactile-card flex items-center gap-4 p-5"
              >
                {includedIcons[idx % includedIcons.length]}
                <div className="min-w-0 space-y-1">
                  <div className="text-sm font-bold leading-snug text-[var(--color-ink)]">
                    {bullet}
                  </div>
                  <div className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-sage-ink)]">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {isUk ? "Включено у кожне замовлення" : "Включено в каждый заказ"}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function ReviewCard({ rev }: { rev: CmsReviewItem }) {
  const { lang } = useLanguage();
  const isUk = lang === "uk";

  if (rev.reviewType === "instagram") {
    const embedUrl = toInstagramEmbedUrl(rev.instagramUrl);
    return (
      <div className="tactile-card flex flex-col justify-between space-y-3 overflow-hidden p-4">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-ink)]">
            <Instagram className="h-3.5 w-3.5 text-[var(--color-accent)]" />
            {rev.authorName || "Instagram"}
          </span>
          {rev.instagramUrl && (
            <a
              href={rev.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-accent)] hover:underline"
            >
              {isUk ? "Відкрити" : "Открыть"}
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>

        {rev.instagramScreenshotUrl ? (
          <a
            href={rev.instagramUrl || "#"}
            target="_blank"
            rel="noopener noreferrer"
            className="block overflow-hidden rounded-xl border border-[var(--color-rule-2)]"
          >
            <img
              src={rev.instagramScreenshotUrl}
              alt={rev.authorName}
              className="aspect-[4/5] w-full object-cover"
            />
          </a>
        ) : embedUrl ? (
          <div className="overflow-hidden rounded-xl border border-[var(--color-rule-2)] bg-white">
            <iframe
              src={embedUrl}
              title={`Instagram review ${rev.authorName}`}
              className="h-[340px] w-full border-0"
              loading="lazy"
            />
          </div>
        ) : null}

        {rev.quote && (
          <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
            «{rev.quote}»
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="tactile-card flex flex-col justify-between space-y-4 p-6">
      <div className="space-y-3">
        <div className="flex items-center gap-0.5 text-[var(--color-butter-ink)]">
          {Array.from({ length: rev.rating }).map((_, idx) => (
            <Star
              key={idx}
              className="h-4 w-4 fill-current"
            />
          ))}
        </div>
        {rev.photoUrl && (
          <div className="overflow-hidden rounded-2xl border border-[var(--color-rule-2)]">
            <img
              src={rev.photoUrl}
              alt={rev.authorName}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        )}
        {rev.quote && (
          <p className="text-sm leading-relaxed text-[var(--color-ink)]">
            «{rev.quote}»
          </p>
        )}
      </div>
      <div className="border-t border-[var(--color-rule-2)] pt-3">
        <div className="font-display text-sm font-extrabold text-[var(--color-ink)]">{rev.authorName}</div>
        {rev.authorLocation && (
          <div className="text-xs text-[var(--color-muted)]">{rev.authorLocation}</div>
        )}
      </div>
    </div>
  );
}

function FaqBlockView({
  block,
}: {
  block: Extract<CmsBlock, { blockType: "faq" }>;
}) {
  const { lang } = useLanguage();
  const isUk = lang === "uk";
  if (!block.items.length) return null;

  const heading =
    block.heading || (isUk ? "Питання та відповіді" : "Вопросы и ответы");
  const sub =
    block.subtitle ||
    (isUk ? "Щоб обрати подарунок було легко." : "Чтобы выбрать подарок было легко.");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: block.items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-2 text-center">
        <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-4xl">
          {heading}
        </h2>
        <p className="mx-auto max-w-xl text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">{sub}</p>
      </div>

      <div className="divide-y divide-[var(--color-rule-2)] rounded-3xl border border-[var(--color-rule)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
        {block.items.map((item) => (
          <details
            key={item.question}
            open={block.layout === "all-open" ? true : undefined}
            className="group p-5 sm:p-6"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-[var(--color-ink)] transition hover:text-[var(--color-accent)] sm:text-base">
              <span>{item.question}</span>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-paper)] text-[var(--color-accent)] transition group-open:bg-[var(--color-accent-soft)]">
                <Plus className="h-4 w-4 transition-transform duration-200 group-open:rotate-45" />
              </span>
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
              {item.answer}
            </p>
          </details>
        ))}
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
    </section>
  );
}

type DynamicIcon = React.ComponentType<{
  size?: number;
  strokeWidth?: number;
  className?: string;
}>;

function BlockIcon({
  name,
  color,
  size = 20,
}: {
  name?: string;
  color?: string;
  size?: number;
}) {
  if (!name) return null;
  const Icon = (LucideIcons as unknown as Record<string, DynamicIcon | undefined>)[
    name
  ];
  if (!Icon) return null;
  return (
    <span
      className="flex shrink-0 text-[var(--color-accent)]"
      style={color ? { color } : undefined}
    >
      <Icon size={size} strokeWidth={1.9} />
    </span>
  );
}

const PROSE_CLASS =
  "space-y-4 text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base [&_h2]:mt-6 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-extrabold [&_h2]:text-[var(--color-ink)] [&_h3]:mt-4 [&_h3]:font-display [&_h3]:font-bold [&_h3]:text-[var(--color-ink)] [&_p]:leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_strong]:font-semibold [&_strong]:text-[var(--color-ink)] [&_a]:font-semibold [&_a]:text-[var(--color-accent)] [&_a]:underline";

function resolveHref(l: (p: string) => string, href: string): string {
  if (href.startsWith("#") || href.startsWith("http") || href.startsWith("mailto:") || href.startsWith("tel:")) {
    return href;
  }
  return l(href);
}

function BannerBlockView({
  block,
}: {
  block: Extract<CmsBlock, { blockType: "banner" }>;
}) {
  const { l } = useLanguage();
  const storageKey = `banner-dismissed-${block.id}`;
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (block.dismissible && localStorage.getItem(storageKey) === "dismissed") {
      setVisible(false);
    }
  }, [block.dismissible, storageKey]);

  if (!visible) return null;

  const styles: Record<string, string> = {
    info: "border-[var(--color-sky-border)] bg-[var(--color-sky-bg)] text-[var(--color-sky-ink)]",
    success: "border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] text-[var(--color-sage-ink)]",
    warning: "border-[var(--color-butter-border)] bg-[var(--color-butter-bg)] text-[var(--color-butter-ink)]",
    promo: "border-[var(--color-rule)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]",
  };

  return (
    <div
      className={`relative flex flex-wrap items-center justify-center gap-3 rounded-2xl border px-5 py-3 text-sm font-medium ${styles[block.style]}`}
    >
      <span>{block.content}</span>
      {block.ctaLabel && block.ctaUrl && (
        <a
          href={resolveHref(l, block.ctaUrl)}
          className="font-bold underline hover:no-underline"
        >
          {block.ctaLabel}
        </a>
      )}
      {block.dismissible && (
        <button
          type="button"
          aria-label="Dismiss"
          onClick={() => {
            localStorage.setItem(storageKey, "dismissed");
            setVisible(false);
          }}
          className="absolute right-3 top-1/2 -translate-y-1/2 opacity-70 transition hover:opacity-100"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function RenderBlocks({
  blocks,
  services = [],
  showcases,
  articles = [],
  compactHome = false,
}: {
  blocks: CmsBlock[];
  services?: CmsServiceItem[];
  showcases?: CmsShowcasesBundle;
  articles?: CmsBlogPostItem[];
  compactHome?: boolean;
}) {
  const { lang, l } = useLanguage();
  const isUk = lang === "uk";
  const t = UI_TEXT[lang];
  const [homeDemoTab, setHomeDemoTab] = useState<DemoTab>("video");

  if (!blocks.length) return null;

  return (
    <div className="space-y-14">
      {blocks.map((block) => {
        switch (block.blockType) {
          case "contact-form":
            return <ContactForm key={block.id} heading={block.heading} subtitle={block.subtitle} />;
          case "hero":
            return (
              <HeroBlockView
                key={block.id}
                block={block}
                services={services}
                compactHome={compactHome}
                showcases={showcases}
                onSelectDemo={setHomeDemoTab}
              />
            );

          case "live-demos":
            return (
              <LiveDemosBlockView
                key={block.id}
                block={block}
                showcases={showcases}
                selectedTab={compactHome ? homeDemoTab : undefined}
                onSelect={setHomeDemoTab}
              />
            );

          case "services-catalog":
            return (
              <ServicesCatalogBlockView
                key={block.id}
                block={block}
                services={services}
                compactHome={compactHome}
              />
            );

          case "pricing-table":
            return (
              <PricingTableBlockView
                key={block.id}
                block={block}
                services={services}
              />
            );

          case "steps": {
            const list =
              block.steps.length > 0
                ? block.steps
                : t.steps.map((s) => ({ title: s.title, description: s.desc }));
            return (
              <section key={block.id} className="space-y-6">
                <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
                  {block.heading || t.howItWorks}
                </h2>
                <div
                  className={`grid gap-4 sm:grid-cols-2 ${
                    block.columns === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"
                  }`}
                >
                  {list.map((s, idx) => (
                    <div
                      key={s.title}
                      className="tactile-card space-y-2.5 p-6"
                    >
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-accent-soft)] font-display text-xs font-extrabold text-[var(--color-accent)]">
                        {idx + 1}
                      </span>
                      <div className="font-display text-base font-extrabold text-[var(--color-ink)]">
                        {s.title}
                      </div>
                      <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                        {s.description}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          case "privacy-trust":
            return (
              <Link
                key={block.id}
                href={l(block.href || "/konfidentsiynist")}
                className="group flex items-start justify-between gap-4 rounded-3xl border border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] p-6 text-sm text-[var(--color-ink-2)] transition hover:border-[var(--color-sage-ink)]"
              >
                <div className="flex items-start gap-3.5">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-sage-ink)]" />
                  <div className="space-y-1">
                    <strong className="font-display block text-base font-extrabold text-[var(--color-ink)]">
                      {block.title}
                    </strong>
                    <p className="leading-relaxed">{block.text}</p>
                  </div>
                </div>
                <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[var(--color-sage-ink)] transition-transform group-hover:translate-x-1" />
              </Link>
            );

          case "reviews":
            if (!block.reviews.length) return null;
            return (
              <section key={block.id} className="space-y-6">
                <div className="space-y-1.5">
                  {block.eyebrow && (
                    <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-accent)]">
                      {block.eyebrow}
                    </span>
                  )}
                  <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
                    {block.heading ||
                      (isUk
                        ? "Відгуки про VideoVitannya"
                        : "Отзывы о VideoVitannya")}
                  </h2>
                </div>
                <div className={compactHome ? "grid gap-5 md:grid-cols-2 lg:grid-cols-3" : "grid gap-5 md:grid-cols-2 lg:grid-cols-4"}>
                  {block.reviews.map((rev) => (
                    <ReviewCard key={rev.id} rev={rev} />
                  ))}
                </div>
              </section>
            );

          case "faq":
            return <FaqBlockView key={block.id} block={block} />;

          case "text":
            return (
              <section
                key={block.id}
                className="tactile-card space-y-4 p-6 sm:p-9"
              >
                {block.heading && (
                  <h2 className="font-display text-xl font-extrabold text-[var(--color-ink)] sm:text-2xl">
                    {block.heading}
                  </h2>
                )}
                {block.contentHtml && (
                  <div
                    className={PROSE_CLASS}
                    dangerouslySetInnerHTML={{ __html: block.contentHtml }}
                  />
                )}
                {block.showCookieSettingsButton && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => openCookieSettings()}
                      className="btn-secondary px-4 py-2 text-xs"
                    >
                      {isUk ? "Налаштування cookies" : "Настройки cookies"}
                    </button>
                  </div>
                )}
              </section>
            );

          case "blog-grid": {
            const list = articles.slice(0, block.limit);
            if (!list.length) return null;
            return (
              <section key={block.id} className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
                    {block.heading ||
                      (isUk
                        ? "Трохи натхнення для теплих слів"
                        : "Полезное из блога")}
                  </h2>
                  <Link
                    href={l("/blog")}
                    className="btn-secondary px-4 py-2 text-xs"
                  >
                    {block.viewAllLabel ||
                      (isUk ? "Усі матеріали" : "Все статьи")}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <ArticleCards articles={list} />
              </section>
            );
          }

          case "cta": {
            const href = block.buttonHref.startsWith("#")
              ? block.buttonHref
              : block.buttonHref.startsWith("http")
                ? block.buttonHref
                : l(block.buttonHref);
            return (
              <section
                key={block.id}
                className="space-y-4 rounded-[32px] border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-8 text-center sm:p-12"
              >
                <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-4xl">
                  {block.heading}
                </h2>
                {block.subtitle && (
                  <p className="mx-auto max-w-xl text-base text-[var(--color-ink-2)]">
                    {block.subtitle}
                  </p>
                )}
                <div className="pt-2">
                  <a href={href} className="btn-primary px-7 py-3.5 text-sm">
                    {block.buttonLabel}
                    <ArrowRight className="h-4 w-4" />
                  </a>
                </div>
              </section>
            );
          }

          case "banner":
            return <BannerBlockView key={block.id} block={block} />;

          case "features": {
            if (!block.items.length) return null;
            const colClass =
              block.columns === 2
                ? "sm:grid-cols-2"
                : block.columns === 4
                  ? "sm:grid-cols-2 lg:grid-cols-4"
                  : "sm:grid-cols-2 lg:grid-cols-3";
            return (
              <section
                key={block.id}
                className={`space-y-6 ${resolveSpacingClass(block.spacing)}`}
              >
                {block.heading && (
                  <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
                    {block.heading}
                  </h2>
                )}
                {block.style === "list" ? (
                  <ul className="space-y-4">
                    {block.items.map((it) => (
                      <li key={it.title} className="flex items-start gap-4">
                        {it.imageUrl ? (
                          <img
                            src={it.imageUrl}
                            alt={it.title}
                            className="h-12 w-12 shrink-0 rounded-xl object-cover"
                          />
                        ) : (
                          <BlockIcon name={it.icon} color={it.iconColor} size={24} />
                        )}
                        <div className="space-y-1">
                          <div className="font-display text-base font-extrabold text-[var(--color-ink)]">
                            {it.title}
                          </div>
                          {it.description && (
                            <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                              {it.description}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className={`grid gap-5 ${colClass}`}>
                    {block.items.map((it) => (
                      <div
                        key={it.title}
                        className={`space-y-3 ${
                          block.useBackground ? "tactile-card p-6" : ""
                        }`}
                      >
                        {it.imageUrl ? (
                          <img
                            src={it.imageUrl}
                            alt={it.title}
                            className="aspect-[4/3] w-full rounded-xl object-cover"
                          />
                        ) : (
                          <BlockIcon name={it.icon} color={it.iconColor} size={28} />
                        )}
                        <div className="font-display text-base font-extrabold text-[var(--color-ink)]">
                          {it.title}
                        </div>
                        {block.style === "cards" && it.description && (
                          <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                            {it.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          }

          case "icon-list": {
            if (!block.items.length) return null;
            return (
              <section
                key={block.id}
                className={`space-y-4 ${resolveSpacingClass(block.spacing)}`}
              >
                {block.heading && (
                  <h2 className="font-display text-xl font-extrabold text-[var(--color-ink)] sm:text-2xl">
                    {block.heading}
                  </h2>
                )}
                <div
                  className={
                    block.useBackground ? "tactile-card p-6" : ""
                  }
                >
                  <ul
                    className={
                      block.columns === 2
                        ? "grid gap-x-8 gap-y-3 sm:grid-cols-2"
                        : "flex flex-col gap-3"
                    }
                  >
                    {block.items.map((it) => (
                      <li
                        key={it.text}
                        className="flex items-center gap-3 text-sm text-[var(--color-ink)]"
                      >
                        {it.icon ? (
                          <BlockIcon name={it.icon} color={it.iconColor} size={18} />
                        ) : (
                          <CheckCircle2 className="h-[18px] w-[18px] shrink-0 text-[var(--color-sage-ink)]" />
                        )}
                        <span>{it.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            );
          }

          case "logos": {
            if (!block.items.length) return null;
            return (
              <section
                key={block.id}
                className={`space-y-4 ${resolveSpacingClass(block.spacing)}`}
              >
                {block.heading && (
                  <h2 className="text-center text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
                    {block.heading}
                  </h2>
                )}
                <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-6">
                  {block.items.map((it) => {
                    const img = (
                      <img
                        src={it.logoUrl}
                        alt={it.label || ""}
                        title={it.label}
                        className={`h-10 w-auto max-w-[160px] object-contain transition ${
                          block.grayscale
                            ? "opacity-70 grayscale hover:opacity-100 hover:grayscale-0"
                            : ""
                        }`}
                      />
                    );
                    return it.url ? (
                      <a
                        key={it.logoUrl}
                        href={it.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {img}
                      </a>
                    ) : (
                      <span key={it.logoUrl}>{img}</span>
                    );
                  })}
                </div>
              </section>
            );
          }

          case "stats": {
            if (!block.items.length) return null;
            return (
              <section
                key={block.id}
                className={`space-y-6 ${resolveSpacingClass(block.spacing)}`}
              >
                {block.heading && (
                  <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
                    {block.heading}
                  </h2>
                )}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {block.items.map((it) => (
                    <div
                      key={`${it.value}-${it.label}`}
                      className="tactile-card p-6 text-center"
                    >
                      <div className="font-display text-3xl font-extrabold text-[var(--color-accent)] sm:text-4xl">
                        {it.value}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-[var(--color-ink)]">
                        {it.label}
                      </div>
                      {it.description && (
                        <div className="mt-1 text-xs text-[var(--color-muted)]">
                          {it.description}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          case "text-image":
            return (
              <section
                key={block.id}
                className={`grid items-center gap-8 lg:grid-cols-2 ${resolveSpacingClass(block.spacing)}`}
              >
                <div
                  className={`space-y-4 ${
                    block.imagePosition === "left" ? "lg:order-2" : ""
                  }`}
                >
                  {block.heading && (
                    <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
                      {block.heading}
                    </h2>
                  )}
                  {block.contentHtml && (
                    <div
                      className={PROSE_CLASS}
                      dangerouslySetInnerHTML={{ __html: block.contentHtml }}
                    />
                  )}
                  {block.ctaLabel && block.ctaUrl && (
                    <a
                      href={resolveHref(l, block.ctaUrl)}
                      className="btn-primary px-6 py-3 text-sm"
                    >
                      {block.ctaLabel}
                      <ArrowRight className="h-4 w-4" />
                    </a>
                  )}
                </div>
                {block.imageUrl && (
                  <div
                    className={`overflow-hidden rounded-3xl border border-[var(--color-rule)] bg-[var(--color-surface)] p-2 shadow-[var(--shadow-card)] ${
                      block.imagePosition === "left" ? "lg:order-1" : ""
                    }`}
                  >
                    <img
                      src={block.imageUrl}
                      alt={block.heading || ""}
                      className="aspect-[4/3] w-full rounded-2xl object-cover"
                    />
                  </div>
                )}
              </section>
            );

          case "video": {
            if (!block.embedUrl && !block.fileUrl) return null;
            const aspect =
              block.aspectRatio === "4:3"
                ? "aspect-[4/3]"
                : block.aspectRatio === "1:1"
                  ? "aspect-square"
                  : "aspect-video";
            return (
              <section
                key={block.id}
                className={`mx-auto max-w-4xl space-y-4 ${resolveSpacingClass(block.spacing)}`}
              >
                {block.heading && (
                  <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
                    {block.heading}
                  </h2>
                )}
                <div
                  className={`relative w-full overflow-hidden rounded-3xl border border-[var(--color-rule)] bg-[var(--color-ink)] shadow-[var(--shadow-card)] ${aspect}`}
                >
                  {block.fileUrl ? (
                    <DemoVideo
                      src={block.fileUrl}
                      controls
                      playsInline
                      deferUntilVisible
                      autoPlay={block.autoplay}
                      muted={block.autoplay}
                      className="absolute inset-0 h-full w-full object-contain"
                    />
                  ) : (
                    <iframe
                      src={`${block.embedUrl}${
                        block.autoplay
                          ? `${block.embedUrl?.includes("?") ? "&" : "?"}autoplay=1&mute=1`
                          : ""
                      }`}
                      title={block.heading || "Video"}
                      allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
                      allowFullScreen
                      loading="lazy"
                      className="absolute inset-0 h-full w-full border-0"
                    />
                  )}
                </div>
                {block.caption && (
                  <p className="text-xs text-[var(--color-muted)]">{block.caption}</p>
                )}
              </section>
            );
          }

          case "manifesto": {
            const bgClass =
              block.background === "primary"
                ? "border-[var(--color-butter-border)] bg-[var(--color-butter-bg)]"
                : block.background === "default"
                  ? "border-[var(--color-rule)] bg-[var(--color-surface)]"
                  : "border-[var(--color-rule)] bg-[var(--color-paper-2)]";
            return (
              <section
                key={block.id}
                className={resolveSpacingClass(block.spacing)}
              >
                <div
                  className={`space-y-4 rounded-[32px] border p-7 sm:p-12 ${bgClass} ${
                    block.alignment === "center" ? "text-center" : ""
                  }`}
                >
                  <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-4xl">
                    {block.heading}
                  </h2>
                  {block.contentHtml && (
                    <div
                      className={`${PROSE_CLASS} ${
                        block.alignment === "center" ? "mx-auto max-w-2xl" : "max-w-3xl"
                      }`}
                      dangerouslySetInnerHTML={{ __html: block.contentHtml }}
                    />
                  )}
                </div>
              </section>
            );
          }

          case "pricing-cards": {
            if (!block.items.length) return null;
            return (
              <section
                key={block.id}
                className={`space-y-6 ${resolveSpacingClass(block.spacing)}`}
              >
                {(block.heading || block.subheading) && (
                  <div className="space-y-1.5">
                    {block.heading && (
                      <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
                        {block.heading}
                      </h2>
                    )}
                    {block.subheading && (
                      <p className="text-sm text-[var(--color-ink-2)]">{block.subheading}</p>
                    )}
                  </div>
                )}
                <div
                  className={`grid gap-5 ${
                    block.items.length >= 3 ? "lg:grid-cols-3" : "sm:grid-cols-2"
                  }`}
                >
                  {block.items.map((plan) => (
                    <div
                      key={plan.name}
                      className={`tactile-card flex flex-col justify-between p-6 ${
                        plan.highlighted
                          ? "border-[var(--color-accent)] bg-[var(--color-butter-bg)]/45 ring-1 ring-[var(--color-accent)]/25"
                          : ""
                      }`}
                    >
                      <div className="space-y-4">
                        <div>
                          <div className="font-display text-lg font-extrabold text-[var(--color-ink)]">
                            {plan.name}
                          </div>
                          {plan.description && (
                            <p className="mt-1 text-xs text-[var(--color-ink-2)]">
                              {plan.description}
                            </p>
                          )}
                        </div>
                        <div className="flex items-baseline gap-2">
                          <span className="font-display text-3xl font-extrabold text-[var(--color-ink)]">
                            {plan.price}
                          </span>
                          {plan.period && (
                            <span className="text-xs text-[var(--color-muted)]">
                              {plan.period}
                            </span>
                          )}
                        </div>
                        <ul className="space-y-2 text-sm">
                          {plan.features.map((f) => (
                            <li
                              key={f.text}
                              className={`flex items-start gap-2 ${
                                f.included ? "text-[var(--color-ink)]" : "text-[var(--color-muted)]"
                              }`}
                            >
                              {f.included ? (
                                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-sage-ink)]" />
                              ) : (
                                <Minus className="mt-0.5 h-4 w-4 shrink-0" />
                              )}
                              <span>{f.text}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <a
                        href={resolveHref(l, plan.ctaUrl)}
                        className={`mt-6 px-5 py-3 text-sm ${
                          plan.highlighted ? "btn-primary" : "btn-secondary"
                        }`}
                      >
                        {plan.ctaLabel}
                        <ArrowRight className="h-4 w-4" />
                      </a>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          case "payment-logos": {
            if (!block.items.length) return null;
            const labelFor = (preset: string, custom: string) =>
              custom ||
              (
                {
                  "plata-by-mono": "Plata by mono",
                  visa: "Visa",
                  mastercard: "Mastercard",
                  "apple-pay": "Apple Pay",
                  "google-pay": "Google Pay",
                  monobank: "monobank",
                  privat24: "Privat24",
                } as Record<string, string>
              )[preset] ||
              preset;
            return (
              <section
                key={block.id}
                className={`space-y-3 ${resolveSpacingClass(block.spacing)}`}
              >
                {block.heading && (
                  <div
                    className={`text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)] ${
                      block.align === "center"
                        ? "text-center"
                        : block.align === "right"
                          ? "text-right"
                          : ""
                    }`}
                  >
                    {block.heading}
                  </div>
                )}
                <div
                  className={`flex flex-wrap gap-2.5 ${
                    block.align === "center"
                      ? "justify-center"
                      : block.align === "right"
                        ? "justify-end"
                        : ""
                  }`}
                >
                  {block.items.map((it, idx) => (
                    <span
                      key={`${it.preset}-${idx}`}
                      className="inline-flex items-center rounded-full border border-[var(--color-rule)] bg-[var(--color-surface)] px-4 py-2 text-xs font-semibold text-[var(--color-ink)]"
                    >
                      {labelFor(it.preset, it.label)}
                    </span>
                  ))}
                </div>
              </section>
            );
          }

          case "spacer":
            return (
              <div
                key={block.id}
                className={
                  block.size === "sm"
                    ? "h-4"
                    : block.size === "lg"
                      ? "h-14"
                      : "h-8"
                }
              />
            );
        }
      })}
    </div>
  );
}

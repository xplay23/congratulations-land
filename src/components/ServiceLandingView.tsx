"use client";

import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Layers,
  Play,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { usePricing } from "@/components/PricingContext";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ArticleCards } from "@/components/ArticleCards";
import { RenderBlocks } from "@/components/RenderBlocks";
import { PhotoAnimationShowcase } from "@/components/PhotoAnimationShowcase";
import { StorybookShowcaseReader } from "@/components/StorybookShowcaseReader";
import { VideoShowcasePlayer } from "@/components/VideoShowcasePlayer";
import {
  IconDeliverySend,
  IconForAdults,
  IconForKids,
  IconLivingPhoto,
  IconOneTimePay,
  IconPreviewEye,
  IconPriceTag,
  IconPrivacyShield,
  IconStepDetails,
  IconStepPay,
  IconStepPreview,
  IconStepReceive,
  IconStorybook,
  IconVideoGift,
} from "@/components/TactileIcons";
import type {
  CmsBlogPostItem,
  CmsServiceItem,
  CmsServiceSection,
  CmsServiceVariationItem,
  CmsShowcasesBundle,
  PhotoAnimationDemo,
} from "@/lib/cms-content";

const STORYBOOK_STYLES = [
  { ru: "Акварель", uk: "Акварель", src: "/samples/style_watercolor.jpg" },
  { ru: "Гуашь и карандаш", uk: "Гуаш і олівець", src: "/samples/style_pencil.jpg" },
  { ru: "Книжная сказка", uk: "Книжкова казка", src: "/samples/style_folk.jpg" },
  { ru: "2D-мультфильм", uk: "2D-мультфільм", src: "/samples/style_2d.jpg" },
  { ru: "3D-анимация", uk: "3D-анімація", src: "/samples/style_3d.jpg" },
  { ru: "Пластилин", uk: "Пластилін", src: "/samples/style_clay.jpg" },
];

const STORYBOOK_LAYOUTS = [
  {
    ruTitle: "Классическая книга",
    ukTitle: "Класична книга",
    ruDesc: "Иллюстрация и текст оформлены с акварельными виньетками — удобно читать и печатать.",
    ukDesc: "Ілюстрація й текст оформлені з акварельними віньєтками — зручно читати й друкувати.",
    src: "/samples/layout_classic.jpg",
  },
  {
    ruTitle: "Панорамный разворот",
    ukTitle: "Панорамний розворот",
    ruDesc: "Большие цельные иллюстрации во всю ширину страницы с аккуратным блоком текста.",
    ukDesc: "Великі цілісні ілюстрації на всю ширину сторінки з охайним блоком тексту.",
    src: "/samples/layout_panorama.jpg",
  },
];

const FALLBACK_PHOTO_DEMOS: PhotoAnimationDemo[] = [
  {
    id: "fallback-family",
    title: "Семейный портрет",
    videoUrl: "/samples/photo-animation/8317785.mp4",
    posterUrl: "/samples/photo-animation/8317785.webp",
    originalPhotoUrl: "",
    sourceName: "",
    featuredOnHome: true,
    note: "Мягкие улыбки и естественное движение взгляда.",
  },
  {
    id: "fallback-winter",
    title: "Зимний портрет пары",
    videoUrl: "/samples/photo-animation/6712046.mp4",
    posterUrl: "/samples/photo-animation/6712046.webp",
    originalPhotoUrl: "",
    sourceName: "",
    featuredOnHome: true,
    note: "Плавное оживление тёплого портрета.",
  },
  {
    id: "fallback-archive",
    title: "Архивный снимок",
    videoUrl: "/samples/photo-animation/10954877.mp4",
    posterUrl: "/samples/photo-animation/10954877.webp",
    originalPhotoUrl: "",
    sourceName: "",
    featuredOnHome: true,
    note: "Бережно оживляет старые семейные фотографии.",
  },
];

function StepIcon({ index }: { index: number }) {
  if (index === 0) return <IconStepDetails className="h-12 w-12 shrink-0" />;
  if (index === 1) return <IconStepPreview className="h-12 w-12 shrink-0" />;
  if (index === 2) return <IconStepPay className="h-12 w-12 shrink-0" />;
  return <IconStepReceive className="h-12 w-12 shrink-0" />;
}

function FeatureIcon({ index }: { index: number }) {
  if (index === 0) return <IconPreviewEye className="h-10 w-10 shrink-0" />;
  if (index === 1) return <IconPrivacyShield className="h-10 w-10 shrink-0" />;
  return <IconDeliverySend className="h-10 w-10 shrink-0" />;
}

function AudienceCardIcon({ title, index }: { title: string; index: number }) {
  const lower = title.toLowerCase();
  if (/взросл|доросл|коллег|друз/.test(lower)) {
    return <IconForAdults className="h-12 w-12 shrink-0" />;
  }
  if (/дет|дит|ребён|ребен|малыш/.test(lower)) {
    return <IconForKids className="h-12 w-12 shrink-0" />;
  }
  if (/сказк|казк|книг|стил|верст/.test(lower)) {
    return <IconStorybook className="h-12 w-12 shrink-0" />;
  }
  if (/фото|архив|портрет/.test(lower)) {
    return <IconLivingPhoto className="h-12 w-12 shrink-0" />;
  }
  if (/видео|відео|никола|микола/.test(lower)) {
    return <IconVideoGift className="h-12 w-12 shrink-0" />;
  }
  return index % 2 === 0 ? (
    <IconForKids className="h-12 w-12 shrink-0" />
  ) : (
    <IconForAdults className="h-12 w-12 shrink-0" />
  );
}

type SectionCluster =
  | { kind: "steps"; section: CmsServiceSection }
  | { kind: "pricing"; section: CmsServiceSection }
  | { kind: "stories"; sections: CmsServiceSection[] };

function groupServiceSections(sections: CmsServiceSection[]): SectionCluster[] {
  const clusters: SectionCluster[] = [];
  for (const section of sections) {
    if (section.steps && section.steps.length > 0) {
      clusters.push({ kind: "steps", section });
      continue;
    }
    if (section.includePriceNote || section.priceLink) {
      clusters.push({ kind: "pricing", section });
      continue;
    }
    const prev = clusters[clusters.length - 1];
    if (prev && prev.kind === "stories") {
      prev.sections.push(section);
    } else {
      clusters.push({ kind: "stories", sections: [section] });
    }
  }
  return clusters;
}

export function ServiceLandingView({
  item,
  allServices = [],
  variations = [],
  showcases,
  relatedItems = [],
  articles = [],
}: {
  item: CmsServiceItem;
  allServices?: CmsServiceItem[];
  variations?: CmsServiceVariationItem[];
  showcases?: CmsShowcasesBundle;
  relatedItems?: CmsServiceItem[];
  articles?: CmsBlogPostItem[];
}) {
  const { lang, l } = useLanguage();
  const { pricing, getStorybookPrice, getServicePrice } = usePricing();
  const isUk = lang === "uk";

  const svcKey = item.serviceKey !== "custom" ? item.serviceKey : undefined;
  const rawPhotoAnimations = svcKey === "photo_animation" ? showcases?.photoAnimations : undefined;
  const photoAnimations =
    svcKey === "photo_animation"
      ? rawPhotoAnimations && rawPhotoAnimations.length > 0
        ? rawPhotoAnimations
        : FALLBACK_PHOTO_DEMOS
      : undefined;
  const hasPhotoDemos = Boolean(photoAnimations?.length);
  const svcConfig = svcKey ? pricing.services[svcKey] : undefined;
  const isLiveOrderable = Boolean(
    item.ctaOrderUrl &&
      item.status === "active" &&
      (svcConfig ? svcConfig.enabled && !svcConfig.comingSoon : true)
  );
  const priceUah =
    svcKey
      ? getServicePrice(
          svcKey,
          svcKey === "storybook" ? { pageCount: 6 } : undefined
        )
      : item.basePriceUah > 0
        ? item.basePriceUah
        : null;
  const sbLongPrice = getStorybookPrice(8);

  const heroAmbientVideo =
    svcKey === "video"
      ? (showcases?.videos.find((v) => v.lang === lang)?.videoUrl ||
          (isUk ? "/samples/demo_video_uk.mp4" : "/samples/demo_video_ru.mp4"))
      : svcKey === "photo_animation"
        ? (photoAnimations?.[0]?.videoUrl || "/samples/photo-animation/8317785.mp4")
        : undefined;

  const featuredBook =
    svcKey === "storybook"
      ? (showcases?.storybooks.find((b) => b.lang === lang) ?? showcases?.storybooks[0])
      : undefined;

  const sectionClusters = groupServiceSections(item.sections);

  const priceDisplay =
    isLiveOrderable && priceUah !== null && priceUah > 0
      ? svcKey === "storybook"
        ? isUk
          ? `від ${priceUah} ₴`
          : `от ${priceUah} ₴`
        : `${priceUah} ₴`
      : null;

  return (
    <div className="space-y-14 pb-2 sm:space-y-16">
      <div>
        <Breadcrumbs items={[{ label: item.label }]} />

        {/* ================================================================ */}
        {/* EXPRESSIVE FULL-WIDTH HERO (CINEMA STAGE OR BOOK-DESK STAGE)     */}
        {/* ================================================================ */}
        {svcKey === "storybook" ? (
          <section className="relative overflow-hidden rounded-[32px] border border-[var(--color-butter-border)] bg-[var(--color-butter-bg)] px-6 pb-10 pt-10 sm:px-12 sm:pb-12 sm:pt-14">
            <div className="mx-auto max-w-3xl text-center">
              <div className="inline-flex flex-wrap items-center justify-center gap-2">
                {item.badge && (
                  <span className="rounded-full bg-[var(--color-surface)] px-4 py-1.5 text-xs font-semibold text-[var(--color-butter-ink)] shadow-xs">
                    {item.badge}
                  </span>
                )}
                {priceDisplay && (
                  <span className="rounded-full bg-[var(--color-ink)] px-4 py-1.5 text-xs font-bold text-[var(--color-surface)]">
                    {priceDisplay} · {isUk ? `8 стор. — ${sbLongPrice} ₴` : `8 стр. — ${sbLongPrice} ₴`}
                  </span>
                )}
              </div>

              <h1 className="font-display mt-5 text-3xl font-extrabold leading-[1.08] text-[var(--color-ink)] sm:text-5xl lg:text-[3.25rem]">
                {item.h1}
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[var(--color-ink-2)] sm:text-lg">
                {item.intro}
              </p>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                {isLiveOrderable && item.ctaOrderUrl && (
                  <Link href={l(item.ctaOrderUrl)} className="btn-primary px-7 py-3.5 text-sm sm:text-base">
                    {isUk ? "Зібрати казку" : "Собрать сказку"}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )}
                <a href="#demo" className="btn-secondary px-6 py-3.5 text-sm sm:text-base">
                  {isUk ? "Погортати приклад" : "Полистать пример"}
                </a>
              </div>
              {item.heroFootnote && (
                <p className="mt-4 text-xs text-[var(--color-butter-ink)]">{item.heroFootnote}</p>
              )}
            </div>

            {/* Tactile 3-page fanned book spread across the full width */}
            <div className="mx-auto mt-10 grid max-w-4xl grid-cols-3 items-end gap-3 sm:gap-5">
              <figure className="-rotate-2 overflow-hidden rounded-2xl border-2 border-[var(--color-surface)] bg-[var(--color-surface)] shadow-[var(--shadow-card)] transition duration-300 hover:rotate-0">
                <img
                  src={featuredBook?.pages[0]?.image || "/samples/storybooks/ru/page_1.jpg"}
                  alt={isUk ? "Ілюстрована сторінка казки" : "Иллюстрированная страница сказки"}
                  className="aspect-[4/5] w-full object-cover"
                />
              </figure>
              <figure className="z-10 -translate-y-2 overflow-hidden rounded-2xl border-2 border-[var(--color-surface)] bg-[var(--color-surface)] shadow-[var(--shadow-card-hover)] transition duration-300 hover:-translate-y-3">
                <img
                  src={featuredBook?.coverImage || item.coverImageUrl}
                  alt={item.label}
                  className="aspect-[4/5] w-full object-cover"
                />
              </figure>
              <figure className="rotate-2 overflow-hidden rounded-2xl border-2 border-[var(--color-surface)] bg-[var(--color-surface)] shadow-[var(--shadow-card)] transition duration-300 hover:rotate-0">
                <img
                  src={featuredBook?.pages[1]?.image || "/samples/storybooks/ru/page_2.jpg"}
                  alt={isUk ? "Розворот іменної казки" : "Разворот именной сказки"}
                  className="aspect-[4/5] w-full object-cover"
                />
              </figure>
            </div>
          </section>
        ) : (
          /* Full-Bleed Cinema Hero with ambient looping video or full-bleed artwork */
          <section className="relative flex min-h-[480px] flex-col justify-between overflow-hidden rounded-[32px] border border-[var(--color-rule)] bg-[#1f1814] p-6 shadow-[var(--shadow-card-hover)] sm:min-h-[540px] sm:p-10 lg:min-h-[580px] lg:p-14">
            {/* Full-bleed living video or image layer */}
            {heroAmbientVideo ? (
              <video
                src={heroAmbientVideo}
                poster={item.coverImageUrl}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
              />
            ) : (
              <img
                src={item.coverImageUrl}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
              />
            )}

            {/* Art-directed warm cinematic veil for razor-sharp readability */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1a130f]/92 via-[#1a130f]/58 to-[#1a130f]/25 lg:bg-gradient-to-r lg:from-[#1a130f]/92 lg:via-[#1a130f]/60 lg:to-[#1a130f]/12"
            />

            {/* Top row: format & price pills */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {item.badge && (
                  <span className="rounded-full bg-[#fffdf9]/92 px-4 py-1.5 text-xs font-semibold text-[#241d18] shadow-xs">
                    {item.badge}
                  </span>
                )}
                {priceDisplay && (
                  <span className="rounded-full bg-[var(--color-accent)] px-4 py-1.5 text-xs font-bold text-[#fffdf9] shadow-xs">
                    {priceDisplay}
                  </span>
                )}
              </div>

              {isLiveOrderable && (
                <span className="hidden rounded-full bg-[#1a130f]/60 px-3.5 py-1.5 text-xs font-medium text-[#faf6ee] backdrop-blur-xs sm:inline-flex">
                  {isUk ? "Прев’ю до оплати · без підписок" : "Превью до оплаты · без подписок"}
                </span>
              )}
            </div>

            {/* Bottom-left editorial copy + CTAs */}
            <div className="relative z-10 mt-16 max-w-2xl space-y-5 sm:mt-20">
              <h1 className="font-display text-3xl font-extrabold leading-[1.06] text-[#fffdf9] sm:text-5xl lg:text-[3.35rem]">
                {item.h1}
              </h1>

              <p className="max-w-[52ch] text-base leading-relaxed text-[#f5efe6] sm:text-lg">
                {item.intro}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {isLiveOrderable && item.ctaOrderUrl ? (
                  <>
                    <Link
                      href={l(item.ctaOrderUrl)}
                      className="btn-primary px-7 py-3.5 text-sm sm:text-base"
                    >
                      {svcKey === "video"
                        ? isUk
                          ? "Створити відео"
                          : "Создать видео"
                        : svcKey === "photo_animation"
                          ? isUk
                            ? "Оживити фото"
                            : "Оживить фото"
                          : isUk
                            ? "Створити подарунок"
                            : "Создать подарок"}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    {(item.showcaseKind !== "none" || hasPhotoDemos) && (
                      <a
                        href="#demo"
                        className="inline-flex items-center justify-center gap-2 rounded-full bg-[#fffdf9] px-6 py-3.5 text-sm font-semibold text-[#241d18] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#faf6ee] sm:text-base"
                      >
                        <Play className="h-4 w-4 fill-current text-[var(--color-accent)]" aria-hidden="true" />
                        {svcKey === "video"
                          ? isUk
                            ? "Дивитись зі звуком"
                            : "Смотреть со звуком"
                          : isUk
                            ? "Дивитись приклади"
                            : "Смотреть примеры"}
                      </a>
                    )}
                  </>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-2 rounded-full bg-[#fffdf9]/90 px-5 py-3 text-sm font-semibold text-[#241d18]">
                      <Clock className="h-4 w-4 text-[var(--color-accent)]" />
                      {isUk
                        ? "Формат готується до запуску"
                        : "Формат готовится к запуску"}
                    </span>
                    <Link
                      href={l(
                        item.slug === "multfilm-pro-dytynu"
                          ? "/create/storybook"
                          : "/create/video"
                      )}
                      className="btn-primary px-6 py-3 text-sm"
                    >
                      {item.slug === "multfilm-pro-dytynu"
                        ? isUk
                          ? "Створити іменну казку"
                          : "Собрать именную сказку"
                        : isUk
                          ? "Створити відео від Миколая"
                          : "Создать видео от Николая"}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </>
                )}
              </div>

              {item.heroFootnote && (
                <p className="text-xs text-[#e5dccf]">{item.heroFootnote}</p>
              )}
            </div>
          </section>
        )}

        {/* Airy 3-column Key Highlights Strip (extracted cleanly out of Hero) */}
        {item.features.length > 0 && (
          <ul className="mt-5 grid gap-4 md:grid-cols-3">
            {item.features.slice(0, 3).map((feat, idx) => (
              <li
                key={feat}
                className="flex items-start gap-3.5 rounded-2xl border border-[var(--color-rule-2)] bg-[var(--color-surface)] p-4 sm:p-5"
              >
                <FeatureIcon index={idx} />
                <span className="text-sm font-medium leading-relaxed text-[var(--color-ink)]">
                  {feat}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Visual Styles & Layouts Section specifically for Storybook */}
      {svcKey === "storybook" && (
        <section className="space-y-8">
          <div className="space-y-2">
            <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
              {isUk
                ? "6 художніх стилів і 2 формати верстки"
                : "6 художественных стилей и 2 формата вёрстки"}
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
              {isUk
                ? "Оберіть настрій книги під вік дитини — від ніжної акварелі до об’ємної 3D-анімації."
                : "Выберите настроение книги под возраст ребёнка — от нежной акварели до объёмной 3D-анимации."}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {STORYBOOK_STYLES.map((style) => (
              <figure key={style.src} className="group space-y-2">
                <div className="overflow-hidden rounded-2xl shadow-xs">
                  <img
                    src={style.src}
                    alt={isUk ? style.uk : style.ru}
                    loading="lazy"
                    className="aspect-square w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <figcaption className="text-center text-xs font-semibold text-[var(--color-ink)]">
                  {isUk ? style.uk : style.ru}
                </figcaption>
              </figure>
            ))}
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {STORYBOOK_LAYOUTS.map((layout) => (
              <div key={layout.src} className="tactile-card overflow-hidden p-4 sm:p-5">
                <img
                  src={layout.src}
                  alt={isUk ? layout.ukTitle : layout.ruTitle}
                  loading="lazy"
                  className="aspect-[16/10] w-full rounded-2xl border border-[var(--color-rule-2)] object-cover"
                />
                <h3 className="font-display mt-4 text-lg font-extrabold text-[var(--color-ink)]">
                  {isUk ? layout.ukTitle : layout.ruTitle}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--color-ink-2)]">
                  {isUk ? layout.ukDesc : layout.ruDesc}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Service Variations Picker (shown when > 1 enabled variations exist) */}
      {variations.length > 1 && item.ctaOrderUrl && (
        <section className="space-y-6">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-accent)]">
              <Layers className="h-3.5 w-3.5" />
              {isUk ? "Варіації сюжету" : "Вариации сюжета"}
            </span>
            <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
              {isUk
                ? "Оберіть атмосферу та локацію ролика"
                : "Выберите атмосферу и локацию ролика"}
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {variations.map((v) => {
              const vPrice = v.priceOverrideUah ?? priceUah;
              return (
                <div
                  key={v.variationSlug}
                  className="tactile-card tactile-card-interactive flex flex-col justify-between overflow-hidden"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--color-paper-2)]">
                    <img
                      src={v.posterUrl}
                      alt={v.title}
                      className="h-full w-full object-cover"
                    />
                    {v.shortBadge && (
                      <span className="absolute left-3 top-3 rounded-full bg-[var(--color-surface)]/95 px-3 py-1 text-xs font-semibold text-[var(--color-ink)] shadow-xs">
                        {v.shortBadge}
                      </span>
                    )}
                    {isLiveOrderable && vPrice !== null && vPrice > 0 && (
                      <span className="absolute bottom-3 right-3 rounded-full bg-[var(--color-ink)] px-3 py-1 text-xs font-bold text-[var(--color-surface)]">
                        {vPrice} ₴
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between space-y-4 p-5">
                    <div className="space-y-1.5">
                      <h3 className="font-display text-lg font-extrabold text-[var(--color-ink)]">
                        {v.title}
                      </h3>
                      {v.description && (
                        <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                          {v.description}
                        </p>
                      )}
                    </div>
                    <Link
                      href={l(
                        `${item.ctaOrderUrl || "/create/video"}${
                          (item.ctaOrderUrl || "").includes("?") ? "&" : "?"
                        }variation=${encodeURIComponent(v.variationSlug)}`
                      )}
                      className="btn-primary w-full px-4 py-2.5 text-xs"
                    >
                      {isUk ? "Обрати цей сюжет" : "Выбрать этот сюжет"}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Live Demo Showcase */}
      {!hasPhotoDemos && item.showcaseKind === "storybook" && (
        <section id="demo" className="scroll-mt-24">
          <StorybookShowcaseReader storybooks={showcases?.storybooks} />
        </section>
      )}
      {!hasPhotoDemos && item.showcaseKind === "video" && (
        <section id="demo" className="scroll-mt-24">
          <VideoShowcasePlayer videos={showcases?.videos} />
        </section>
      )}

      {photoAnimations && photoAnimations.length > 0 && (
        <section id="demo" className="scroll-mt-24 space-y-5">
          <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
            {isUk ? "Приклади оживлення фото" : "Примеры оживления фото"}
          </h2>
          <PhotoAnimationShowcase items={photoAnimations} />
        </section>
      )}

      {/* Detailed Content Sections — visually varied (Steps with Icons + 2-col Pastel Stories + Standout Pricing Banner) */}
      {sectionClusters.length > 0 && (
        <div className="space-y-14">
          {sectionClusters.map((cluster, clusterIdx) => {
            if (cluster.kind === "steps") {
              const { section } = cluster;
              return (
                <section key={`${section.title}-${clusterIdx}`} className="space-y-6">
                  <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
                    {section.title}
                  </h2>
                  <ol className="grid gap-5 md:grid-cols-3">
                    {section.steps!.map((stepText, idx) => (
                      <li
                        key={idx}
                        className="tactile-card flex flex-col gap-4 p-6"
                      >
                        <div className="flex items-center justify-between">
                          <StepIcon index={idx} />
                          <span className="font-display rounded-full bg-[var(--color-paper)] px-3 py-1 text-xs font-extrabold text-[var(--color-muted)]">
                            {isUk ? `Крок ${idx + 1}` : `Шаг ${idx + 1}`}
                          </span>
                        </div>
                        <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                          {stepText}
                        </p>
                      </li>
                    ))}
                  </ol>
                </section>
              );
            }

            if (cluster.kind === "pricing") {
              const { section } = cluster;
              return (
                <section
                  key={`${section.title}-${clusterIdx}`}
                  className="overflow-hidden rounded-[30px] border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-6 sm:p-9"
                >
                  <div className="grid gap-6 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:items-center lg:gap-10">
                    <div className="flex items-center gap-4">
                      <IconPriceTag className="h-14 w-14 shrink-0" />
                      <div>
                        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
                          {section.title}
                        </div>
                        {priceDisplay ? (
                          <div className="font-display text-3xl font-extrabold text-[var(--color-ink)] sm:text-4xl">
                            {priceDisplay}
                          </div>
                        ) : (
                          <div className="font-display text-xl font-extrabold text-[var(--color-ink)]">
                            {isUk ? "Скоро" : "Скоро"}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="max-w-[54ch] text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
                        {section.text}
                      </p>
                      <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--color-ink)]">
                        <IconOneTimePay className="h-6 w-6 shrink-0" />
                        <span>
                          {isUk
                            ? "Разова оплата через Plata by mono · без підписок"
                            : "Разовая оплата через Plata by mono · без подписок"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 lg:flex-col lg:items-stretch">
                      {isLiveOrderable && item.ctaOrderUrl && (
                        <Link
                          href={l(item.ctaOrderUrl)}
                          className="btn-primary px-6 py-3 text-sm"
                        >
                          {isUk ? "Замовити зараз" : "Создать подарок"}
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      )}
                      {section.priceLink && (
                        <Link
                          href={l("/tsiny")}
                          className="btn-secondary px-5 py-2.5 text-xs"
                        >
                          {isUk ? "Усі ціни" : "Все цены"}
                        </Link>
                      )}
                    </div>
                  </div>
                </section>
              );
            }

            // Story / Audience sections — rendered as varied tinted pastel cards in a 2-col grid
            const storyTints = [
              "border-[var(--color-butter-border)] bg-[var(--color-butter-bg)]/55",
              "border-[var(--color-sage-border)] bg-[var(--color-sage-bg)]/55",
              "border-[var(--color-sky-border)] bg-[var(--color-sky-bg)]/55",
            ];

            return (
              <section
                key={`stories-${clusterIdx}`}
                className={`grid gap-5 ${
                  cluster.sections.length === 1 ? "grid-cols-1" : "md:grid-cols-2"
                }`}
              >
                {cluster.sections.map((section, idx) => (
                  <article
                    key={section.title}
                    className={`flex flex-col justify-between gap-4 rounded-[28px] border p-6 sm:p-8 ${
                      storyTints[idx % storyTints.length]
                    }`}
                  >
                    <div className="space-y-4">
                      <AudienceCardIcon title={section.title} index={idx} />
                      <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)]">
                        {section.title}
                      </h2>
                      <p className="text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
                        {section.text}
                      </p>
                    </div>
                  </article>
                ))}
              </section>
            );
          })}
        </div>
      )}

      {/* Free Visual Builder Area (FAQ, Reviews, CTA, custom blocks) */}
      {item.extraBlocks.length > 0 && (
        <RenderBlocks
          blocks={item.extraBlocks}
          services={allServices}
          showcases={showcases}
          articles={articles}
        />
      )}

      {/* Related Services */}
      {relatedItems.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
              {isUk
                ? "Інші привітання та подарунки"
                : "Другие подарки"}
            </h2>
            <Link
              href={l("/tsiny")}
              className="btn-secondary px-4 py-2 text-xs"
            >
              {isUk ? "Усі ціни" : "Все цены"}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {relatedItems.map((rel) => {
              const relKey =
                rel.serviceKey !== "custom" ? rel.serviceKey : undefined;
              const relSvc = relKey ? pricing.services[relKey] : undefined;
              const relPrice = relKey
                ? getServicePrice(relKey)
                : rel.basePriceUah > 0
                  ? rel.basePriceUah
                  : null;
              const relOrderable = Boolean(
                rel.ctaOrderUrl &&
                  rel.status === "active" &&
                  (relSvc ? relSvc.enabled && !relSvc.comingSoon : true)
              );

              return (
                <div
                  key={rel.slug}
                  className="tactile-card tactile-card-interactive flex flex-col justify-between overflow-hidden"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--color-paper-2)]">
                    <img
                      src={rel.coverImageUrl}
                      alt={rel.label}
                      className="h-full w-full object-cover"
                    />
                    {rel.status === "active" && relPrice !== null && relPrice > 0 && (
                      <span className="absolute bottom-3 right-3 rounded-full bg-[var(--color-surface)]/95 px-3 py-1 text-xs font-bold text-[var(--color-ink)] shadow-xs">
                        {isUk ? `від ${relPrice} ₴` : `от ${relPrice} ₴`}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between space-y-4 p-5">
                    <div className="space-y-1.5">
                      <h3 className="font-display text-lg font-extrabold text-[var(--color-ink)]">
                        {rel.label}
                      </h3>
                      <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                        {rel.shortDescription}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={l(`/${rel.slug}`)}
                        className="btn-secondary flex-1 px-3 py-2 text-xs"
                      >
                        {isUk ? "Детальніше" : "Подробнее"}
                      </Link>
                      {relOrderable && rel.ctaOrderUrl ? (
                        <Link
                          href={l(rel.ctaOrderUrl)}
                          className="btn-primary flex-1 px-3 py-2 text-xs"
                        >
                          {isUk ? "Замовити" : "Заказать"}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      ) : (
                        <span className="inline-flex flex-1 items-center justify-center rounded-full bg-[var(--color-paper-2)] px-3 py-2 text-xs font-medium text-[var(--color-muted)]">
                          {isUk ? "Скоро" : "Скоро"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Blog Articles — ONLY rendered when relevant posts exist for this service */}
      {articles.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
              {isUk
                ? "Ідеї для вашого привітання"
                : "Полезные статьи по теме"}
            </h2>
            <Link
              href={l("/blog")}
              className="btn-secondary px-4 py-2 text-xs"
            >
              {isUk ? "Усі статті" : "Все статьи"}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <ArticleCards articles={articles} />
        </section>
      )}
    </div>
  );
}

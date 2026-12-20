"use client";

import { DemoVideo } from "@/components/DemoVideo";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Gift,
  Globe,
  Layers,
  ListChecks,
  Play,
  Video,
  Volume2,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { usePricing } from "@/components/PricingContext";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ArticleCards } from "@/components/ArticleCards";
import { RenderBlocks } from "@/components/RenderBlocks";
import { WaveBand } from "@/components/WaveBand";
import { PriceTicket } from "@/components/PriceTicket";
import { SectionIndexEyebrow } from "@/components/SectionIndexEyebrow";
import { RelatedServicesSection } from "@/components/RelatedServicesSection";
import {
  HandUnderline,
  IconBookPhoto,
  IconForAdults,
  IconForKids,
  IconGiftPreview,
  IconPreviewEye,
  IconPrivacyShield,
  IconStepDetails,
  IconStepPay,
  IconStepPreview,
  IconStepReceive,
  IconVideoGift,
  IconVoiceName,
} from "@/components/TactileIcons";
import { DEMO_VIDEOS, type DemoVideoItem } from "@/lib/site-content";
import type {
  CmsBlogPostItem,
  CmsServiceItem,
  CmsServiceSection,
  CmsServiceVariationItem,
  CmsShowcasesBundle,
} from "@/lib/cms-content";
import type { Lang } from "@/lib/types";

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

function renderVideoHeading(h1: string): ReactNode {
  const match = h1.match(/(Святого\s+(?:Николая|Миколая)|Сант[ыи])/i);
  if (!match || match.index === undefined) {
    return h1;
  }
  const before = h1.slice(0, match.index);
  const phrase = match[0];
  const after = h1.slice(match.index + phrase.length);
  return (
    <>
      {before}
      <span className="relative inline-block">
        <span>{phrase}</span>
        <HandUnderline className="pointer-events-none absolute -bottom-2 left-0 h-3 w-full" />
      </span>
      {after}
    </>
  );
}

function HighlightIcon({ index }: { index: number }) {
  if (index === 0) return <IconVoiceName className="h-11 w-11 shrink-0" />;
  if (index === 1) return <IconBookPhoto className="h-11 w-11 shrink-0" />;
  return <IconPreviewEye className="h-11 w-11 shrink-0" />;
}

function StepIcon({ index }: { index: number }) {
  if (index === 0) return <IconStepDetails className="h-14 w-14 shrink-0" />;
  if (index === 1) return <IconStepPreview className="h-14 w-14 shrink-0" />;
  if (index === 2) return <IconStepPay className="h-14 w-14 shrink-0" />;
  return <IconStepReceive className="h-14 w-14 shrink-0" />;
}

function getStepTitle(index: number, isUk: boolean): string {
  const titles = isUk
    ? ["Вкажіть ім’я та привід", "Додайте фото у книгу", "Перевірте прев’ю та скачайте"]
    : ["Укажите имя и похвалу", "Добавьте фото в книгу", "Проверьте превью и скачайте"];
  return titles[index] ?? (isUk ? `Крок ${index + 1}` : `Шаг ${index + 1}`);
}

type LandingDemo = Pick<DemoVideoItem, "id" | "lang" | "recipientName" | "age" | "achievement" | "duration" | "videoUrl" | "posterUrl">;

export interface VideoPresentation {
  background: string;
  poster: string;
  priceOverride: number | null;
  eyebrow: string;
  duration: string;
  demos: LandingDemo[];
  moments: { time: string; title: string; desc: string }[];
  audienceTitle: string;
  tips: string[];
  closingTitle: string;
}

export function VideoServiceLanding({
  item,
  presentation,
  allServices = [],
  variations = [],
  showcases,
  relatedItems = [],
  articles = [],
}: {
  item: Pick<CmsServiceItem, "label" | "h1" | "intro" | "features" | "sections" | "extraBlocks" | "status" | "ctaOrderUrl">;
  presentation?: VideoPresentation;
  allServices?: CmsServiceItem[];
  variations?: CmsServiceVariationItem[];
  showcases?: CmsShowcasesBundle;
  relatedItems?: CmsServiceItem[];
  articles?: CmsBlogPostItem[];
}) {
  const { lang, l } = useLanguage();
  const { pricing, getVideoPrice } = usePricing();
  const isUk = lang === "uk";

  const videos = presentation?.demos ??
    (showcases?.videos?.length ? showcases.videos : DEMO_VIDEOS);
  const [videoLang, setVideoLang] = useState<Lang>(lang);

  useEffect(() => {
    setVideoLang(lang);
  }, [lang]);

  const activeVideo = videos.find((v) => v.lang === videoLang) ?? videos[0];

  const svcConfig = pricing.services.video;
  const isLiveOrderable = Boolean(
    item.ctaOrderUrl &&
      item.status === "active" &&
      (svcConfig ? svcConfig.enabled && !svcConfig.comingSoon : true)
  );
  const videoPrice = presentation?.priceOverride ?? getVideoPrice();
  const orderHref = item.ctaOrderUrl || "/create/video";

  const sectionClusters = groupServiceSections(item.sections);

  return (
    <div className="space-y-20 pb-2 sm:space-y-24">
      {/* ================================================================== */}
      {/* 1. FULL-HERO VIDEO BACKGROUND STAGE + 3-COLUMN HIGHLIGHTS STRIP    */}
      {/* ================================================================== */}
      <section className="pt-1 sm:pt-2">
        <Breadcrumbs items={[{ label: item.label }]} />

        <div className="relative mt-2 flex min-h-[520px] flex-col justify-between overflow-hidden rounded-[32px] border border-[var(--color-sky-border)] bg-[#1f1814] p-6 shadow-[var(--shadow-card-hover)] sm:min-h-[560px] sm:p-10 lg:min-h-[590px] lg:p-12">
          {/* Ambient video */}
          <DemoVideo
            src={presentation?.background ?? "/samples/nicholas_hero_bg.mp4"}
            poster={presentation?.poster ?? "/samples/nicholas_hero_poster.jpg"}
            autoPlay
            muted
            loop
            playsInline
            aria-hidden="true"
            className={presentation
              ? "pointer-events-none absolute inset-0 h-[320px] w-full object-cover object-[85%_center] [mask-image:linear-gradient(black_60%,transparent)] sm:h-[440px] lg:h-full lg:object-center lg:[mask-image:none]"
              : "pointer-events-none absolute inset-0 h-full w-full object-cover object-right lg:object-center"}
          />

          {/* Warm art-directed espresso veil: crisp text on left, bright subject on right */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1c1511]/92 via-[#1c1511]/62 to-[#1c1511]/20 lg:bg-gradient-to-r lg:from-[#1c1511]/92 lg:via-[#1c1511]/62 lg:via-[48%] lg:to-transparent"
          />

          {/* Top bar: editorial index eyebrow + paper PriceTicket */}
          <div className={presentation
            ? "relative z-10 flex flex-col items-start gap-3 pt-32 sm:gap-4 sm:pt-52 lg:pt-0"
            : "relative z-10 flex flex-wrap items-start justify-between gap-4"}>
            <div className="text-[12px] font-bold uppercase leading-relaxed tracking-[0.07em] sm:text-[13px]">
              <span className="font-mono tabular-nums text-[#F2B94B]">01</span>
              <span
                aria-hidden="true"
                className="mx-2 inline-block h-[1.5px] w-3.5 -translate-y-[1px] rounded-full bg-[#FAF6EE]/45 align-middle"
              />
              <span className="text-[#FAF6EE]/92">
                {presentation?.eyebrow ?? (isUk
                  ? "Персональне відео від Святого Миколая"
                  : "Персональное видео от Святого Николая")}
              </span>
            </div>

            {isLiveOrderable && videoPrice > 0 && (
              <PriceTicket
                variant="sky"
                onMedia
                price={`${videoPrice} ₴`}
                details={
                  <>
                    <div className="font-semibold text-[var(--color-ink)]">
                      {isUk ? "Разова оплата" : "Разовая оплата"}
                    </div>
                    <div>{isUk ? "прев’ю зі звуком" : "превью со звуком"}</div>
                  </>
                }
              />
            )}
          </div>

          {/* Bottom-left editorial copy + spec chips + icon CTAs */}
          <div className={`relative z-10 max-w-xl lg:max-w-[34rem] ${presentation ? "mt-5 space-y-3 sm:mt-6 sm:space-y-5" : "mt-12 space-y-5 sm:mt-16"}`}>
            <h1 className={`font-display text-3xl font-extrabold leading-[1.08] text-[#FFFDF9] sm:text-5xl lg:text-[2.85rem] ${presentation ? "text-balance" : ""}`}>
              {renderVideoHeading(item.h1)}
            </h1>

            <p className="max-w-[52ch] text-sm leading-relaxed text-[#F5EFE6] sm:text-base lg:text-[1.0625rem]">
              {item.intro}
            </p>

            {/* Translucent warm spec chips */}
            <div className={`flex flex-wrap gap-2 text-xs font-semibold text-[#FAF6EE] ${presentation ? "max-sm:[&>span:last-child]:hidden" : ""}`}>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFFDF9]/20 bg-[#1c1511]/45 px-3.5 py-1.5 backdrop-blur-xs">
                <Clock className="h-3.5 w-3.5 text-[#F2B94B]" aria-hidden="true" />
                {presentation ? `${presentation.duration} · HD 720p` : (isUk ? "Тривалість ~49 сек · HD 720p" : "Длительность ~49 сек · HD 720p")}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFFDF9]/20 bg-[#1c1511]/45 px-3.5 py-1.5 backdrop-blur-xs">
                <Globe className="h-3.5 w-3.5 text-[#F2B94B]" aria-hidden="true" />
                {isUk ? "Озвучка UA / RU" : "Озвучка RU / UA"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFFDF9]/20 bg-[#1c1511]/45 px-3.5 py-1.5 backdrop-blur-xs">
                <Volume2 className="h-3.5 w-3.5 text-[#F2B94B]" aria-hidden="true" />
                {isUk ? "Прев’ю зі звуком до оплати" : "Превью со звуком до оплаты"}
              </span>
            </div>

            {/* Primary & Secondary CTA pills with icons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {isLiveOrderable ? (
                <>
                  <Link
                    href={l(orderHref)}
                    className="btn-primary px-7 py-3.5 text-sm sm:text-base"
                  >
                    <Video className="h-4 w-4" aria-hidden="true" />
                    {isUk ? "Створити відео" : "Создать видео"}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <a
                    href="#demo"
                    className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[var(--color-surface)] px-6 py-3.5 text-sm font-semibold text-[var(--color-ink)] shadow-md transition hover:-translate-y-0.5 hover:bg-[var(--color-paper)] sm:text-base"
                  >
                    <Play
                      className="h-4 w-4 fill-current text-[var(--color-sky-ink)]"
                      aria-hidden="true"
                    />
                    {isUk ? "Дивитись зі звуком" : "Смотреть со звуком"}
                  </a>
                </>
              ) : (
                <span className="inline-flex items-center gap-2 rounded-full bg-[var(--color-surface)]/95 px-5 py-3 text-sm font-semibold text-[var(--color-ink)]">
                  <Clock className="h-4 w-4 text-[var(--color-accent)]" />
                  {isUk ? "Формат готується до запуску" : "Формат готовится к запуску"}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Airy 3-column Key Highlights Strip with semantic tactile icons */}
        {item.features.length > 0 && (
          <ul className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-3">
            {item.features.slice(0, 3).map((feat, idx) => (
              <li
                key={feat}
                className="flex items-center gap-3.5 rounded-2xl border border-[var(--color-rule-2)] bg-[var(--color-surface)] px-4 py-4 shadow-xs"
              >
                <HighlightIcon index={idx} />
                <span className="text-sm font-medium leading-snug text-[var(--color-ink)]">
                  {feat}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ================================================================== */}
      {/* 2. SERVICE VARIATIONS (ONLY WHEN > 1 ENABLED VARIATIONS EXIST)     */}
      {/* ================================================================== */}
      {variations.length > 1 && item.ctaOrderUrl && (
        <section className="space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.07em] text-[var(--color-sky-ink)]">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              {isUk ? "Варіації сюжету" : "Вариации сюжета"}
            </div>
            <h2 className="font-display text-3xl font-extrabold text-[var(--color-ink)] sm:text-4xl">
              {isUk ? "Сюжет відео" : "Сюжет видео"}
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {variations.map((v) => {
              const vPrice = v.priceOverrideUah ?? videoPrice;
              return (
                <div
                  key={v.variationSlug}
                  className="card-pattern-sky flex flex-col justify-between overflow-hidden rounded-[28px] border border-[var(--color-sky-border)] p-5 transition duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)]"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      {v.shortBadge ? (
                        <span className="rounded-full bg-[var(--color-surface)] px-3 py-1 text-xs font-semibold text-[var(--color-sky-ink)] shadow-xs">
                          {v.shortBadge}
                        </span>
                      ) : (
                        <IconVideoGift className="h-10 w-10 shrink-0" />
                      )}
                      {isLiveOrderable && vPrice > 0 && (
                        <span className="rounded-full bg-[var(--color-surface)] px-3 py-1 text-xs font-bold text-[var(--color-sky-ink)] shadow-xs">
                          {vPrice} ₴
                        </span>
                      )}
                    </div>
                    <div className="overflow-hidden rounded-2xl bg-[var(--color-surface)]">
                      <img
                        src={v.posterUrl}
                        alt={v.title}
                        className="aspect-[16/10] w-full object-cover"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="font-display text-lg font-extrabold text-[var(--color-ink)]">
                        {v.variationSlug === "santa-letter" ? <Link href={l("/santa")} className="hover:underline">{v.title}</Link> : v.title}
                      </h3>
                      {v.description && (
                        <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                          {v.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <Link
                    href={l(
                      `${orderHref}${orderHref.includes("?") ? "&" : "?"}variation=${encodeURIComponent(
                        v.variationSlug
                      )}`
                    )}
                    className="btn-primary mt-5 w-full px-4 py-2.5 text-xs"
                  >
                    <Video className="h-3.5 w-3.5" aria-hidden="true" />
                    {isUk ? "Обрати цей сюжет" : "Выбрать этот сюжет"}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ================================================================== */}
      {/* 3. FULL-BLEED SKY WINTER WAVE BAND — FRAMELESS VIDEO + TIMELINE    */}
      {/* ================================================================== */}
      <WaveBand id="demo" variant="sky" className="space-y-8">
        <div className="space-y-3">
          <SectionIndexEyebrow
            number="02"
            label={
              isUk
                ? "Живий приклад готового відео зі звуком"
                : "Живой пример готового видео со звуком"
            }
            accentClass="text-[var(--color-sky-ink)]"
          />

          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <h2 className="font-display max-w-2xl text-3xl font-extrabold leading-[1.15] text-[var(--color-ink)] sm:text-4xl">
              <IconVideoGift className="mr-2.5 inline-block h-9 w-9 align-[-0.2em] sm:mr-3 sm:h-11 sm:w-11" />
              {isUk
                ? "Послухайте, як у відео звертаються до дитини на ім’я"
                : "Послушайте, как звучит обращение по имени"}
            </h2>

            {videos.length > 1 && (
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {videos.map((v) => {
                  const active = v.lang === activeVideo.lang;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setVideoLang(v.lang)}
                      className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition ${
                        active
                          ? "bg-[var(--color-sky-ink)] text-[var(--color-surface)] shadow-xs"
                          : "bg-[var(--color-surface)]/85 text-[var(--color-ink-2)] hover:bg-[var(--color-surface)] hover:text-[var(--color-ink)]"
                      }`}
                    >
                      {v.lang === "uk"
                        ? `UA · ${v.recipientName}`
                        : `RU · ${v.recipientName}`}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.42fr)_minmax(0,1fr)] lg:items-center lg:gap-12">
          {/* Left: Frameless video player (zero nested boxes) + example data strip */}
          <div className="min-w-0 space-y-4">
            <div className="overflow-hidden rounded-[28px] bg-[#1a1410] shadow-[var(--shadow-card-hover)]">
              <div className="relative aspect-video w-full">
                <DemoVideo
                  key={activeVideo.videoUrl}
                  src={activeVideo.videoUrl}
                  poster={activeVideo.posterUrl}
                  controls
                  playsInline
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-start justify-between gap-2 px-1 text-xs sm:items-center sm:text-sm">
              <div className="flex items-start gap-2 text-[var(--color-ink-2)] sm:items-center">
                <Volume2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-sky-ink)] sm:mt-0" aria-hidden="true" />
                <span>
                  {isUk ? "Дані в цьому прикладі:" : "Данные в этом примере:"}{" "}
                  <strong className="font-semibold text-[var(--color-ink)]">
                    {activeVideo.recipientName}
                  </strong>
                  {activeVideo.age && `, ${activeVideo.age}`} — «{activeVideo.achievement}»
                </span>
              </div>
              <span className="font-mono text-xs font-semibold text-[var(--color-sky-ink)]">
                {activeVideo.duration}
              </span>
            </div>
          </div>

          {/* Right: Tactile inside-the-video timeline + CTA */}
          <div className="space-y-6">
            <ol className="divide-y divide-[var(--color-sky-border)] border-y border-[var(--color-sky-border)]">
              {(presentation?.moments ?? [
                {
                  time: "0:05",
                  title: isUk
                    ? "Лагідне звертання на ім’я"
                    : "Ласковое обращение по имени",
                  desc: isUk
                    ? "Вітається українською або російською так, як дитину чи дорослого звуть удома."
                    : "Здоровается на русском или украинском — так, как получателя зовут дома.",
                },
                {
                  time: "0:18",
                  title: isUk
                    ? "Фото на сторінці Книги добрих справ"
                    : "Фото на странице Книги добрых дел",
                  desc: isUk
                    ? "Відкриває розворот із вашою фотографією, називає ім’я та хвалить за реальний успіх."
                    : "Открывает разворот с вашей фотографией, называет имя и хвалит за реальный успех.",
                },
                {
                  time: "0:39",
                  title: isUk
                    ? "Чарівна коробка й теплі побажання"
                    : "Волшебная коробка и добрые пожелания",
                  desc: isUk
                    ? "У фіналі показує подарунок — зручний момент, щоб одразу вручити свій сюрприз."
                    : "В финале показывает подарок — идеальный момент, чтобы вручить свой сюрприз.",
                },
              ]).map((moment, index) => (
                <li key={moment.time} className="flex items-start gap-3.5 py-4">
                  {index === 0 ? <IconVoiceName className="h-11 w-11 shrink-0" /> :
                    index === 1 ? <IconBookPhoto className="h-11 w-11 shrink-0" /> :
                    <IconGiftPreview className="h-11 w-11 shrink-0" />}
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display rounded-full bg-[var(--color-surface)] px-2 py-0.5 text-[11px] font-extrabold text-[var(--color-sky-ink)]">
                        {moment.time}
                      </span>
                      <span className="font-display text-sm font-extrabold text-[var(--color-ink)]">
                        {moment.title}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--color-ink-2)] sm:text-sm">
                      {moment.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            {isLiveOrderable && (
              <div className="flex flex-wrap items-center gap-3 lg:justify-end">
                <Link href={l(orderHref)} className="btn-primary px-6 py-3.5 text-sm">
                  <Video className="h-4 w-4" aria-hidden="true" />
                  {isUk ? "Створити таке відео" : "Создать такое видео"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </WaveBand>

      {/* ================================================================== */}
      {/* 4. CMS CONTENT SECTIONS (STEPS + PRIVACY, AUDIENCE, PRICING)       */}
      {/* ================================================================== */}
      {sectionClusters.map((cluster, clusterIdx) => {
        const eyebrowNum = String(clusterIdx + 3).padStart(2, "0");

        if (cluster.kind === "steps") {
          const { section } = cluster;
          return (
            <section key={`${section.title}-${clusterIdx}`} className="space-y-8">
              <div className="max-w-2xl space-y-2.5">
                <SectionIndexEyebrow
                  number={eyebrowNum}
                  label={isUk ? "Як це працює" : "Как это работает"}
                  accentClass="text-[var(--color-sky-ink)]"
                />
                <h2 className="font-display text-3xl font-extrabold leading-[1.15] text-[var(--color-ink)] sm:text-4xl">
                  {section.title}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
                  {isUk
                    ? "Заповнення займає 2–3 хвилини, а готовий ролик зі звуком ви перевіряєте до оплати."
                    : "Заполнение занимает 2–3 минуты, а готовый ролик со звуком вы проверяете до оплаты."}
                </p>
              </div>

              <ol className="grid grid-cols-1 gap-5 md:grid-cols-3">
                {section.steps!.map((stepText, idx) => (
                  <li
                    key={idx}
                    className="tactile-card flex flex-col justify-between p-6"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <StepIcon index={idx} />
                        <span className="font-display text-sm font-extrabold text-[var(--color-muted)]">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-extrabold text-[var(--color-ink)]">
                        {getStepTitle(idx, isUk)}
                      </h3>
                      <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                        {stepText}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              {/* Privacy Promise Callout (matches Homepage & DESIGN.md) */}
              <div className="flex flex-col items-start gap-4 rounded-3xl border border-[var(--color-sage-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between sm:p-7">
                <div className="flex items-start gap-4">
                  <IconPrivacyShield className="h-12 w-12 shrink-0" />
                  <div className="space-y-1">
                    <h3 className="font-display text-lg font-extrabold text-[var(--color-ink)]">
                      {isUk
                        ? "Дбайливе ставлення до сімейних фотографій"
                        : "Бережное отношение к семейным фотографиям"}
                    </h3>
                    <p className="max-w-3xl text-sm leading-relaxed text-[var(--color-ink-2)]">
                      {isUk
                        ? "Одразу під час завантаження ми очищаємо EXIF-метадані та геолокацію. Фото використовується лише для вашого відео, ніде не публікується та видаляється із сервера одразу після генерації."
                        : "Сразу при загрузке мы удаляем EXIF-метаданные и геолокацию. Фотография используется только для вашего видео, нигде не публикуется и удаляется с сервера сразу после генерации."}
                    </p>
                  </div>
                </div>
                <Link
                  href={l("/konfidentsiynist")}
                  className="btn-secondary shrink-0 px-4 py-2 text-xs"
                >
                  {isUk ? "Політика приватності" : "Политика приватности"}
                </Link>
              </div>
            </section>
          );
        }

        if (cluster.kind === "pricing") {
          const { section } = cluster;
          return (
            <section
              key={`${section.title}-${clusterIdx}`}
              className="card-pattern-sky overflow-hidden rounded-[32px] border border-[var(--color-sky-border)] p-6 shadow-[var(--shadow-card)] sm:p-10"
            >
              <div className="grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_auto] lg:items-center lg:gap-12">
                <div className="space-y-5">
                  <p className="text-base leading-relaxed text-[var(--color-ink)] sm:text-lg">
                    {section.text}
                  </p>

                  <ul className="space-y-2.5 text-sm font-medium text-[var(--color-ink)]">
                    {[
                      isUk
                        ? "Спочатку дивитесь і слухаєте готове прев’ю ролика до оплати"
                        : "Сначала смотрите и слушаете готовое превью ролика до оплаты",
                      isUk
                        ? "Разова оплата через Plata by mono — без підписок і прив’язки картки"
                        : "Разовая оплата через Plata by mono — без подписок и привязки карты",
                      isUk
                        ? "Чистий HD 720p MP4 без водяного знака — зберігається в замовленні 30 днів"
                        : "Чистый HD 720p MP4 без водяного знака — хранится в заказе 30 дней",
                    ].map((bullet) => (
                      <li key={bullet} className="flex items-start gap-2.5">
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-sky-ink)]"
                          aria-hidden="true"
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex shrink-0 flex-col items-start gap-4 lg:items-end">
                  <SectionIndexEyebrow
                    number={eyebrowNum}
                    label={section.title}
                    accentClass="text-[var(--color-sky-ink)]"
                  />

                  {isLiveOrderable && videoPrice > 0 && (
                    <PriceTicket
                      variant="sky"
                      cutoutBgClass="bg-[var(--color-sky-bg)]"
                      price={`${videoPrice} ₴`}
                      details={
                        <>
                          <div className="font-semibold text-[var(--color-ink)]">
                            {isUk ? "Разова оплата" : "Разовая оплата"}
                          </div>
                          <div>{isUk ? "без підписок" : "без подписок"}</div>
                        </>
                      }
                    />
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-1 lg:justify-end">
                    {isLiveOrderable && (
                      <Link
                        href={l(orderHref)}
                        className="btn-primary px-6 py-3.5 text-sm"
                      >
                        <Video className="h-4 w-4" aria-hidden="true" />
                        {isUk ? "Створити відео" : "Создать видео"}
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    )}
                    {section.priceLink && (
                      <Link
                        href={l("/tsiny")}
                        className="btn-secondary px-5 py-3 text-sm"
                      >
                        <ListChecks
                          className="h-4 w-4 text-[var(--color-sky-ink)]"
                          aria-hidden="true"
                        />
                        {isUk ? "Усі ціни" : "Все цены"}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </section>
          );
        }

        // Audience / Story sections ("Для ребёнка" + "Для взрослых")
        const audienceStyles = [
          {
            cardClass: "card-pattern-butter border-[var(--color-butter-border)]",
            dividerClass: "border-[var(--color-butter-border)]",
            noteClass: "text-[var(--color-butter-ink)]",
            icon: <IconForKids className="h-12 w-12 shrink-0" />,
            tipIcon: <Gift className="h-4 w-4 shrink-0" aria-hidden="true" />,
            tip: presentation?.tips[0] ?? (isUk
              ? "Ідея: підготуйте невеликий подарунок поруч, щоб вручити його одразу після фінальної сцени з коробкою."
              : "Идея: приготовьте небольшой подарок рядом, чтобы вручить его сразу после финальной сцены с коробкой."),
          },
          {
            cardClass: "card-pattern-sage border-[var(--color-sage-border)]",
            dividerClass: "border-[var(--color-sage-border)]",
            noteClass: "text-[var(--color-sage-ink)]",
            icon: <IconForAdults className="h-12 w-12 shrink-0" />,
            tipIcon: <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />,
            tip: presentation?.tips[1] ?? (isUk
              ? "У формі є опція «Не озвучувати вік» і поле для власного тексту похвали до 90 символів."
              : "В форме есть опция «Не озвучивать возраст» и поле для своего текста похвалы до 90 символов."),
          },
        ];

        return (
          <section key={`stories-${clusterIdx}`} className="space-y-7">
            <div className="space-y-2.5">
              <SectionIndexEyebrow
                number={eyebrowNum}
                label={isUk ? "Кому підійде" : "Кому подойдёт"}
                accentClass="text-[var(--color-sky-ink)]"
              />
              <h2 className="font-display text-3xl font-extrabold leading-[1.15] text-[var(--color-ink)] sm:text-4xl lg:whitespace-nowrap">
                {presentation?.audienceTitle ?? (isUk
                  ? "Тепле привітання і для дітей, і для дорослих"
                  : "Тёплое поздравление и для детей, и для взрослых")}
              </h2>
            </div>

            <div
              className={`grid gap-5 ${
                cluster.sections.length === 1 ? "grid-cols-1" : "md:grid-cols-2"
              }`}
            >
              {cluster.sections.map((section, idx) => {
                const st = audienceStyles[idx % audienceStyles.length];
                return (
                  <article
                    key={section.title}
                    className={`flex flex-col justify-between gap-6 rounded-[28px] border p-6 shadow-[var(--shadow-card)] sm:p-8 ${st.cardClass}`}
                  >
                    <div className="space-y-4">
                      {st.icon}
                      <h3 className="font-display text-2xl font-extrabold text-[var(--color-ink)]">
                        {section.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
                        {section.text}
                      </p>
                    </div>

                    <div
                      className={`flex items-start gap-2 border-t pt-4 text-xs font-semibold leading-relaxed ${st.dividerClass} ${st.noteClass}`}
                    >
                      <span className="mt-0.5">{st.tipIcon}</span>
                      <span>{st.tip}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}

      {/* ================================================================== */}
      {/* 5. FREE VISUAL BUILDER AREA (FAQ, REVIEWS, CUSTOM CMS BLOCKS)      */}
      {/* ================================================================== */}
      {item.extraBlocks.length > 0 && (
        <RenderBlocks
          blocks={item.extraBlocks}
          services={allServices}
          showcases={showcases}
          articles={articles}
        />
      )}

      {/* ================================================================== */}
      {/* 6. RELATED GIFTS (MATCHING HOMEPAGE TACTILE PASTEL WORLDS)         */}
      {/* ================================================================== */}
      <RelatedServicesSection
        items={relatedItems}
        subtitle={{
          uk: "Створіть ще іменну казку або оживіть улюблену сімейну фотографію.",
          ru: "Соберите ещё именную сказку или оживите любимую семейную фотографию.",
        }}
      />

      {/* ================================================================== */}
      {/* 7. RELEVANT BLOG ARTICLES (ONLY WHEN MATCHING ARTICLES EXIST)      */}
      {/* ================================================================== */}
      {articles.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="font-display text-3xl font-extrabold text-[var(--color-ink)] sm:text-4xl">
                {isUk ? "Корисні статті за темою" : "Полезные статьи по теме"}
              </h2>
              <p className="text-base text-[var(--color-ink-2)]">
                {isUk
                  ? "Ідеї привітань, теплі фрази та поради, як красиво вручити відео."
                  : "Идеи поздравлений, тёплые фразы и советы, как красиво вручить видео."}
              </p>
            </div>
            <Link href={l("/blog")} className="btn-secondary px-5 py-2.5 text-sm">
              {isUk ? "Усі статті" : "Все статьи"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <ArticleCards articles={articles} />
        </section>
      )}

      {/* ================================================================== */}
      {/* 8. WARM DECORATED FINAL CTA BANNER                                 */}
      {/* ================================================================== */}
      {isLiveOrderable && (
        <section className="cta-banner-pattern relative overflow-hidden rounded-[32px] border border-[var(--color-butter-border)] px-6 py-10 text-center shadow-[var(--shadow-card)] sm:px-12 sm:py-14">
          <div className="mx-auto max-w-2xl space-y-5">
            <h2 className="font-display text-3xl font-extrabold text-[var(--color-ink)] sm:text-4xl">
              {presentation?.closingTitle ?? (isUk
                ? "Готові створити особисте відео від Святого Миколая?"
                : "Готовы создать личное видео от Святого Николая?")}
            </h2>
            <p className="text-base leading-relaxed text-[var(--color-ink-2)]">
              {isUk
                ? "Заповніть форму за пару хвилин, перегляньте готове прев’ю зі звуком і оплатіть, лише якщо все сподобається."
                : "Заполните форму за пару минут, посмотрите готовое превью со звуком и оплатите, только если всё понравится."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link href={l(orderHref)} className="btn-primary px-7 py-3.5 text-sm sm:text-base">
                <Video className="h-4 w-4" aria-hidden="true" />
                {isUk ? "Створити відео" : "Создать видео"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a href="#demo" className="btn-secondary px-6 py-3.5 text-sm sm:text-base">
                <Play
                  className="h-4 w-4 fill-current text-[var(--color-sky-ink)]"
                  aria-hidden="true"
                />
                {isUk ? "Дивитись приклад" : "Смотреть пример"}
              </a>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

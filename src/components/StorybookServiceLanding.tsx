"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  BookOpenText,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Download,
  ExternalLink,
  FileText,
  ListChecks,
  Palette,
  Printer,
  ShieldCheck,
  Sparkles,
  User,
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
  IconBookLayouts,
  IconDeliverySend,
  IconOneTimePay,
  IconPalette,
  IconPreviewEye,
  IconPrivacyShield,
  IconStepDetails,
  IconStepPay,
  IconStepPreview,
  IconStepReceive,
  IconStorybook,
} from "@/components/TactileIcons";
import { DEMO_STORYBOOKS } from "@/lib/site-content";
import { StorybookPdfPreview } from "@/components/StorybookPdfPreview";
import type {
  CmsBlogPostItem,
  CmsServiceItem,
  CmsServiceSection,
  CmsShowcasesBundle,
} from "@/lib/cms-content";
import type { ArtStyle, LayoutMode } from "@/lib/types";

const STORYBOOK_STYLES = [
  { ru: "Акварель", uk: "Акварель", src: "/samples/style_watercolor.jpg" },
  { ru: "Гуашь и карандаш", uk: "Гуаш і олівець", src: "/samples/style_pencil.jpg" },
  { ru: "Книжная сказка", uk: "Книжкова казка", src: "/samples/style_folk.jpg" },
  { ru: "2D-мультфильм", uk: "2D-мультфільм", src: "/samples/style_2d.jpg" },
  { ru: "3D-анимация", uk: "3D-анімація", src: "/samples/style_3d.jpg" },
  { ru: "Пластилин", uk: "Пластилін", src: "/samples/style_clay.jpg" },
];

const ART_STYLE_LABELS: Record<ArtStyle, { uk: string; ru: string }> = {
  watercolor_classic: { uk: "Класична акварель", ru: "Классическая акварель" },
  pencil_gouache: { uk: "Олівець і пастель", ru: "Карандаш и пастель" },
  folk_storybook: { uk: "Книжкова казка", ru: "Книжная сказка" },
  cartoon_2d: { uk: "2D-мультфільм", ru: "2D-мультфильм" },
  animation_3d: { uk: "3D-анімація", ru: "3D-анимация" },
  claymation: { uk: "Пластиліновий стиль", ru: "Пластилиновый стиль" },
};

const LAYOUT_LABELS: Record<LayoutMode, { uk: string; ru: string }> = {
  classic: { uk: "Класична книга", ru: "Классическая книга" },
  panorama: { uk: "Панорамний розворот", ru: "Панорамный разворот" },
};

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

function renderStorybookHeading(h1: string): ReactNode {
  const match = h1.match(/(сказка\s+о\s+вашем\s+реб[её]нке|казка\s+про\s+вашу\s+дитину)/i);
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
  if (index === 0) return <IconStorybook className="h-11 w-11 shrink-0" />;
  if (index === 1) return <IconPalette className="h-11 w-11 shrink-0" />;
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
    ? ["Оберіть героя, стиль і сюжет", "Перегляньте прев’ю та текст", "Підтвердіть холд і скачайте PDF"]
    : ["Выберите героя, стиль и сюжет", "Проверьте превью и текст", "Подтвердите холд и скачайте PDF"];
  return titles[index] ?? (isUk ? `Крок ${index + 1}` : `Шаг ${index + 1}`);
}

export function StorybookServiceLanding({
  item,
  allServices = [],
  showcases,
  relatedItems = [],
  articles = [],
}: {
  item: CmsServiceItem;
  allServices?: CmsServiceItem[];
  showcases?: CmsShowcasesBundle;
  relatedItems?: CmsServiceItem[];
  articles?: CmsBlogPostItem[];
}) {
  const { lang, l } = useLanguage();
  const { pricing, getStorybookPrice } = usePricing();
  const isUk = lang === "uk";

  const books =
    showcases?.storybooks && showcases.storybooks.length > 0
      ? showcases.storybooks
      : DEMO_STORYBOOKS;

  const defaultBook = books.find((b) => b.lang === lang) ?? books[0];
  const [selectedBookId, setSelectedBookId] = useState<string>(defaultBook.id);
  const [pageIdx, setPageIdx] = useState(0);

  useEffect(() => {
    const match = books.find((b) => b.lang === lang) ?? books[0];
    if (match) {
      setSelectedBookId(match.id);
      setPageIdx(0);
    }
  }, [lang, books]);

  const activeBook = books.find((b) => b.id === selectedBookId) ?? books[0];
  const heroBook = books.find((b) => b.lang === lang && b.pages.length > 0)
    ?? DEMO_STORYBOOKS.find((b) => b.lang === lang)
    ?? DEMO_STORYBOOKS[0];

  const bookSlides = [
    {
      label: isUk ? "Обкладинка" : "Обложка",
      heading: activeBook.title,
      text: activeBook.subtitle,
      image: activeBook.coverImage,
    },
    ...activeBook.pages.map((p) => ({
      label: isUk ? `Стор. ${p.pageNumber}` : `Стр. ${p.pageNumber}`,
      heading: p.heading,
      text: p.text,
      image: p.image,
    })),
  ];
  const currentSlide =
    bookSlides[Math.min(pageIdx, bookSlides.length - 1)] ?? bookSlides[0];

  const svcConfig = pricing.services.storybook;
  const isLiveOrderable = Boolean(
    item.ctaOrderUrl &&
      item.status === "active" &&
      (svcConfig ? svcConfig.enabled && !svcConfig.comingSoon : true)
  );
  const sbBasePrice = getStorybookPrice(6);
  const sbLongPrice = getStorybookPrice(8);
  const orderHref = item.ctaOrderUrl || "/create/storybook";

  const sectionClusters = groupServiceSections(item.sections);

  const styleLabel =
    activeBook.artStyleLabel?.[lang] || ART_STYLE_LABELS[activeBook.artStyle]?.[lang];
  const layoutLabel =
    activeBook.layoutLabel?.[lang] || LAYOUT_LABELS[activeBook.layoutMode]?.[lang];

  return (
    <div className="space-y-20 pb-2 sm:space-y-24">
      {/* ================================================================== */}
      {/* 1. DECORATED WARM-BUTTER BOOK HERO + FANNED 3-PAGE SPREAD          */}
      {/* ================================================================== */}
      <section className="pt-1 sm:pt-2">
        <Breadcrumbs items={[{ label: item.label }]} />

        <div className="hero-butter-pattern relative mt-2 overflow-hidden rounded-[32px] border border-[var(--color-butter-border)] px-6 pb-10 pt-8 shadow-[var(--shadow-card)] sm:px-12 sm:pb-12 sm:pt-11">
          {/* Top bar: editorial index eyebrow + tactile PriceTicket */}
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <SectionIndexEyebrow
              number="01"
              label={
                isUk
                  ? "Іменна ілюстрована книга PDF"
                  : "Именная иллюстрированная книга PDF"
              }
              accentClass="text-[var(--color-butter-ink)]"
            />

            {isLiveOrderable && sbBasePrice > 0 && (
              <PriceTicket
                variant="butter"
                surfaceClass="bg-[var(--color-surface)]"
                cutoutBgClass="bg-[var(--color-butter-bg)]"
                price={isUk ? `від ${sbBasePrice} ₴` : `от ${sbBasePrice} ₴`}
                details={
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
                }
              />
            )}
          </div>

          {/* Centered Hero copy + icon buttons */}
          <div className="mx-auto mt-7 max-w-3xl text-center">
            <h1 className="font-display text-3xl font-extrabold leading-[1.08] text-[var(--color-ink)] sm:text-5xl lg:text-[3.2rem]">
              {renderStorybookHeading(item.h1)}
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[var(--color-ink-2)] sm:text-lg">
              {item.intro}
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              {isLiveOrderable && (
                <Link
                  href={l(orderHref)}
                  className="btn-primary px-7 py-3.5 text-sm sm:text-base"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  {isUk ? "Створити казку" : "Создать сказку"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
              <a
                href="#demo"
                className="btn-secondary px-6 py-3.5 text-sm sm:text-base"
              >
                <BookOpenText
                  className="h-4 w-4 text-[var(--color-butter-ink)]"
                  aria-hidden="true"
                />
                {isUk ? "Погортати приклад" : "Полистать пример"}
              </a>
            </div>

            {item.heroFootnote && (
              <p className="mt-4 text-xs font-medium text-[var(--color-butter-ink)] sm:text-sm">
                {item.heroFootnote}
              </p>
            )}
          </div>

          {/* Tactile 3-page fanned book spread */}
          <div className="mx-auto mt-9 grid max-w-4xl grid-cols-3 items-end gap-3 sm:gap-5">
            <figure className="-rotate-2 overflow-hidden rounded-2xl border-2 border-[var(--color-surface)] bg-[var(--color-surface)] shadow-[var(--shadow-card)] transition duration-300 hover:rotate-0">
              <img
                src={heroBook?.pages[0]?.image || "/samples/storybooks/ru/page_1.jpg"}
                alt={isUk ? "Ілюстрована сторінка казки" : "Иллюстрированная страница сказки"}
                className="aspect-[4/5] w-full object-cover"
              />
            </figure>
            <figure className="z-10 -translate-y-2 overflow-hidden rounded-2xl border-2 border-[var(--color-surface)] bg-[var(--color-surface)] shadow-[var(--shadow-card-hover)] transition duration-300 hover:-translate-y-3">
              <img
                src={heroBook?.coverImage || item.coverImageUrl}
                alt={item.label}
                className="aspect-[4/5] w-full object-cover"
              />
            </figure>
            <figure className="rotate-2 overflow-hidden rounded-2xl border-2 border-[var(--color-surface)] bg-[var(--color-surface)] shadow-[var(--shadow-card)] transition duration-300 hover:rotate-0">
              <img
                src={heroBook?.pages[1]?.image || "/samples/storybooks/ru/page_2.jpg"}
                alt={isUk ? "Розворот іменної казки" : "Разворот именной сказки"}
                className="aspect-[4/5] w-full object-cover"
              />
            </figure>
          </div>
        </div>

        {/* Airy 3-column Key Highlights Strip */}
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
      {/* 2. FULL-BLEED BUTTER WAVE BAND (#demo) — LIVE OPEN BOOK SPREAD     */}
      {/* ================================================================== */}
      <WaveBand id="demo" variant="butter" className="space-y-6">
        {/* Full-width heading without width squeeze */}
        <div className="space-y-2">
          <SectionIndexEyebrow
            number="02"
            label={
              isUk
                ? "Живі приклади готових PDF-книг"
                : "Живые примеры готовых PDF-книг"
            }
            accentClass="text-[var(--color-butter-ink)]"
          />

          <h2 className="font-display text-3xl font-extrabold leading-[1.15] text-[var(--color-ink)] sm:text-4xl">
            <IconStorybook className="mr-2.5 inline-block h-9 w-9 align-[-0.2em] sm:mr-3 sm:h-11 sm:w-11" />
            {isUk
              ? "Погортайте реальні казки просто тут"
              : "Полистайте реальные сказки прямо здесь"}
          </h2>
        </div>

        {/* Scalable Book Gallery Shelf (handles 2 to 12+ books cleanly via horizontal snap scroll) */}
        {books.length > 1 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--color-muted)]">
              <span>
                {isUk
                  ? `Оберіть книгу для перегляду (${books.length})`
                  : `Выберите книгу для просмотра (${books.length})`}
              </span>
            </div>
            <div
              role="tablist"
              aria-label={isUk ? "Приклади сказок" : "Примеры сказок"}
              className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1.5"
            >
              {books.map((book) => {
                const active = book.id === activeBook.id;
                return (
                  <button
                    key={book.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setSelectedBookId(book.id);
                      setPageIdx(0);
                    }}
                    className={`group flex w-[265px] shrink-0 snap-start items-center gap-3 rounded-2xl border p-2.5 text-left transition sm:w-[290px] ${
                      active
                        ? "border-[var(--color-butter-ink)] bg-[var(--color-surface)] shadow-[var(--shadow-card)] ring-1 ring-[var(--color-butter-ink)]/25"
                        : "border-[var(--color-butter-border)] bg-[var(--color-surface)]/65 hover:border-[var(--color-butter-ink)]/60 hover:bg-[var(--color-surface)]"
                    }`}
                  >
                    {book.coverImage ? <img
                      src={book.coverImage}
                      alt={book.title}
                      className="h-14 w-11 shrink-0 rounded-lg object-cover shadow-xs"
                    /> : <FileText className="h-14 w-11 shrink-0 p-2 text-[var(--color-butter-ink)]" aria-hidden="true" />}
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[var(--color-butter-ink)]">
                        <span>{book.lang === "uk" ? "UA" : "RU"}</span>
                        <span className="text-[var(--color-butter-border)]">/</span>
                        <span className="font-semibold normal-case tracking-normal text-[var(--color-muted)]">
                          {book.pages.length ? `${book.pages.length} ${isUk ? "стор." : "стр."}` : "PDF"}
                        </span>
                      </div>
                      <div className="font-display truncate text-sm font-extrabold text-[var(--color-ink)]">
                        {book.title}
                      </div>
                      {book.childName && (
                        <div className="truncate text-xs text-[var(--color-ink-2)]">
                          {book.childName}{book.ageGroup && `, ${book.ageGroup} ${isUk ? "р." : "л."}`}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Editorial Book Colophon / Passport Ribbon (centered, hugs dynamic content width & fades at edges) */}
        <div className="relative left-1/2 flex w-[100vw] -translate-x-1/2 justify-center px-4">
          <dl className="colophon-ribbon flex w-fit max-w-full flex-wrap items-center justify-center gap-x-6 gap-y-2 px-8 py-3 text-xs sm:px-14 sm:text-sm">
            {activeBook.childName && <div className="flex items-center gap-1.5 whitespace-nowrap">
              <User className="h-3.5 w-3.5 shrink-0 text-[var(--color-butter-ink)]" aria-hidden="true" />
              <dt className="text-[var(--color-muted)]">{isUk ? "Герой:" : "Герой:"}</dt>
              <dd className="font-semibold text-[var(--color-ink)]">
                {activeBook.childName}{activeBook.ageGroup && ` (${activeBook.ageGroup} ${isUk ? "р." : "л."})`}
              </dd>
            </div>}
            {styleLabel && (
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <Palette className="h-3.5 w-3.5 shrink-0 text-[var(--color-butter-ink)]" aria-hidden="true" />
                <dt className="text-[var(--color-muted)]">{isUk ? "Стиль:" : "Стиль:"}</dt>
                <dd className="font-semibold text-[var(--color-ink)]">{styleLabel}</dd>
              </div>
            )}
            {layoutLabel && (
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <Columns2 className="h-3.5 w-3.5 shrink-0 text-[var(--color-butter-ink)]" aria-hidden="true" />
                <dt className="text-[var(--color-muted)]">{isUk ? "Верстка:" : "Вёрстка:"}</dt>
                <dd className="font-semibold text-[var(--color-ink)]">{layoutLabel}</dd>
              </div>
            )}
            {activeBook.pages.length > 0 && <div className="flex items-center gap-1.5 whitespace-nowrap">
              <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--color-butter-ink)]" aria-hidden="true" />
              <dt className="text-[var(--color-muted)]">{isUk ? "Обсяг:" : "Объём:"}</dt>
              <dd className="font-semibold text-[var(--color-ink)]">
                {activeBook.pages.length} {isUk ? "стор. + обкладинка" : "стр. + обложка"}
              </dd>
            </div>}
            {activeBook.companionLabel && (
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--color-sage-ink)]" aria-hidden="true" />
                <dt className="text-[var(--color-muted)]">{isUk ? "Супутник:" : "Спутник:"}</dt>
                <dd className="font-semibold text-[var(--color-sage-ink)]">
                  {activeBook.companionLabel}
                </dd>
              </div>
            )}
          </dl>
        </div>

        {/* ONE single frameless Open Book Spread (zero nested boxes) */}
        {activeBook.pages.length === 0 ? (
          <StorybookPdfPreview book={activeBook} openLabel={isUk ? "Відкрити PDF" : "Открыть PDF"} />
        ) : <div className="overflow-hidden rounded-[30px] border border-[var(--color-butter-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card-hover)]">
          <div className="grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.95fr)]">
            {/* Left page: full-bleed edge-to-edge illustration */}
            <div className="relative aspect-[4/3] overflow-hidden bg-[var(--color-paper-2)] lg:aspect-auto lg:h-full lg:min-h-[500px]">
              <img
                src={currentSlide.image}
                alt={`${activeBook.title} — ${currentSlide.label}`}
                className="h-full w-full object-cover object-center lg:absolute lg:inset-0"
              />
            </div>

            {/* Right page: warm textured printed-book page */}
            <div className="book-page-texture flex flex-col justify-between p-6 sm:p-9 lg:p-10">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[var(--color-butter-ink)]">
                    <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {pageIdx === 0
                      ? isUk
                        ? "Обкладинка книги"
                        : "Обложка книги"
                      : isUk
                        ? `Сторінка ${pageIdx} із ${activeBook.pages.length}`
                        : `Страница ${pageIdx} из ${activeBook.pages.length}`}
                  </span>
                  <div className="flex items-center gap-3">
                    <a
                      href={activeBook.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-butter-ink)] hover:text-[var(--color-accent)] hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      {isUk ? "Відкрити PDF" : "Открыть PDF"}
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                    <a
                      href={activeBook.pdfUrl}
                      download
                      className="inline-flex items-center gap-1 font-semibold text-[var(--color-ink-2)] hover:text-[var(--color-ink)] hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      {isUk ? "Скачати" : "Скачать"}
                    </a>
                  </div>
                </div>

                <h3 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
                  {currentSlide.heading}
                </h3>

                <p className="text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
                  {currentSlide.text}
                </p>

                {pageIdx === 0 && bookSlides.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setPageIdx(1)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-butter-border)] bg-[var(--color-surface)]/90 px-4 py-2 text-xs font-semibold text-[var(--color-butter-ink)] transition hover:border-[var(--color-butter-ink)] hover:bg-[var(--color-surface)]"
                  >
                    <BookOpenText className="h-3.5 w-3.5" aria-hidden="true" />
                    {isUk ? "Читати першу сторінку" : "Читать первую страницу"}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Compact 8-page-ready single-row page flipper */}
              <div className="mt-8 flex items-center justify-between gap-2 border-t border-[var(--color-butter-border)] pt-5">
                <button
                  type="button"
                  onClick={() =>
                    setPageIdx((i) => (i > 0 ? i - 1 : bookSlides.length - 1))
                  }
                  aria-label={isUk ? "Попередня сторінка" : "Предыдущая страница"}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--color-butter-border)] bg-[var(--color-surface)] text-[var(--color-ink)] transition hover:border-[var(--color-butter-ink)]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div className="flex flex-wrap items-center justify-center gap-1">
                  {bookSlides.map((s, idx) => {
                    const isCover = idx === 0;
                    const active = idx === pageIdx;
                    return (
                      <button
                        key={s.label}
                        type="button"
                        title={s.label}
                        aria-current={active ? "page" : undefined}
                        onClick={() => setPageIdx(idx)}
                        className={`inline-flex h-8 items-center justify-center rounded-full text-xs font-bold tabular-nums transition ${
                          isCover ? "px-2.5" : "w-8"
                        } ${
                          active
                            ? "bg-[var(--color-butter-ink)] text-[var(--color-surface)] shadow-xs"
                            : "bg-[var(--color-surface)]/80 text-[var(--color-ink-2)] hover:bg-[var(--color-surface)] hover:text-[var(--color-ink)]"
                        }`}
                      >
                        {isCover ? (isUk ? "Обкл." : "Обл.") : idx}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setPageIdx((i) => (i + 1) % bookSlides.length)}
                  aria-label={isUk ? "Наступна сторінка" : "Следующая страница"}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--color-butter-border)] bg-[var(--color-surface)] text-[var(--color-ink)] transition hover:border-[var(--color-butter-ink)]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        }
        {/* Bottom action bar aligned cleanly on the wave band */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-xs leading-relaxed text-[var(--color-ink-2)] sm:text-sm">
            {isUk
              ? "Це реальні книги, створені на платформі — відкрийте повний PDF, щоб оцінити верстку для друку."
              : "Это реальные книги, созданные на платформе — откройте полный PDF, чтобы оценить вёрстку для печати."}
          </p>
          <div className="flex shrink-0 flex-wrap items-center gap-3 sm:justify-end">
            <a
              href={activeBook.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary px-5 py-3 text-sm"
            >
              <ExternalLink
                className="h-4 w-4 text-[var(--color-butter-ink)]"
                aria-hidden="true"
              />
              {isUk ? "Повний PDF" : "Полный PDF"}
            </a>
            {isLiveOrderable && (
              <Link href={l(orderHref)} className="btn-primary px-6 py-3 text-sm">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                {isUk ? "Створити свою казку" : "Создать свою сказку"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </WaveBand>

      {/* ================================================================== */}
      {/* 3. 6 ART STYLES & REDESIGNED 2-LAYOUT COMPARISON                   */}
      {/* ================================================================== */}
      <section className="space-y-9">
        <div className="space-y-2.5">
          <SectionIndexEyebrow
            number="03"
            label={
              isUk
                ? "Художні стилі та формати верстки"
                : "Художественные стили и форматы вёрстки"
            }
            accentClass="text-[var(--color-butter-ink)]"
          />
          <h2 className="font-display text-3xl font-extrabold leading-[1.15] text-[var(--color-ink)] sm:text-4xl">
            <IconPalette className="mr-2.5 inline-block h-9 w-9 align-[-0.2em] sm:mr-3 sm:h-11 sm:w-11" />
            {isUk
              ? "6 художніх стилів і 2 формати верстки"
              : "6 художественных стилей и 2 формата вёрстки"}
          </h2>
          <p className="text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
            {isUk
              ? "Оберіть настрій книги під вік дитини — від ніжної акварелі до об’ємної 3D-анімації та пластилінового мультфільму."
              : "Выберите настроение книги под возраст ребёнка — от нежной акварели до объёмной 3D-анимации и пластилинового мультфильма."}
          </p>
        </div>

        {/* 6 Bare Art-Style Prints */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {STORYBOOK_STYLES.map((style) => (
            <figure key={style.src} className="group space-y-2.5">
              <div className="overflow-hidden rounded-2xl shadow-xs">
                <img
                  src={style.src}
                  alt={isUk ? style.uk : style.ru}
                  className="aspect-square w-full object-cover transition duration-300 group-hover:scale-105"
                />
              </div>
              <figcaption className="text-center text-xs font-semibold text-[var(--color-ink)] sm:text-sm">
                {isUk ? style.uk : style.ru}
              </figcaption>
            </figure>
          ))}
        </div>

        {/* Full-Bleed Split Organic Wave Band: Left Butter (Classic) | Wavy Cutout | Right Sky (Panorama) */}
        <div className="space-y-8 pt-6 sm:pt-8">
          <div className="flex items-center gap-3">
            <IconBookLayouts className="h-10 w-10 shrink-0" />
            <div>
              <h3 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
                {isUk
                  ? "Два формати книжкової верстки на вибір"
                  : "Два формата книжной вёрстки на выбор"}
              </h3>
              <p className="text-xs text-[var(--color-muted)] sm:text-sm">
                {isUk
                  ? "Обидва варіанти готові до читання на екрані та якісного друку в типографії."
                  : "Оба варианта готовы для чтения с экрана и качественной печати в типографии."}
              </p>
            </div>
          </div>

          <div className="relative isolate">
            {/* Full-viewport split background (desktop: left butter + vertical wavy seam + right sky) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-1/2 -z-10 hidden w-[100vw] -translate-x-1/2 overflow-hidden md:block"
            >
              <div className="split-half-butter absolute inset-y-0 left-0 w-1/2" />
              <div className="split-half-sky absolute inset-y-0 right-0 w-1/2" />
              {/* Organic hand-cut vertical wave divider between butter & sky */}
              <svg
                viewBox="0 0 48 600"
                preserveAspectRatio="none"
                className="absolute inset-y-0 left-1/2 h-full w-[48px] -translate-x-1/2"
              >
                <path
                  d="M0,0 L26,0 C34,68 14,136 24,208 C35,282 14,354 25,428 C34,496 18,552 24,600 L0,600 Z"
                  fill="var(--color-butter-bg)"
                />
                <path
                  d="M48,0 L26,0 C34,68 14,136 24,208 C35,282 14,354 25,428 C34,496 18,552 24,600 L48,600 Z"
                  fill="var(--color-sky-bg)"
                />
                <path
                  d="M26,0 C34,68 14,136 24,208 C35,282 14,354 25,428 C34,496 18,552 24,600"
                  fill="none"
                  stroke="var(--color-surface)"
                  strokeWidth="2.5"
                  strokeOpacity="0.8"
                />
              </svg>
            </div>

            {/* Top organic paper-cutout wave (split butter left / sky right on desktop) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-[28px] left-1/2 hidden h-[30px] w-[100vw] -translate-x-1/2 overflow-hidden md:block sm:-top-[34px] sm:h-[36px]"
            >
              <svg viewBox="0 0 1440 36" preserveAspectRatio="none" className="block h-full w-full">
                <path
                  d="M0,24 C120,18 240,14 360,17 C480,20 600,11 720,13 L720,36 L0,36 Z"
                  fill="var(--color-butter-bg)"
                />
                <path
                  d="M720,13 C840,15 960,9 1080,14 C1200,19 1320,23 1440,18 L1440,36 L720,36 Z"
                  fill="var(--color-sky-bg)"
                />
              </svg>
            </div>

            {/* Bottom organic paper-cutout wave (split butter left / sky right on desktop) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-[28px] left-1/2 hidden h-[30px] w-[100vw] -translate-x-1/2 overflow-hidden md:block sm:-bottom-[34px] sm:h-[36px]"
            >
              <svg viewBox="0 0 1440 36" preserveAspectRatio="none" className="block h-full w-full">
                <path
                  d="M0,12 C120,18 240,22 360,19 C480,16 600,25 720,23 L720,0 L0,0 Z"
                  fill="var(--color-butter-bg)"
                />
                <path
                  d="M720,23 C840,21 960,27 1080,22 C1200,17 1320,13 1440,18 L1440,0 L720,0 Z"
                  fill="var(--color-sky-bg)"
                />
              </svg>
            </div>

            {/* Content columns (zero card borders on desktop; full-bleed stacked bands on mobile) */}
            <div className="grid md:grid-cols-2">
              {/* Left Half: Classic Book */}
              <article className="relative isolate flex flex-col justify-between gap-6 py-12 md:py-16 md:pr-10 lg:pr-14">
                {/* Mobile-only full-bleed butter band + top wave */}
                <div
                  aria-hidden="true"
                  className="split-half-butter pointer-events-none absolute inset-y-0 left-1/2 -z-10 w-[100vw] -translate-x-1/2 md:hidden"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-[24px] left-1/2 h-[26px] w-[100vw] -translate-x-1/2 overflow-hidden md:hidden"
                >
                  <svg viewBox="0 0 1440 36" preserveAspectRatio="none" className="block h-full w-full">
                    <path
                      d="M0,24 C240,14 480,20 720,13 C960,8 1200,22 1440,16 L1440,36 L0,36 Z"
                      fill="var(--color-butter-bg)"
                    />
                  </svg>
                </div>

                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-surface)] text-[var(--color-butter-ink)] shadow-xs">
                        <BookOpen className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <h4 className="font-display text-2xl font-extrabold text-[var(--color-ink)]">
                        {isUk ? "Класична книга" : "Классическая книга"}
                      </h4>
                    </div>
                    <span className="rounded-full bg-[var(--color-surface)]/95 px-3.5 py-1 text-xs font-semibold text-[var(--color-butter-ink)] shadow-xs">
                      {isUk ? "Для друку й читання" : "Для печати и чтения"}
                    </span>
                  </div>

                  <div className="overflow-hidden rounded-[24px] shadow-[var(--shadow-card-hover)]">
                    <img
                      src="/samples/layout_classic.jpg"
                      alt={isUk ? "Класична книга" : "Классическая книга"}
                      className="aspect-[16/10] w-full object-cover"
                    />
                  </div>

                  <p className="text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
                    {isUk
                      ? "Ілюстрація й текст оформлені на окремих сторінках з акварельними віньєтками та полями — виглядає як справжнє подарункове видання."
                      : "Иллюстрация и текст оформлены на отдельных страницах с акварельными виньетками и полями — выглядит как настоящее подарочное издание."}
                  </p>
                </div>

                <ul className="space-y-2.5 border-t border-[var(--color-butter-border)] pt-5 text-xs font-semibold text-[var(--color-ink)] sm:text-sm">
                  {[
                    isUk
                      ? "Окрема ілюстрація у витонченій золотій рамці"
                      : "Отдельная иллюстрация в изящной золотой рамке",
                    isUk
                      ? "Кремова сторінка тексту з декоративною віньєткою"
                      : "Кремовая страница текста с акварельной виньеткой",
                    isUk
                      ? "Зручно читати перед сном і віддати в друк"
                      : "Удобно читать перед сном и отдать в типографию",
                  ].map((point) => (
                    <li key={point} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-butter-ink)]"
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </article>

              {/* Right Half: Panorama Spread */}
              <article className="relative isolate flex flex-col justify-between gap-6 py-12 md:py-16 md:pl-10 lg:pl-14">
                {/* Mobile-only full-bleed sky band + top/bottom waves */}
                <div
                  aria-hidden="true"
                  className="split-half-sky pointer-events-none absolute inset-y-0 left-1/2 -z-10 w-[100vw] -translate-x-1/2 md:hidden"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-[22px] left-1/2 h-[24px] w-[100vw] -translate-x-1/2 overflow-hidden md:hidden"
                >
                  <svg viewBox="0 0 1440 36" preserveAspectRatio="none" className="block h-full w-full">
                    <path
                      d="M0,22 C280,10 560,26 840,14 C1120,4 1300,20 1440,16 L1440,36 L0,36 Z"
                      fill="var(--color-sky-bg)"
                    />
                  </svg>
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-[24px] left-1/2 h-[26px] w-[100vw] -translate-x-1/2 overflow-hidden md:hidden"
                >
                  <svg viewBox="0 0 1440 36" preserveAspectRatio="none" className="block h-full w-full">
                    <path
                      d="M0,12 C240,22 480,16 720,23 C960,28 1200,14 1440,20 L1440,0 L0,0 Z"
                      fill="var(--color-sky-bg)"
                    />
                  </svg>
                </div>

                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-surface)] text-[var(--color-sky-ink)] shadow-xs">
                        <Columns2 className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <h4 className="font-display text-2xl font-extrabold text-[var(--color-ink)]">
                        {isUk ? "Панорамний розворот" : "Панорамный разворот"}
                      </h4>
                    </div>
                    <span className="rounded-full bg-[var(--color-surface)]/95 px-3.5 py-1 text-xs font-semibold text-[var(--color-sky-ink)] shadow-xs">
                      {isUk ? "Ефект картини" : "Эффект картины"}
                    </span>
                  </div>

                  <div className="overflow-hidden rounded-[24px] shadow-[var(--shadow-card-hover)]">
                    <img
                      src="/samples/layout_panorama.jpg"
                      alt={isUk ? "Панорамний розворот" : "Панорамный разворот"}
                      className="aspect-[16/10] w-full object-cover"
                    />
                  </div>

                  <p className="text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
                    {isUk
                      ? "Великі цілісні ілюстрації на всю ширину розвороту з охайним читабельним блоком тексту на м’якому фоні."
                      : "Большие цельные иллюстрации во всю ширину разворота с аккуратным читаемым блоком текста на мягком фоне."}
                  </p>
                </div>

                <ul className="space-y-2.5 border-t border-[var(--color-sky-border)] pt-5 text-xs font-semibold text-[var(--color-ink)] sm:text-sm">
                  {[
                    isUk
                      ? "Широкі кінематографічні сцени на весь розворот"
                      : "Широкие кинематографичные сцены на весь разворот",
                    isUk
                      ? "Текст розміщено вільно — ніколи не перекриває героя"
                      : "Текст размещён свободно — никогда не перекрывает героя",
                    isUk
                      ? "Особливо яскраво виглядає на планшеті та екрані"
                      : "Особенно ярко смотрится на планшете и экране",
                  ].map((point) => (
                    <li key={point} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-sky-ink)]"
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/* 4. CMS CONTENT SECTIONS (STEPS + PRIVACY, QUALITY/PRINT, PRICING)  */}
      {/* ================================================================== */}
      {sectionClusters.map((cluster, clusterIdx) => {
        const eyebrowNum = String(clusterIdx + 4).padStart(2, "0");

        if (cluster.kind === "steps") {
          const { section } = cluster;
          return (
            <section key={`${section.title}-${clusterIdx}`} className="space-y-8">
              <div className="space-y-2.5">
                <SectionIndexEyebrow
                  number={eyebrowNum}
                  label={isUk ? "Як це працює" : "Как это работает"}
                  accentClass="text-[var(--color-butter-ink)]"
                />
                <h2 className="font-display text-3xl font-extrabold leading-[1.15] text-[var(--color-ink)] sm:text-4xl">
                  {section.title}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
                  {isUk
                    ? "Спочатку безкоштовно читаєте всю історію та дивитеся перші ілюстрації — і лише потім оплачуєте повну книгу."
                    : "Сначала бесплатно читаете всю историю и видите первые иллюстрации — и только потом оплачиваете полную книгу."}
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

              {/* Privacy Promise Callout */}
              <div className="flex flex-col items-start gap-4 rounded-3xl border border-[var(--color-sage-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between sm:p-7">
                <div className="flex items-start gap-4">
                  <IconPrivacyShield className="h-12 w-12 shrink-0" />
                  <div className="space-y-1">
                    <h3 className="font-display text-lg font-extrabold text-[var(--color-ink)]">
                      {isUk
                        ? "Дбайливе ставлення до фото дитини та близьких"
                        : "Бережное отношение к фото ребёнка и близких"}
                    </h3>
                    <p className="max-w-3xl text-sm leading-relaxed text-[var(--color-ink-2)]">
                      {isUk
                        ? "Фото дитини необов’язкове — можна просто описати зовнішність. Якщо ви завантажуєте фото дитини або супутника, ми одразу видаляємо EXIF і геолокацію, а вихідні знімки видаляємо одразу після створення ілюстрацій."
                        : "Фото ребёнка необязательно — внешность можно просто описать. Если вы загружаете фото ребёнка или спутника, мы сразу удаляем EXIF и геолокацию, а исходники удаляем с сервера сразу после создания иллюстраций."}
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
          const tier1ThumbA = heroBook?.coverImage || "/samples/storybooks/ru/cover.jpg";
          const tier1ThumbB = heroBook?.pages[0]?.image || "/samples/storybooks/ru/page_1.jpg";
          const tier2ThumbC = heroBook?.pages[1]?.image || "/samples/storybooks/ru/page_2.jpg";

          return (
            <section
              key={`${section.title}-${clusterIdx}`}
              className="hero-butter-pattern overflow-hidden rounded-[32px] border border-[var(--color-butter-border)] p-6 shadow-[var(--shadow-card)] sm:p-10"
            >
              <div className="space-y-7">
                {/* First row top-left: Eyebrow + Heading + concise CMS text */}
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
                  <div className="space-y-2.5">
                    <SectionIndexEyebrow
                      number={eyebrowNum}
                      label={section.title}
                      accentClass="text-[var(--color-butter-ink)]"
                    />
                    <h2 className="font-display text-3xl font-extrabold leading-[1.15] text-[var(--color-ink)] sm:text-4xl">
                      <IconStorybook className="mr-2.5 inline-block h-9 w-9 align-[-0.2em] sm:mr-3 sm:h-11 sm:w-11" />
                      {isUk
                        ? "Прозора ціна за всю готову книгу"
                        : "Прозрачная цена за всю готовую книгу"}
                    </h2>
                    <p className="max-w-3xl text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
                      {section.text}
                    </p>
                  </div>

                  {section.priceLink && (
                    <Link
                      href={l("/tsiny")}
                      className="btn-secondary shrink-0 self-start px-5 py-2.5 text-sm lg:self-end"
                    >
                      <ListChecks
                        className="h-4 w-4 text-[var(--color-butter-ink)]"
                        aria-hidden="true"
                      />
                      {isUk ? "Усі ціни" : "Все цены"}
                    </Link>
                  )}
                </div>

                {/* Visual 2-Tier Book Edition Cards with miniature fanned spreads */}
                <div className="grid gap-5 md:grid-cols-2">
                  {/* Tier 1: 4 or 6 pages */}
                  <div className="flex flex-col justify-between gap-5 rounded-[26px] border border-[var(--color-butter-border)] bg-[var(--color-surface)] p-5 shadow-xs sm:p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-2">
                        <span className="inline-flex rounded-full bg-[var(--color-butter-bg)] px-3 py-1 text-xs font-bold text-[var(--color-butter-ink)]">
                          {isUk ? "Базовий обсяг" : "Базовый объём"}
                        </span>
                        <h3 className="font-display text-xl font-extrabold text-[var(--color-ink)] sm:text-2xl">
                          {isUk ? "4 або 6 сторінок" : "4 или 6 страниц"}
                        </h3>
                        <p className="text-xs leading-relaxed text-[var(--color-ink-2)] sm:text-sm">
                          {isUk
                            ? "Обкладинка + 4 або 6 ілюстрованих сторінок + сторінка з особистим побажанням."
                            : "Обложка + 4 или 6 иллюстрированных страниц + страница с личным пожеланием."}
                        </p>
                      </div>

                      {/* Mini 2-page fanned visual */}
                      <div className="relative hidden h-20 w-24 shrink-0 sm:block">
                        <img
                          src={tier1ThumbB}
                          alt=""
                          aria-hidden="true"
                          className="absolute right-0 top-1 h-16 w-14 rotate-6 rounded-lg border-2 border-[var(--color-surface)] object-cover shadow-xs"
                        />
                        <img
                          src={tier1ThumbA}
                          alt=""
                          aria-hidden="true"
                          className="absolute left-1 top-0 h-18 w-14 -rotate-3 rounded-lg border-2 border-[var(--color-surface)] object-cover shadow-sm"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--color-rule-2)] pt-4">
                      <div className="flex items-baseline gap-2">
                        <span className="font-display text-3xl font-extrabold text-[var(--color-butter-ink)]">
                          {sbBasePrice} ₴
                        </span>
                        <span className="text-xs font-medium text-[var(--color-muted)]">
                          {isUk ? "разова оплата" : "разовая оплата"}
                        </span>
                      </div>
                      {isLiveOrderable && (
                        <Link
                          href={l(orderHref)}
                          className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full border-[1.5px] border-[var(--color-butter-border)] bg-[var(--color-butter-bg)] px-5 py-2.5 text-xs font-semibold text-[var(--color-butter-ink)] transition hover:-translate-y-0.5 hover:border-[var(--color-butter-ink)] hover:bg-[oklch(93.2%_0.05_83)] sm:text-sm"
                        >
                          <BookOpen className="h-4 w-4" aria-hidden="true" />
                          {isUk ? "Створити казку" : "Создать сказку"}
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </div>

                  {/* Tier 2: 8 pages (highlighted edition) */}
                  <div className="flex flex-col justify-between gap-5 rounded-[26px] border-2 border-[var(--color-accent)]/40 bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-accent-soft)] px-3 py-1 text-xs font-bold text-[var(--color-accent)]">
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                          {isUk ? "Повна пригода" : "Полное приключение"}
                        </span>
                        <h3 className="font-display text-xl font-extrabold text-[var(--color-ink)] sm:text-2xl">
                          {isUk ? "8 сторінок" : "8 страниц"}
                        </h3>
                        <p className="text-xs leading-relaxed text-[var(--color-ink-2)] sm:text-sm">
                          {isUk
                            ? "Обкладинка + 8 насичених розворотів для тривалого читання + сторінка побажання."
                            : "Обложка + 8 насыщенных разворотов для долгого чтения + страница пожелания."}
                        </p>
                      </div>

                      {/* Mini 3-page fanned visual */}
                      <div className="relative hidden h-20 w-28 shrink-0 sm:block">
                        <img
                          src={tier2ThumbC}
                          alt=""
                          aria-hidden="true"
                          className="absolute right-0 top-1.5 h-16 w-14 rotate-8 rounded-lg border-2 border-[var(--color-surface)] object-cover shadow-xs"
                        />
                        <img
                          src={tier1ThumbB}
                          alt=""
                          aria-hidden="true"
                          className="absolute left-6 top-0.5 h-17 w-14 rotate-1 rounded-lg border-2 border-[var(--color-surface)] object-cover shadow-xs"
                        />
                        <img
                          src={tier1ThumbA}
                          alt=""
                          aria-hidden="true"
                          className="absolute left-0 top-0 h-18 w-14 -rotate-6 rounded-lg border-2 border-[var(--color-surface)] object-cover shadow-sm"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--color-rule-2)] pt-4">
                      <div className="flex items-baseline gap-2">
                        <span className="font-display text-3xl font-extrabold text-[var(--color-accent)]">
                          {sbLongPrice} ₴
                        </span>
                        <span className="text-xs font-medium text-[var(--color-muted)]">
                          {isUk ? "разова оплата" : "разовая оплата"}
                        </span>
                      </div>
                      {isLiveOrderable && (
                        <Link
                          href={l(orderHref)}
                          className="btn-primary px-5 py-2.5 text-xs sm:text-sm"
                        >
                          <BookOpen className="h-4 w-4" aria-hidden="true" />
                          {isUk ? "Створити казку" : "Создать сказку"}
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                {/* Visual 3-item Zero-Risk Payment & Delivery Strip */}
                <div className="grid gap-3.5 md:grid-cols-3">
                  {[
                    {
                      icon: <IconPreviewEye className="h-10 w-10 shrink-0" />,
                      title: isUk ? "Прев’ю до оплати" : "Превью до оплаты",
                      desc: isUk
                        ? "Увесь текст, обкладинка й перші 2 ілюстрації — безкоштовно."
                        : "Весь текст, обложка и первые 2 иллюстрации — бесплатно.",
                    },
                    {
                      icon: <IconOneTimePay className="h-10 w-10 shrink-0" />,
                      title: isUk ? "Холд Plata by mono" : "Холд Plata by mono",
                      desc: isUk
                        ? "Кошти списуються лише після готовності всього PDF. Без підписок."
                        : "Средства списываются только после готовности всего PDF. Без подписок.",
                    },
                    {
                      icon: <IconDeliverySend className="h-10 w-10 shrink-0" />,
                      title: isUk ? "Зберігання PDF 30 днів" : "Хранение PDF 30 дней",
                      desc: isUk
                        ? "Чистий друкований файл без водяних знаків у замовленні й Telegram."
                        : "Чистый печатный файл без водяных знаков в заказе и Telegram.",
                    },
                  ].map((fact) => (
                    <div
                      key={fact.title}
                      className="flex items-start gap-3 rounded-2xl border border-[var(--color-butter-border)]/80 bg-[var(--color-surface)]/85 px-4 py-3.5"
                    >
                      {fact.icon}
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[var(--color-ink)]">
                          {fact.title}
                        </div>
                        <div className="text-xs leading-relaxed text-[var(--color-ink-2)]">
                          {fact.desc}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        // Story / Quality & Printing cards
        const storyStyles = [
          {
            cardClass: "card-pattern-sky border-[var(--color-sky-border)]",
            dividerClass: "border-[var(--color-sky-border)]",
            noteClass: "text-[var(--color-sky-ink)]",
            icon: <IconStorybook className="h-12 w-12 shrink-0" />,
            tipIcon: <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />,
            tip: isUk
              ? "Мовний коректор перевіряє рід, відмінки й кличний відмінок, а художник зберігає образ героя на кожному розвороті."
              : "Языковой корректор проверяет род и падежи, а художник сохраняет образ героя и спутника на каждом развороте.",
          },
          {
            cardClass: "card-pattern-sage border-[var(--color-sage-border)]",
            dividerClass: "border-[var(--color-sage-border)]",
            noteClass: "text-[var(--color-sage-ink)]",
            icon: <IconBookLayouts className="h-12 w-12 shrink-0" />,
            tipIcon: <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />,
            tip: isUk
              ? "Кожна книга містить обкладинку, сторінку з вашим особистим побажанням і готова до друку в будь-якій типографії."
              : "Каждая книга включает обложку, страницу с вашим личным пожеланием и готова к печати в любой типографии.",
          },
        ];

        return (
          <section key={`stories-${clusterIdx}`} className="space-y-7">
            <div className="space-y-2.5">
              <SectionIndexEyebrow
                number={eyebrowNum}
                label={isUk ? "Деталі та якість книги" : "Детали и качество книги"}
                accentClass="text-[var(--color-butter-ink)]"
              />
              <h2 className="font-display text-3xl font-extrabold leading-[1.15] text-[var(--color-ink)] sm:text-4xl lg:whitespace-nowrap">
                {isUk
                  ? "Створено як справжня подарункова книга"
                  : "Создано как настоящая подарочная книга"}
              </h2>
            </div>

            <div
              className={`grid gap-5 ${
                cluster.sections.length === 1 ? "grid-cols-1" : "md:grid-cols-2"
              }`}
            >
              {cluster.sections.map((section, idx) => {
                const st = storyStyles[idx % storyStyles.length];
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
          uk: "Додайте відео від Святого Миколая або оживіть улюблену сімейну фотографію.",
          ru: "Добавьте видео от Святого Николая или оживите любимую семейную фотографию.",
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
                  ? "Ідеї сюжетів, як обрати стиль ілюстрацій та гарно надрукувати книгу."
                  : "Идеи сюжетов, как выбрать стиль иллюстраций и красиво напечатать книгу."}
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
              {isUk
                ? "Готові створити іменну казку про вашу дитину?"
                : "Готовы создать именную сказку про вашего ребёнка?"}
            </h2>
            <p className="text-base leading-relaxed text-[var(--color-ink-2)]">
              {isUk
                ? "Спочатку безкоштовно прочитаєте весь текст і побачите перші ілюстрації — оплата лише після того, як усе сподобається."
                : "Сначала бесплатно прочитаете весь текст и увидите первые иллюстрации — оплата только после того, как всё понравится."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link href={l(orderHref)} className="btn-primary px-7 py-3.5 text-sm sm:text-base">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                {isUk ? "Створити казку" : "Создать сказку"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a href="#demo" className="btn-secondary px-6 py-3.5 text-sm sm:text-base">
                <BookOpenText
                  className="h-4 w-4 text-[var(--color-butter-ink)]"
                  aria-hidden="true"
                />
                {isUk ? "Погортати приклад" : "Полистать пример"}
              </a>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

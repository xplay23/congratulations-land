"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { ART_STYLE_META, LAYOUT_META } from "@/lib/i18n";
import { DEMO_STORYBOOKS, type DemoStorybookItem } from "@/lib/site-content";
import { StorybookPdfPreview } from "@/components/StorybookPdfPreview";

export function StorybookShowcaseReader({
  showOrderCta = true,
  storybooks,
  compact = false,
}: {
  showOrderCta?: boolean;
  storybooks?: DemoStorybookItem[];
  compact?: boolean;
}) {
  const { lang, l } = useLanguage();
  const isUk = lang === "uk";
  const items = storybooks && storybooks.length > 0 ? storybooks : DEMO_STORYBOOKS;
  const [selectedBookId, setSelectedBookId] = useState<string>();
  const [pageIdx, setPageIdx] = useState(0);

  useEffect(() => {
    setSelectedBookId(undefined);
    setPageIdx(0);
  }, [lang]);

  const book =
    items.find((b) => b.id === selectedBookId) ??
    items.find((b) => b.lang === lang) ??
    items[0];

  const styleLabel =
    book.artStyleLabel?.[lang] || ART_STYLE_META[book.artStyle]?.label[lang] || book.artStyle;
  const layoutLabel =
    book.layoutLabel?.[lang] || LAYOUT_META[book.layoutMode]?.label[lang] || book.layoutMode;

  const slides = [
    {
      label: isUk ? "Обкладинка" : "Обложка",
      heading: book.title,
      text: book.subtitle,
      image: book.coverImage,
    },
    ...book.pages.map((p) => ({
      label: `${isUk ? "Стор." : "Стр."} ${p.pageNumber}`,
      heading: p.heading,
      text: p.text,
      image: p.image,
    })),
  ];

  const currentSlide = slides[Math.min(pageIdx, slides.length - 1)] ?? slides[0];
  const hasSpreads = book.pages.length > 0;
  const pdfPreview = <StorybookPdfPreview book={book} openLabel={isUk ? "Відкрити PDF" : "Открыть PDF"} />;

  if (compact) {
    if (!hasSpreads) return pdfPreview;
    return (
      <div className="space-y-4 rounded-3xl border border-[var(--color-butter-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--color-butter-ink)]">
            <BookOpen className="h-4 w-4" />
            <span>
              {book.title} · {currentSlide.label}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPageIdx((i) => (i > 0 ? i - 1 : slides.length - 1))}
              aria-label={isUk ? "Попередня сторінка" : "Предыдущая страница"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink)] transition hover:border-[var(--color-butter-ink)]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[3.2rem] text-center text-xs font-semibold text-[var(--color-muted)]">
              {pageIdx + 1} / {slides.length}
            </span>
            <button
              type="button"
              onClick={() => setPageIdx((i) => (i + 1) % slides.length)}
              aria-label={isUk ? "Наступна сторінка" : "Следующая страница"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink)] transition hover:border-[var(--color-butter-ink)]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[var(--color-rule-2)] bg-[var(--color-paper)]">
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--color-paper-2)]">
            <img
              src={currentSlide.image}
              alt={`${book.title} — ${currentSlide.label}`}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="space-y-1.5 p-4">
            <div className="font-display text-sm font-extrabold text-[var(--color-ink)]">
              {currentSlide.heading}
            </div>
            <p className="line-clamp-3 text-xs leading-relaxed text-[var(--color-ink-2)]">
              {currentSlide.text}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[var(--color-muted)]">
            {styleLabel} · {book.pages.length} {isUk ? "стор." : "стр."}
          </span>
          <a
            href={book.pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-butter-ink)] underline decoration-[var(--color-butter-border)] underline-offset-4 hover:text-[var(--color-accent)]"
          >
            <FileText className="h-3.5 w-3.5" />
            {isUk ? "Відкрити PDF цілком" : "Открыть весь PDF"}
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[28px] border border-[var(--color-butter-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)] sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-rule-2)] pb-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-full bg-[var(--color-butter-bg)] px-3.5 py-1 text-xs font-semibold text-[var(--color-butter-ink)]">
            <BookOpen className="h-3.5 w-3.5" />
            {isUk
              ? "Приклад готової PDF-книги"
              : "Пример готовой PDF-книги"}
          </div>
          <h3 className="font-display text-xl font-extrabold text-[var(--color-ink)] sm:text-2xl">
            {book.title}
          </h3>
          <p className="text-sm text-[var(--color-ink-2)]">{book.subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {items.map((item) => {
            const active = item.id === book.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSelectedBookId(item.id);
                  setPageIdx(0);
                }}
                className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? "border-[var(--color-butter-ink)] bg-[var(--color-butter-ink)] text-[var(--color-surface)]"
                    : "border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)] hover:border-[var(--color-butter-ink)] hover:text-[var(--color-ink)]"
                }`}
              >
                {item.title}
              </button>
            );
          })}
        </div>
      </div>

      {hasSpreads && <>
      {/* Book Meta Bar */}
      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-full bg-[var(--color-butter-bg)] px-3 py-1 font-semibold text-[var(--color-butter-ink)]">
          {isUk ? "Герой:" : "Герой:"} {book.childName} ({book.ageGroup}{" "}
          {isUk ? "р." : "л."})
        </span>
        <span className="rounded-full border border-[var(--color-rule-2)] bg-[var(--color-paper)] px-3 py-1 text-[var(--color-ink-2)]">
          {styleLabel}
        </span>
        <span className="rounded-full border border-[var(--color-rule-2)] bg-[var(--color-paper)] px-3 py-1 text-[var(--color-ink-2)]">
          {layoutLabel}
        </span>
        <span className="rounded-full border border-[var(--color-rule-2)] bg-[var(--color-paper)] px-3 py-1 text-[var(--color-ink-2)]">
          {book.pages.length} {isUk ? "стор. + обкладинка" : "стр. + обложка"}
        </span>
        {book.companionLabel && (
          <span className="rounded-full bg-[var(--color-sage-bg)] px-3 py-1 font-medium text-[var(--color-sage-ink)]">
            {isUk ? "Супутник:" : "Спутник:"} {book.companionLabel}
          </span>
        )}
      </div>

      {/* Interactive Tactile Book Spread (default) + Optional PDF Viewer */}
      <div className="mt-5 overflow-hidden rounded-2xl border border-[var(--color-rule)] bg-[var(--color-paper)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-3 text-xs text-[var(--color-ink-2)]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPageIdx((i) => (i > 0 ? i - 1 : slides.length - 1))}
              aria-label={isUk ? "Попередня сторінка" : "Предыдущая страница"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-rule)] bg-[var(--color-surface)] text-[var(--color-ink)] transition hover:border-[var(--color-butter-ink)]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-semibold text-[var(--color-ink)]">
              {currentSlide.label} · {pageIdx + 1} / {slides.length}
            </span>
            <button
              type="button"
              onClick={() => setPageIdx((i) => (i + 1) % slides.length)}
              aria-label={isUk ? "Наступна сторінка" : "Следующая страница"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-rule)] bg-[var(--color-surface)] text-[var(--color-ink)] transition hover:border-[var(--color-butter-ink)]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={book.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-rule)] bg-[var(--color-surface)] px-3 py-1 font-semibold text-[var(--color-ink)] transition hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {isUk ? "Відкрити PDF" : "Открыть PDF"}
            </a>
            <a
              href={book.pdfUrl}
              download
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-butter-bg)] px-3 py-1 font-semibold text-[var(--color-butter-ink)] transition hover:bg-[var(--color-butter-border)]"
            >
              <Download className="h-3.5 w-3.5" />
              {isUk ? "Завантажити PDF" : "Скачать PDF"}
            </a>
          </div>
        </div>

        <div className="grid gap-6 p-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center sm:p-7">
          <div className="overflow-hidden rounded-2xl border border-[var(--color-rule-2)] bg-[var(--color-surface)] shadow-sm">
            <img
              src={currentSlide.image}
              alt={`${book.title} — ${currentSlide.label}`}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
          <div className="space-y-3">
            <span className="inline-flex rounded-full bg-[var(--color-butter-bg)] px-3 py-1 text-xs font-semibold text-[var(--color-butter-ink)]">
              {currentSlide.label}
            </span>
            <h4 className="font-display text-xl font-extrabold text-[var(--color-ink)] sm:text-2xl">
              {currentSlide.heading}
            </h4>
            <p className="text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
              {currentSlide.text}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-2">
              {slides.map((s, idx) => (
                <button
                  key={`${book.id}-${idx}`}
                  type="button"
                  onClick={() => setPageIdx(idx)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    idx === pageIdx
                      ? "bg-[var(--color-butter-ink)] text-[var(--color-surface)]"
                      : "bg-[var(--color-surface)] text-[var(--color-ink-2)] hover:text-[var(--color-ink)]"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      </>}
      {!hasSpreads && <div className="mt-5">{pdfPreview}</div>}
      {/* Bottom Action Row */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <a
          href={book.pdfUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary px-5 py-2.5 text-xs"
        >
          <FileText className="h-4 w-4 text-[var(--color-butter-ink)]" />
          {isUk
            ? "Відкрити PDF у новій вкладці"
            : "Открыть PDF в новой вкладке"}
          <ExternalLink className="h-3.5 w-3.5" />
        </a>

        {showOrderCta && (
          <Link
            href={l("/create/storybook")}
            className="btn-primary px-6 py-3 text-sm"
          >
            {isUk ? "Зібрати власну казку" : "Собрать свою сказку"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
    </div>
  );
}

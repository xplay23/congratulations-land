"use client";

import { useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, ExternalLink, Info, Play } from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import type { PhotoAnimationDemo } from "@/lib/cms-content";

export function PhotoAnimationShowcase({
  items,
}: {
  items: PhotoAnimationDemo[];
  compact?: boolean;
}) {
  const { lang } = useLanguage();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [orientations, setOrientations] = useState<Record<string, "portrait" | "landscape">>({});

  if (!items.length) return null;
  const safeIndex = Math.min(selectedIndex, items.length - 1);
  const demo = items[safeIndex] ?? items[0];
  const isRu = lang === "ru";

  const isPortrait = orientations[demo.id] === "portrait";

  const goPrev = () => setSelectedIndex((i) => (i > 0 ? i - 1 : items.length - 1));
  const goNext = () => setSelectedIndex((i) => (i + 1) % items.length);

  const recordOrientation = (id: string, width: number, height: number) => {
    if (!width || !height) return;
    const next: "portrait" | "landscape" = height > width ? "portrait" : "landscape";
    setOrientations((prev) => (prev[id] === next ? prev : { ...prev, [id]: next }));
  };

  return (
    <div className="space-y-6">
      {/* Minimal Header Bar — no outer box */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="font-display text-lg font-extrabold text-[var(--color-ink)] sm:text-xl">
            {demo.title}
          </h3>
          {demo.originalPhotoUrl && (
            <a
              href={demo.originalPhotoUrl}
              target="_blank"
              rel="nofollow noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-sage-ink)] underline decoration-[var(--color-sage-border)] underline-offset-4 transition hover:text-[var(--color-accent)]"
            >
              {isRu ? "Оригинал на" : "Оригінал на"} {demo.sourceName}
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          )}
        </div>

        {items.length > 1 && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[var(--color-muted)]">
              {safeIndex + 1} / {items.length}
            </span>
            <button
              type="button"
              onClick={goPrev}
              aria-label={isRu ? "Предыдущий пример" : "Попередній приклад"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-rule)] bg-[var(--color-surface)] text-[var(--color-ink)] transition hover:border-[var(--color-sage-ink)]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={isRu ? "Следующий пример" : "Наступний приклад"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-rule)] bg-[var(--color-surface)] text-[var(--color-ink)] transition hover:border-[var(--color-sage-ink)]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Adaptive Side-by-Side Before -> After (expands naturally for tall portraits!) */}
      <div className={isPortrait ? "relative mx-auto max-w-3xl" : "relative"}>
        <div
          className={
            demo.posterUrl
              ? isPortrait
                ? "grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6"
                : "grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6"
              : "mx-auto max-w-2xl"
          }
        >
          {demo.posterUrl && (
            <figure className="relative overflow-hidden rounded-[24px] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
              <img
                src={demo.posterUrl}
                alt={demo.title}
                onLoad={(e) =>
                  recordOrientation(demo.id, e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)
                }
                className="block h-auto w-full"
              />
              <span className="pointer-events-none absolute left-3.5 top-3.5 rounded-full bg-[var(--color-surface)]/92 px-3 py-1 text-xs font-semibold text-[var(--color-ink)] shadow-xs">
                {isRu ? "Было · исходное фото" : "Було · вихідне фото"}
              </span>
            </figure>
          )}

          <figure className="relative overflow-hidden rounded-[24px] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
            <video
              key={demo.id}
              src={demo.videoUrl}
              poster={demo.posterUrl || undefined}
              aria-label={demo.title}
              controls
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              onLoadedMetadata={(e) =>
                recordOrientation(demo.id, e.currentTarget.videoWidth, e.currentTarget.videoHeight)
              }
              className="block h-auto w-full"
            />
            <span className="pointer-events-none absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full bg-[var(--color-sage-ink)] px-3 py-1 text-xs font-semibold text-[var(--color-surface)] shadow-xs">
              <Play className="h-3 w-3 fill-current" aria-hidden="true" />
              {isRu ? "Стало · ожившее видео" : "Стало · оживлене відео"}
            </span>
          </figure>
        </div>

        {/* Center connecting arrow */}
        {demo.posterUrl && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute left-1/2 top-1/2 z-10 hidden h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[var(--color-sage-border)] bg-[var(--color-surface)] text-[var(--color-sage-ink)] shadow-md ${
              isPortrait ? "sm:flex" : "md:flex"
            }`}
          >
            <ArrowRight className="h-4 w-4" />
          </div>
        )}
      </div>

      {demo.note && (
        <p className="flex items-start gap-2 text-xs leading-relaxed text-[var(--color-ink-2)] sm:text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-sage-ink)]" aria-hidden="true" />
          <span className="whitespace-pre-line">{demo.note}</span>
        </p>
      )}

      {/* Bare Visual Thumbnail Filmstrip — zero nested boxes */}
      {items.length > 1 && (
        <div
          role="listbox"
          aria-label={isRu ? "Галерея примеров оживления фото" : "Галерея прикладів оживлення фото"}
          className="grid grid-cols-3 gap-3 sm:grid-cols-6"
        >
          {items.map((item, idx) => {
            const active = idx === safeIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={active}
                aria-pressed={active}
                onClick={() => setSelectedIndex(idx)}
                className="group flex flex-col text-left focus-visible:rounded-2xl"
              >
                <div
                  className={`relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[var(--color-paper-2)] transition ${
                    active
                      ? "ring-2 ring-[var(--color-sage-ink)] ring-offset-2 ring-offset-[var(--color-paper)]"
                      : "opacity-80 group-hover:opacity-100"
                  }`}
                >
                  {item.posterUrl ? (
                    <img
                      src={item.posterUrl}
                      alt={item.title}
                      loading="lazy"
                      className="h-full w-full scale-[1.03] object-cover transition duration-300 group-hover:scale-108"
                    />
                  ) : (
                    <video
                      src={item.videoUrl}
                      muted
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover"
                    />
                  )}
                  <span
                    className={`absolute bottom-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full shadow-xs ${
                      active
                        ? "bg-[var(--color-sage-ink)] text-[var(--color-surface)]"
                        : "bg-[var(--color-surface)]/90 text-[var(--color-ink)]"
                    }`}
                  >
                    <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                  </span>
                </div>
                <span
                  className={`mt-2 line-clamp-1 text-xs font-semibold transition ${
                    active ? "text-[var(--color-sage-ink)]" : "text-[var(--color-ink-2)] group-hover:text-[var(--color-ink)]"
                  }`}
                >
                  {item.title}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

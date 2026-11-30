"use client";

import { useState } from "react";
import { ExternalLink, Info } from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import type { PhotoAnimationDemo } from "@/lib/cms-content";

export function PhotoAnimationShowcase({ items }: { items: PhotoAnimationDemo[] }) {
  const { lang } = useLanguage();
  const [selectedId, setSelectedId] = useState<string>();
  const demo = items.find((item) => item.id === selectedId) ?? items[0];
  if (!demo) return null;

  const isRu = lang === "ru";
  const mediaClass = "aspect-[4/3] w-full bg-[#090e1a] object-contain";
  return (
    <div className="space-y-5 rounded-3xl border border-amber-200/20 bg-[#121a30]/90 p-5 shadow-2xl sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-serif-book text-xl font-bold text-white sm:text-2xl">{demo.title}</h3>
        <a
          href={demo.originalPhotoUrl}
          target="_blank"
          rel="nofollow noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-sm font-medium text-amber-100 hover:bg-white/10"
        >
          {isRu ? "Оригинал на" : "Оригінал на"} {demo.sourceName}
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>
      <div className={demo.posterUrl ? "grid gap-4 sm:grid-cols-2" : "mx-auto max-w-2xl"}>
        {demo.posterUrl && (
          <figure className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1428]">
            <img src={demo.posterUrl} alt={demo.title} className={mediaClass} loading="lazy" />
            <figcaption className="px-4 py-3 text-sm text-slate-200">
              {isRu ? "Исходное фото" : "Вихідне фото"}
            </figcaption>
          </figure>
        )}
        <figure className="overflow-hidden rounded-2xl border border-amber-200/25 bg-[#0d1428]">
          <video
            key={demo.id}
            src={demo.videoUrl}
            poster={demo.posterUrl || undefined}
            className={mediaClass}
            aria-label={demo.title}
            controls
            playsInline
            preload="none"
          />
          <figcaption className="px-4 py-3 text-sm font-medium text-amber-100">
            {isRu ? "Готовый ролик" : "Готовий ролик"}
          </figcaption>
        </figure>
      </div>
      {demo.note && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/20 bg-amber-300/5 px-4 py-3 text-sm leading-relaxed text-amber-50">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
          <p className="whitespace-pre-line">{demo.note}</p>
        </div>
      )}
      {items.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === demo.id}
              onClick={() => setSelectedId(item.id)}
              className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-amber-300/50 aria-pressed:border-amber-300 aria-pressed:bg-amber-400 aria-pressed:text-[#0b1020]"
            >
              {item.title}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

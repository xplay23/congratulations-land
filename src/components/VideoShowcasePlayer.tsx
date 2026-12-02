"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, PlayCircle, User, Volume2 } from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { DEMO_VIDEOS, type DemoVideoItem } from "@/lib/site-content";
import type { Lang } from "@/lib/types";

export function VideoShowcasePlayer({
  showOrderCta = true,
  videos,
  compact = false,
}: {
  showOrderCta?: boolean;
  videos?: DemoVideoItem[];
  compact?: boolean;
}) {
  const { lang, l } = useLanguage();
  const isUk = lang === "uk";
  const items = videos && videos.length > 0 ? videos : DEMO_VIDEOS;
  const [selectedDemo, setSelectedDemo] = useState<Lang>(lang);

  useEffect(() => {
    setSelectedDemo(lang);
  }, [lang]);

  const active =
    items.find((v) => v.id === selectedDemo) ?? items[0];

  if (compact) {
    return (
      <div className="space-y-4 rounded-3xl border border-[var(--color-sky-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--color-sky-ink)]">
            <Volume2 className="h-4 w-4" />
            <span>
              {isUk ? "Приклад ролика зі звуком" : "Пример ролика со звуком"} · {active.duration}
            </span>
          </div>
          {items.length > 1 && (
            <div className="flex gap-1.5">
              {items.map((item) => {
                const activeTab = item.id === active.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={activeTab}
                    onClick={() => setSelectedDemo(item.id)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      activeTab
                        ? "bg-[var(--color-sky-ink)] text-[var(--color-surface)]"
                        : "bg-[var(--color-sky-bg)] text-[var(--color-sky-ink)] hover:bg-[var(--color-sky-border)]"
                    }`}
                  >
                    {item.lang === "uk" ? "UA" : "RU"}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="overflow-hidden rounded-2xl border border-[var(--color-rule)] bg-[var(--color-ink)]">
          <div className="relative aspect-video w-full">
            <video
              key={active.videoUrl}
              src={active.videoUrl}
              poster={active.posterUrl}
              controls
              playsInline
              preload="metadata"
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--color-paper)] px-4 py-3 text-xs text-[var(--color-ink-2)]">
          <span>
            <strong className="font-semibold text-[var(--color-ink)]">{active.recipientName}</strong>, {active.age}
          </span>
          <span className="text-[var(--color-muted)]">«{active.achievement}»</span>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[28px] border border-[var(--color-sky-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)] sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-rule-2)] pb-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-full bg-[var(--color-sky-bg)] px-3.5 py-1 text-xs font-semibold text-[var(--color-sky-ink)]">
            <PlayCircle className="h-3.5 w-3.5" />
            {isUk
              ? "Живий приклад готового відео зі звуком"
              : "Живой пример готового видео со звуком"}
          </div>
          <h3 className="font-display text-xl font-extrabold text-[var(--color-ink)] sm:text-2xl">
            {isUk
              ? "Як виглядає персональне відео від Святого Миколая"
              : "Как выглядит персональное видео от Святого Николая"}
          </h3>
        </div>

        <div className="flex flex-wrap gap-2">
          {items.map((item) => {
            const activeTab = item.id === active.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={activeTab}
                onClick={() => setSelectedDemo(item.id)}
                className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
                  activeTab
                    ? "border-[var(--color-sky-ink)] bg-[var(--color-sky-ink)] text-[var(--color-surface)]"
                    : "border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)] hover:border-[var(--color-sky-ink)] hover:text-[var(--color-ink)]"
                }`}
              >
                {item.label[lang]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-center">
        <div className="overflow-hidden rounded-2xl border border-[var(--color-rule)] bg-[var(--color-ink)] shadow-md">
          <div className="relative aspect-video w-full">
            <video
              key={active.videoUrl}
              src={active.videoUrl}
              poster={active.posterUrl}
              controls
              playsInline
              preload="metadata"
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        <div className="flex flex-col justify-between space-y-5 rounded-2xl border border-[var(--color-rule-2)] bg-[var(--color-paper)] p-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 text-xs text-[var(--color-sky-ink)]">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Volume2 className="h-4 w-4" />
                {isUk ? "Іменне звернення й музика" : "Именное обращение и музыка"}
              </span>
              <span className="rounded-full bg-[var(--color-surface)] px-2.5 py-0.5 font-semibold text-[var(--color-ink-2)]">
                {active.duration}
              </span>
            </div>

            <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
              {active.audienceNote[lang]}
            </p>

            <div className="space-y-2.5 rounded-xl border border-[var(--color-rule-2)] bg-[var(--color-surface)] p-4 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--color-ink)]">
                <User className="h-3.5 w-3.5 text-[var(--color-sky-ink)]" />
                {isUk
                  ? "Дані, передані у цьому прикладі:"
                  : "Данные, переданные в этом примере:"}
              </div>
              <dl className="space-y-1.5 text-[var(--color-ink-2)]">
                <div className="flex justify-between gap-3">
                  <dt className="text-[var(--color-muted)]">{isUk ? "Ім’я:" : "Имя:"}</dt>
                  <dd className="font-semibold text-[var(--color-ink)]">{active.recipientName}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[var(--color-muted)]">{isUk ? "Вік:" : "Возраст:"}</dt>
                  <dd className="font-semibold text-[var(--color-ink)]">{active.age}</dd>
                </div>
                <div className="border-t border-[var(--color-rule-2)] pt-2">
                  <dt className="text-[var(--color-muted)]">
                    {isUk ? "Досягнення / подія:" : "Достижение / повод:"}
                  </dt>
                  <dd className="mt-0.5 font-medium text-[var(--color-ink)]">
                    «{active.achievement}»
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {showOrderCta && (
            <Link
              href={l("/create/video")}
              className="btn-primary w-full px-5 py-3 text-sm"
            >
              {isUk ? "Замовити таке відео" : "Создать такое видео"}
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

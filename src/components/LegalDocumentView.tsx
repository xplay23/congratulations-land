"use client";

import Link from "next/link";
import { ArrowRight, Settings2 } from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { openCookieSettings } from "@/components/CookieConsent";
import { LEGAL_PAGES, type LegalPageItem } from "@/lib/site-content";

export function LegalDocumentView({
  pageKey,
}: {
  pageKey: LegalPageItem["slug"];
}) {
  const { lang, l } = useLanguage();
  const isUk = lang === "uk";
  const doc = LEGAL_PAGES[pageKey];

  return (
    <article className="mx-auto max-w-3xl space-y-8 pb-2">
      <Breadcrumbs items={[{ label: doc.h1 }]} />

      <header className="space-y-3 rounded-[32px] border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-7 sm:p-10">
        <span className="inline-flex rounded-full bg-[var(--color-surface)] px-3.5 py-1 text-xs font-semibold text-[var(--color-accent)]">
          {doc.eyebrow[lang]}
        </span>
        <h1 className="font-display text-3xl font-extrabold text-[var(--color-ink)] sm:text-4xl">
          {doc.h1[lang]}
        </h1>
        <p className="text-base leading-relaxed text-[var(--color-ink-2)]">
          {doc.description[lang]}
        </p>
      </header>

      <div className="tactile-card space-y-6 p-6 sm:p-10">
        {doc.sections.map((section, idx) => (
          <section key={idx} className="space-y-2">
            {section.title && (
              <h2 className="font-display text-xl font-extrabold text-[var(--color-ink)]">
                {section.title[lang]}
              </h2>
            )}
            {section.text[lang].split("\n\n").map((paragraph, index) => (
              <p key={index} className="text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
                {paragraph}
              </p>
            ))}
          </section>
        ))}

        <div className="flex flex-wrap gap-3 border-t border-[var(--color-rule-2)] pt-6">
          {pageKey === "konfidentsiynist" && (
            <button
              type="button"
              onClick={() => openCookieSettings()}
              className="btn-secondary px-4 py-2.5 text-xs"
            >
              <Settings2 className="h-4 w-4 text-[var(--color-accent)]" />
              {isUk ? "Налаштувати cookies" : "Настроить cookies"}
            </button>
          )}
          <Link
            href={l("/#gifts")}
            className="btn-primary px-5 py-2.5 text-xs"
          >
            {isUk ? "Обрати подарунок" : "Выбрать подарок"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}

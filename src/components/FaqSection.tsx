"use client";

import { Plus } from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import type { BilingualText } from "@/lib/site-content";

export type FaqEntry =
  | { q: BilingualText; a: BilingualText }
  | { id?: string; question: string; answer: string };

function resolvePair(
  item: FaqEntry,
  lang: "uk" | "ru"
): { key: string; question: string; answer: string } {
  if ("question" in item) {
    return {
      key: item.id || item.question,
      question: item.question,
      answer: item.answer,
    };
  }
  return {
    key: item.q.uk,
    question: item.q[lang],
    answer: item.a[lang],
  };
}

export function FaqSection({
  items,
  title,
  subtitle,
}: {
  items: FaqEntry[];
  title?: BilingualText;
  subtitle?: BilingualText;
}) {
  const { lang } = useLanguage();
  const isUk = lang === "uk";

  if (!items.length) return null;

  const heading =
    title?.[lang] || (isUk ? "Питання та відповіді" : "Частые вопросы");
  const sub =
    subtitle?.[lang] ||
    (isUk ? "Відповідаємо прямо й без дрібного шрифту." : "Отвечаем прямо и без мелкого шрифта.");

  const resolved = items.map((item) => resolvePair(item, lang));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: resolved.map((item) => ({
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
        <h2 className="font-display text-3xl font-extrabold text-[var(--color-ink)] sm:text-4xl">
          {heading}
        </h2>
        <p className="mx-auto max-w-xl text-base leading-relaxed text-[var(--color-ink-2)]">
          {sub}
        </p>
      </div>

      <div className="divide-y divide-[var(--color-rule-2)] rounded-3xl border border-[var(--color-rule)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
        {resolved.map((item) => (
          <details key={item.key} className="group p-5 sm:p-6">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold text-[var(--color-ink)] transition hover:text-[var(--color-accent)]">
              <span>{item.question}</span>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-paper)] text-[var(--color-accent)] transition group-open:bg-[var(--color-accent-soft)]">
                <Plus className="h-4 w-4 transition-transform duration-200 group-open:rotate-45" />
              </span>
            </summary>
            <p className="mt-3.5 max-w-[64ch] text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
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

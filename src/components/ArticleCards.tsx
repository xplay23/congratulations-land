"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { BLOG_HUBS, type BlogArticleItem } from "@/lib/site-content";
import type { CmsBlogPostItem } from "@/lib/cms-content";

type ArticleCardInput = CmsBlogPostItem | BlogArticleItem;

function normalizeCard(article: ArticleCardInput, lang: "uk" | "ru") {
  if ("hubSlug" in article) {
    return {
      slug: article.slug,
      hubSlug: article.hubSlug,
      hubLabel: article.hubLabel,
      readTime: article.readTime,
      title: article.title,
      lead: article.lead || article.excerpt,
    };
  }
  const hub = BLOG_HUBS.find((h) => h.slug === article.hub);
  return {
    slug: article.slug,
    hubSlug: article.hub,
    hubLabel: hub?.label[lang] || article.hub,
    readTime: article.readTime[lang],
    title: article.title[lang],
    lead: article.lead[lang],
  };
}

export function ArticleCards({ articles }: { articles: ArticleCardInput[] }) {
  const { lang, l } = useLanguage();

  return (
    <div className="grid gap-5 md:grid-cols-3">
      {articles.map((raw) => {
        const article = normalizeCard(raw, lang);
        return (
          <Link
            key={`${article.hubSlug}-${article.slug}`}
            href={l(`/blog/${article.hubSlug}/${article.slug}`)}
            className="tactile-card tactile-card-interactive group flex flex-col justify-between p-6"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="rounded-full bg-[var(--color-paper-2)] px-3 py-1 font-semibold text-[var(--color-ink)]">
                  {article.hubLabel}
                </span>
                <span className="text-[var(--color-muted)]">{article.readTime}</span>
              </div>
              <h3 className="font-display text-lg font-extrabold leading-snug text-[var(--color-ink)] transition group-hover:text-[var(--color-accent)]">
                {article.title}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                {article.lead}
              </p>
            </div>

            <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-accent)]">
              {lang === "uk" ? "Читати статтю" : "Читать статью"}
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </Link>
        );
      })}
    </div>
  );
}

"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Calendar, Tag, User } from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ArticleCards } from "@/components/ArticleCards";
import type {
  CmsBlogCategoryItem,
  CmsBlogPostItem,
  CmsServiceItem,
} from "@/lib/cms-content";

export function BlogIndexView({
  categories,
  posts,
  hub,
  targetService,
}: {
  categories: CmsBlogCategoryItem[];
  posts: CmsBlogPostItem[];
  hub?: CmsBlogCategoryItem;
  targetService?: CmsServiceItem;
}) {
  const { lang, l } = useLanguage();
  const isUk = lang === "uk";

  return (
    <div className="space-y-10 pb-2">
      <div>
        <Breadcrumbs
          items={
            hub
              ? [{ label: "Блог", href: "/blog" }, { label: hub.label }]
              : [{ label: "Блог" }]
          }
        />

        <header className="space-y-3 rounded-[32px] border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-7 sm:p-11">
          <span className="inline-flex rounded-full bg-[var(--color-surface)] px-3.5 py-1 text-xs font-semibold text-[var(--color-accent)]">
            {isUk ? "Ідеї та поради батькам" : "Идеи и советы родителям"}
          </span>
          <h1 className="font-display text-3xl font-extrabold text-[var(--color-ink)] sm:text-5xl">
            {hub
              ? hub.h1
              : isUk
                ? "Блог про теплі привітання та казки"
                : "Блог о тёплых поздравлениях и сказках"}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[var(--color-ink-2)]">
            {hub
              ? hub.description
              : isUk
                ? "Ідеї, теплі слова й маленькі деталі, з яких починаються особисті подарунки для дітей та близьких."
                : "Идеи, тёплые слова и маленькие детали, с которых начинаются личные подарки для детей и близких."}
          </p>
        </header>
      </div>

      {/* Hub Filter Tabs */}
      <nav
        aria-label={isUk ? "Теми блогу" : "Темы блога"}
        className="flex flex-wrap gap-2"
      >
        <Link
          href={l("/blog")}
          className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
            !hub
              ? "border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-surface)]"
              : "border-[var(--color-rule)] bg-[var(--color-surface)] text-[var(--color-ink-2)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]"
          }`}
        >
          {isUk ? "Усі історії" : "Все истории"}
        </Link>
        {categories.map((h) => {
          const active = h.slug === hub?.slug;
          return (
            <Link
              key={h.slug}
              href={l(`/blog/${h.slug}`)}
              className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
                active
                  ? "border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-surface)]"
                  : "border-[var(--color-rule)] bg-[var(--color-surface)] text-[var(--color-ink-2)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]"
              }`}
            >
              {h.label}
            </Link>
          );
        })}
      </nav>

      {posts.length > 0 ? (
        <ArticleCards articles={posts} />
      ) : (
        <div className="tactile-card space-y-3 p-10 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-[var(--color-accent)]" />
          <h2 className="font-display text-xl font-extrabold text-[var(--color-ink)]">
            {isUk ? "Нові історії вже в роботі" : "Новые истории уже готовятся"}
          </h2>
          <p className="text-sm text-[var(--color-ink-2)]">
            {isUk
              ? "Готуємо добірку порад і прикладів для цієї теми."
              : "Готовим подборку советов и примеров для этой темы."}
          </p>
          <div className="pt-2">
            <Link
              href={l("/blog")}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-accent)] hover:underline"
            >
              {isUk
                ? "Переглянути опубліковані матеріали"
                : "Посмотреть опубликованные материалы"}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}

      {hub && targetService && (
        <section className="flex flex-col justify-between gap-4 rounded-[28px] border border-[var(--color-butter-border)] bg-[var(--color-butter-bg)] p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="space-y-1.5">
            <h2 className="font-display text-xl font-extrabold text-[var(--color-ink)] sm:text-2xl">
              {isUk
                ? "А якщо подарувати власну історію?"
                : "А если подарить собственную историю?"}
            </h2>
            <p className="text-sm text-[var(--color-ink-2)]">
              {targetService.shortDescription}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2.5">
            <Link
              href={l(`/${targetService.slug}`)}
              className="btn-secondary px-4 py-2.5 text-xs"
            >
              {targetService.label}
            </Link>
            {targetService.ctaOrderUrl && targetService.status === "active" && (
              <Link
                href={l(targetService.ctaOrderUrl)}
                className="btn-primary px-5 py-2.5 text-xs"
              >
                {isUk ? "Замовити" : "Заказать"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

export function BlogArticleView({
  article,
  hub,
  ctaService,
  otherArticles,
}: {
  article: CmsBlogPostItem;
  hub?: CmsBlogCategoryItem;
  ctaService?: CmsServiceItem;
  otherArticles: CmsBlogPostItem[];
}) {
  const { lang, l } = useLanguage();
  const isUk = lang === "uk";

  return (
    <div className="space-y-12 pb-2">
      <article className="mx-auto max-w-3xl space-y-8">
        <Breadcrumbs
          items={[
            { label: "Блог", href: "/blog" },
            ...(hub ? [{ label: hub.label, href: `/blog/${hub.slug}` }] : []),
            { label: article.title },
          ]}
        />

        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="rounded-full bg-[var(--color-accent-soft)] px-3 py-1 font-semibold text-[var(--color-accent)]">
              {hub?.label || article.hubLabel} · {article.readTime}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[var(--color-muted)]">
              <Calendar className="h-3.5 w-3.5" />
              {isUk ? "Оновлено" : "Обновлено"} {article.publishedAt}
            </span>
            {article.authorName && (
              <span className="inline-flex items-center gap-1.5 text-[var(--color-muted)]">
                <User className="h-3.5 w-3.5" />
                {article.authorName}
              </span>
            )}
          </div>

          <h1 className="font-display text-3xl font-extrabold leading-[1.12] text-[var(--color-ink)] sm:text-5xl">
            {article.title}
          </h1>

          {article.lead && (
            <p className="text-base leading-relaxed text-[var(--color-ink-2)] sm:text-lg">
              {article.lead}
            </p>
          )}
        </header>

        {article.coverImageUrl && (
          <div className="overflow-hidden rounded-3xl border border-[var(--color-rule)] bg-[var(--color-surface)] p-2 shadow-[var(--shadow-card)]">
            <img
              src={article.coverImageUrl}
              alt={article.title}
              className="aspect-[16/9] w-full rounded-2xl object-cover"
            />
          </div>
        )}

        <div className="tactile-card space-y-6 p-6 sm:p-10">
          {article.contentHtml ? (
            <div
              className="space-y-4 text-base leading-relaxed text-[var(--color-ink-2)] [&_a]:font-semibold [&_a]:text-[var(--color-accent)] [&_a]:underline [&_blockquote]:rounded-r-xl [&_blockquote]:border-l-4 [&_blockquote]:border-[var(--color-accent)] [&_blockquote]:bg-[var(--color-paper)] [&_blockquote]:px-4 [&_blockquote]:py-3 [&_blockquote]:text-[var(--color-ink)] [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-extrabold [&_h2]:text-[var(--color-ink)] [&_h3]:mt-6 [&_h3]:font-display [&_h3]:text-xl [&_h3]:font-extrabold [&_h3]:text-[var(--color-ink)] [&_li]:my-1.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:leading-relaxed [&_strong]:font-semibold [&_strong]:text-[var(--color-ink)] [&_ul]:list-disc [&_ul]:pl-5"
              dangerouslySetInnerHTML={{ __html: article.contentHtml }}
            />
          ) : (
            (article.sectionsFallback ?? []).map((section) => (
              <section key={section.title} className="space-y-2">
                <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)]">
                  {section.title}
                </h2>
                <p className="text-base leading-relaxed text-[var(--color-ink-2)]">
                  {section.text}
                </p>
              </section>
            ))
          )}

          {article.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-t border-[var(--color-rule-2)] pt-5">
              <Tag className="h-3.5 w-3.5 text-[var(--color-accent)]" />
              {article.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-[var(--color-paper)] px-3 py-1 text-xs font-medium text-[var(--color-ink-2)]"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {ctaService && (
          <aside className="flex flex-col justify-between gap-4 rounded-[28px] border border-[var(--color-butter-border)] bg-[var(--color-butter-bg)] p-6 sm:flex-row sm:items-center sm:p-7">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-extrabold text-[var(--color-ink)]">
                {ctaService.title}
              </h2>
              <p className="text-sm text-[var(--color-ink-2)]">
                {ctaService.shortDescription}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Link
                href={l(`/${ctaService.slug}`)}
                className="btn-secondary px-4 py-2.5 text-xs"
              >
                {isUk ? "Детальніше" : "Подробнее"}
              </Link>
              {ctaService.ctaOrderUrl && ctaService.status === "active" && (
                <Link
                  href={l(ctaService.ctaOrderUrl)}
                  className="btn-primary px-5 py-2.5 text-xs"
                >
                  {isUk ? "Замовити" : "Заказать"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </aside>
        )}

        {hub && (
          <div>
            <Link
              href={l(`/blog/${hub.slug}`)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-accent)] hover:underline"
            >
              {isUk
                ? `Усі матеріали розділу «${hub.label}»`
                : `Все материалы раздела «${hub.label}»`}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </article>

      {otherArticles.length > 0 && (
        <section className="space-y-6">
          <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
            {isUk ? "Ще трохи натхнення" : "Ещё из блога"}
          </h2>
          <ArticleCards articles={otherArticles} />
        </section>
      )}
    </div>
  );
}

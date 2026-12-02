"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  ImagePlay,
  Info,
  Sparkles,
  Tag,
  User,
  Video,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ArticleCards } from "@/components/ArticleCards";
import { SectionIndexEyebrow } from "@/components/SectionIndexEyebrow";
import { HandUnderline, IconStorybook } from "@/components/TactileIcons";
import type {
  CmsBlogCategoryItem,
  CmsBlogPostItem,
  CmsServiceItem,
} from "@/lib/cms-content";

function renderBlogHeading(text: string): ReactNode {
  const match = text.match(/(поздравлениях\s+и\s+сказках|привітання\s+та\s+казки)/i);
  if (!match || match.index === undefined) return text;
  const before = text.slice(0, match.index);
  const phrase = match[0];
  const after = text.slice(match.index + phrase.length);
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

function getHubTabIcon(slug: string, active: boolean) {
  const cls = `h-3.5 w-3.5 shrink-0 ${active ? "text-[var(--color-accent-ink)]" : "text-[var(--color-accent)]"}`;
  if (/mykolaj|nikolaj|video/i.test(slug)) return <Video className={cls} aria-hidden="true" />;
  if (/kazk|skazk|book/i.test(slug)) return <BookOpen className={cls} aria-hidden="true" />;
  if (/foto|photo/i.test(slug)) return <ImagePlay className={cls} aria-hidden="true" />;
  return <Sparkles className={cls} aria-hidden="true" />;
}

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

  const heading = hub
    ? hub.h1
    : isUk
      ? "Блог про теплі привітання та казки"
      : "Блог о тёплых поздравлениях и сказках";

  return (
    <div className="space-y-12 pb-2 sm:space-y-16">
      {/* Open-Desk Warm Editorial Header */}
      <section className="pt-1 sm:pt-2">
        <Breadcrumbs
          items={
            hub
              ? [{ label: "Блог", href: "/blog" }, { label: hub.label }]
              : [{ label: "Блог" }]
          }
        />

        <div className="mt-4 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <header className="max-w-3xl space-y-4">
            <SectionIndexEyebrow
              number="01"
              label={isUk ? "Ідеї та поради батькам" : "Идеи и советы родителям"}
              accentClass="text-[var(--color-accent)]"
            />
            <h1 className="font-display text-3xl font-extrabold leading-[1.08] text-[var(--color-ink)] sm:text-5xl">
              <IconStorybook className="mr-2.5 inline-block h-9 w-9 align-[-0.18em] sm:mr-3 sm:h-11 sm:w-11" />
              {renderBlogHeading(heading)}
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-[var(--color-ink-2)] sm:text-lg">
              {hub
                ? hub.description
                : isUk
                  ? "Ідеї, теплі слова й маленькі деталі, з яких починаються особисті подарунки для дітей та близьких."
                  : "Идеи, тёплые слова и маленькие детали, с которых начинаются личные подарки для детей и близких."}
            </p>
          </header>

          {/* Hub Filter Tabs aligned cleanly */}
          <nav
            aria-label={isUk ? "Теми блогу" : "Темы блога"}
            className="flex shrink-0 flex-wrap gap-2"
          >
            <Link
              href={l("/blog")}
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                !hub
                  ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-accent-ink)] shadow-xs"
                  : "border-[var(--color-rule)] bg-[var(--color-surface)] text-[var(--color-ink-2)] hover:border-[var(--color-accent)] hover:text-[var(--color-ink)]"
              }`}
            >
              <Sparkles
                className={`h-3.5 w-3.5 shrink-0 ${
                  !hub ? "text-[var(--color-accent-ink)]" : "text-[var(--color-accent)]"
                }`}
                aria-hidden="true"
              />
              {isUk ? "Усі історії" : "Все истории"}
            </Link>
            {categories.map((h) => {
              const active = h.slug === hub?.slug;
              return (
                <Link
                  key={h.slug}
                  href={l(`/blog/${h.slug}`)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                    active
                      ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-accent-ink)] shadow-xs"
                      : "border-[var(--color-rule)] bg-[var(--color-surface)] text-[var(--color-ink-2)] hover:border-[var(--color-accent)] hover:text-[var(--color-ink)]"
                  }`}
                >
                  {getHubTabIcon(h.slug, active)}
                  {h.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </section>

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

      {/* Hub-specific CTA or Warm General Gift CTA Banner */}
      {hub && targetService ? (
        <section className="hero-butter-pattern flex flex-col justify-between gap-5 rounded-[32px] border border-[var(--color-butter-border)] p-7 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:p-10">
          <div className="space-y-2">
            <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
              {isUk
                ? "А якщо подарувати власну історію?"
                : "А если подарить собственную историю?"}
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
              {targetService.shortDescription}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2.5">
            <Link
              href={l(`/${targetService.slug}`)}
              className="btn-secondary px-5 py-3 text-sm"
            >
              <Info className="h-4 w-4 text-[var(--color-butter-ink)]" aria-hidden="true" />
              {targetService.label}
            </Link>
            {targetService.ctaOrderUrl && targetService.status === "active" && (
              <Link
                href={l(targetService.ctaOrderUrl)}
                className="btn-primary px-6 py-3 text-sm"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {isUk ? "Створити" : "Создать"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        </section>
      ) : (
        <section className="cta-banner-pattern relative overflow-hidden rounded-[32px] border border-[var(--color-butter-border)] px-6 py-10 text-center shadow-[var(--shadow-card)] sm:px-12 sm:py-14">
          <div className="mx-auto max-w-2xl space-y-5">
            <h2 className="font-display text-3xl font-extrabold text-[var(--color-ink)] sm:text-4xl">
              {isUk
                ? "Готові перетворити ідею на персональний подарунок?"
                : "Готовы превратить идею в персональный подарок?"}
            </h2>
            <p className="text-base leading-relaxed text-[var(--color-ink-2)]">
              {isUk
                ? "Оберіть формат — заповнення займе пару хвилин, а готовий результат ви побачите ще до оплати."
                : "Выберите формат — заполнение займёт пару минут, а готовый результат вы увидите ещё до оплаты."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link href={l("/create/video")} className="btn-primary px-6 py-3.5 text-sm">
                <Video className="h-4 w-4" aria-hidden="true" />
                {isUk ? "Відео від Миколая" : "Видео от Николая"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href={l("/create/storybook")} className="btn-secondary px-6 py-3.5 text-sm">
                <BookOpen className="h-4 w-4 text-[var(--color-butter-ink)]" aria-hidden="true" />
                {isUk ? "Іменна казка PDF" : "Именная сказка PDF"}
              </Link>
              <Link href={l("/create/photo-animation")} className="btn-secondary px-6 py-3.5 text-sm">
                <ImagePlay className="h-4 w-4 text-[var(--color-sage-ink)]" aria-hidden="true" />
                {isUk ? "Оживити фото" : "Оживить фото"}
              </Link>
            </div>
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
    <div className="space-y-14 pb-2">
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
            <span className="rounded-full bg-[var(--color-sky-bg)] px-3.5 py-1 font-semibold text-[var(--color-sky-ink)]">
              {hub?.label || article.hubLabel}
            </span>
            <span className="inline-flex items-center gap-1 text-[var(--color-muted)]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {article.readTime}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[var(--color-muted)]">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {isUk ? "Оновлено" : "Обновлено"} {article.publishedAt}
            </span>
            {article.authorName && (
              <span className="inline-flex items-center gap-1.5 text-[var(--color-muted)]">
                <User className="h-3.5 w-3.5" aria-hidden="true" />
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
          <div className="overflow-hidden rounded-[28px] shadow-[var(--shadow-card)]">
            <img
              src={article.coverImageUrl}
              alt={article.title}
              className="aspect-[16/9] w-full object-cover"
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
          <aside className="hero-butter-pattern flex flex-col justify-between gap-5 rounded-[28px] border border-[var(--color-butter-border)] p-6 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:p-8">
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-extrabold text-[var(--color-ink)] sm:text-2xl">
                {ctaService.title}
              </h2>
              <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                {ctaService.shortDescription}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2.5">
              <Link
                href={l(`/${ctaService.slug}`)}
                className="btn-secondary px-4 py-2.5 text-xs"
              >
                <Info className="h-3.5 w-3.5 text-[var(--color-butter-ink)]" aria-hidden="true" />
                {isUk ? "Детальніше" : "Подробнее"}
              </Link>
              {ctaService.ctaOrderUrl && ctaService.status === "active" && (
                <Link
                  href={l(ctaService.ctaOrderUrl)}
                  className="btn-primary px-5 py-2.5 text-xs"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {isUk ? "Створити" : "Создать"}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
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

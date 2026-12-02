"use client";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { RenderBlocks } from "@/components/RenderBlocks";
import type {
  CmsBlogPostItem,
  CmsPageItem,
  CmsServiceItem,
  CmsShowcasesBundle,
} from "@/lib/cms-content";

export function CmsPageView({
  page,
  services = [],
  showcases,
  articles = [],
}: {
  page: CmsPageItem;
  services?: CmsServiceItem[];
  showcases?: CmsShowcasesBundle;
  articles?: CmsBlogPostItem[];
}) {
  return (
    <div className="space-y-10 pb-2">
      <div>
        <Breadcrumbs items={[{ label: page.title }]} />
        <header className="space-y-3 rounded-[32px] border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-7 sm:p-11">
          {page.eyebrow && (
            <span className="inline-flex rounded-full bg-[var(--color-surface)] px-3.5 py-1 text-xs font-semibold text-[var(--color-accent)]">
              {page.eyebrow}
            </span>
          )}
          <h1 className="font-display text-3xl font-extrabold text-[var(--color-ink)] sm:text-5xl">
            {page.h1}
          </h1>
          {page.subtitle && (
            <p className="max-w-2xl text-base leading-relaxed text-[var(--color-ink-2)]">
              {page.subtitle}
            </p>
          )}
        </header>
      </div>

      <RenderBlocks
        blocks={page.sections}
        services={services}
        showcases={showcases}
        articles={articles}
      />
    </div>
  );
}

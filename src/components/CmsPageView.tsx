"use client";

import type { ReactNode } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { RenderBlocks } from "@/components/RenderBlocks";
import { SectionIndexEyebrow } from "@/components/SectionIndexEyebrow";
import { HandUnderline } from "@/components/TactileIcons";
import type {
  CmsBlogPostItem,
  CmsPageItem,
  CmsServiceItem,
  CmsShowcasesBundle,
} from "@/lib/cms-content";

function renderCmsHeading(slug: string, h1: string): ReactNode {
  if (slug !== "tsiny") return h1;
  const match = h1.match(/(Цены|Ціни)/i);
  if (!match || match.index === undefined) return h1;
  const before = h1.slice(0, match.index);
  const phrase = match[0];
  const after = h1.slice(match.index + phrase.length);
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
    <div className="space-y-14 pb-2 sm:space-y-16">
      <section className="pt-1 sm:pt-2">
        <Breadcrumbs items={[{ label: page.title }]} />
        <header className="mt-4 max-w-4xl space-y-4">
          {page.eyebrow && (
            <SectionIndexEyebrow
              number="01"
              label={page.eyebrow}
              accentClass="text-[var(--color-accent)]"
            />
          )}
          <h1 className="font-display text-3xl font-extrabold leading-[1.08] text-[var(--color-ink)] sm:text-5xl">
            {renderCmsHeading(page.slug, page.h1)}
          </h1>
          {page.subtitle && (
            <p className="max-w-3xl text-base leading-relaxed text-[var(--color-ink-2)] sm:text-lg">
              {page.subtitle}
            </p>
          )}
        </header>
      </section>

      <RenderBlocks
        blocks={page.sections}
        services={services}
        showcases={showcases}
        articles={articles}
      />
    </div>
  );
}

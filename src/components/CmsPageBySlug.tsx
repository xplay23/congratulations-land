import { notFound } from "next/navigation";
import { CmsPageView } from "@/components/CmsPageView";
import { ContactForm } from "@/components/ContactForm";
import { LegalDocumentView } from "@/components/LegalDocumentView";
import {
  getCmsPageBySlug,
  getCmsPosts,
  getCmsServices,
  getCmsShowcases,
} from "@/lib/cms-content";
import { getServerLocale } from "@/lib/page-helpers";
import type { LegalPageItem } from "@/lib/site-content";

const LEGAL_SLUGS = new Set<LegalPageItem["slug"]>([
  "pro-nas",
  "oferta",
  "konfidentsiynist",
]);

export async function CmsPageBySlug({ slug }: { slug: string }) {
  const locale = await getServerLocale();
  const [page, services, showcases, posts] = await Promise.all([
    getCmsPageBySlug(slug, locale),
    getCmsServices(locale),
    getCmsShowcases(locale),
    getCmsPosts(locale),
  ]);

  if (page) {
    const sections = slug === "kontakty" && !page.sections.some((block) => block.blockType === "contact-form")
      ? [...page.sections, { id: "contact-form-default", blockType: "contact-form" as const }]
      : page.sections;
    return (
      <CmsPageView
        page={{ ...page, sections }}
        services={services}
        showcases={showcases}
        articles={posts}
      />
    );
  }

  if (slug === "kontakty") {
    return (
      <div className="space-y-10">
        <LegalDocumentView pageKey="kontakty" />
        <ContactForm />
      </div>
    );
  }

  if (LEGAL_SLUGS.has(slug as LegalPageItem["slug"])) {
    return <LegalDocumentView pageKey={slug as LegalPageItem["slug"]} />;
  }

  notFound();
}

import { commitTransaction, createLocalReq, initTransaction, killTransaction } from "payload";
import { buildLexicalFromSections } from "@/lib/lexical-render";
import { LEGAL_PAGES } from "@/lib/site-content";

const offer = LEGAL_PAGES.oferta;
const locales = ["uk", "ru"] as const;

async function main() {
  if (process.env.PAYLOAD_DB_PUSH !== "false") {
    throw new Error("Set PAYLOAD_DB_PUSH=false before updating an existing database.");
  }

  const { getPayload } = await import("@engine/lib/payload");
  const payload = await getPayload();
  const req = await createLocalReq({}, payload);

  try {
    if (!(await initTransaction(req))) {
      throw new Error("Could not start the transaction for both offer translations.");
    }

    for (const locale of locales) {
      const { docs } = await payload.find({
        collection: "pages",
        where: { slug: { equals: offer.slug } },
        limit: 1,
        depth: 0,
        locale,
        fallbackLocale: false,
        req: { ...req },
      });
      const page = docs[0];
      const sections = page?.sections ?? [];
      if (!page || sections.filter((block: { blockType: string }) => block.blockType === "text").length !== 1) {
        throw new Error(`Expected an existing offer page with one text block for ${locale}.`);
      }

      const content = buildLexicalFromSections(offer.sections.map((section) => ({
        title: section.title?.[locale],
        text: section.text[locale],
      })));

      await payload.update({
        collection: "pages",
        id: page.id,
        depth: 0,
        locale,
        fallbackLocale: false,
        req: { ...req },
        data: {
          title: offer.h1[locale],
          h1: offer.h1[locale],
          eyebrow: offer.eyebrow[locale],
          subtitle: offer.description[locale],
          sections: sections.map((block: (typeof sections)[number]) =>
            block.blockType === "text" ? { ...block, content } : block,
          ),
          meta: { ...page.meta, title: offer.title[locale], description: offer.description[locale] },
        },
      });
    }

    await commitTransaction(req);
    console.log("Updated the public offer in uk and ru.");
  } catch (error) {
    await killTransaction(req);
    throw error;
  } finally {
    await payload.destroy();
  }
}

main().then(
  () => process.exit(0),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : "Could not update the public offer.");
    process.exit(1);
  },
);

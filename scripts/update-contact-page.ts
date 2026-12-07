import { getPayload } from "@engine/lib/payload";
import { buildLexicalFromSections } from "@/lib/lexical-render";

async function main() {
  if (process.env.PAYLOAD_DB_PUSH !== "false") {
    throw new Error("Set PAYLOAD_DB_PUSH=false before updating contact page content.");
  }

  const payload = await getPayload();
  try {
    for (const locale of ["uk", "ru"] as const) {
      const { docs: [page] } = await payload.find({
        collection: "pages",
        where: { slug: { equals: "kontakty" } },
        locale,
        fallbackLocale: false,
        limit: 1,
        depth: 0,
      });
      if (!page) throw new Error("The contacts page is missing.");

      const sections = [...(page.sections ?? [])];
      const subtitle = page.subtitle?.trim();
      if (subtitle) {
        sections.unshift({
          blockType: "text",
          blockName: locale === "ru" ? "Вводное описание" : "Вступний опис",
          content: buildLexicalFromSections(subtitle.split(/\r?\n+/).map((text: string) => ({ text }))),
        });
      }

      if (!sections.some((block: { blockType: string }) => block.blockType === "contact-form")) {
        sections.push({ blockType: "contact-form" });
      }

      if (subtitle || sections.length !== (page.sections?.length ?? 0)) {
        await payload.update({
          collection: "pages",
          id: page.id,
          locale,
          fallbackLocale: false,
          depth: 0,
          data: { sections, subtitle: "" },
        });
      }
      console.log(`Verified contact page blocks for ${locale}.`);
    }
  } finally {
    await payload.destroy();
  }
}

main().then(
  () => process.exit(0),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : "Could not update the contact page.");
    process.exit(1);
  },
);

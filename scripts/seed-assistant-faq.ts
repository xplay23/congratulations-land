import { getPayload } from "@engine/lib/payload";
import content from "./assistant-faq.json";

interface FaqItem {
  id?: string | null;
  question: string;
  answer: string;
}

interface ServiceBlock {
  blockType: string;
  items?: FaqItem[];
}

const locales = ["uk", "ru"] as const;
const slugs = Object.keys(content.uk.services) as (keyof typeof content.uk.services)[];

async function main() {
  const payload = await getPayload();
  try {
    const services = await Promise.all(locales.map(async (locale) => ({
      locale,
      docs: (await payload.find({
        collection: "services", where: { slug: { in: slugs } },
        locale, fallbackLocale: false, depth: 0, overrideAccess: true,
      })).docs,
    })));
    for (const { locale, docs } of services) {
      if (docs.length !== slugs.length || docs.some((doc) =>
        (doc.extraBlocks as ServiceBlock[] | undefined)?.filter((block) => block.blockType === "faq").length !== 1
      )) {
        throw new Error(`Expected one existing FAQ block per target service in locale ${locale}`);
      }
    }

    const shared = await Promise.all(locales.map(async (locale) => {
      const doc = await payload.findGlobal({
        slug: "assistant-settings", locale, fallbackLocale: false, depth: 0, overrideAccess: true,
      });
      return (doc.faq ?? []) as FaqItem[];
    }));
    const sharedIds = content.uk.general.map((item, index) => {
      const ukId = shared[0].find(({ question }) => question === item.question)?.id;
      const ruId = shared[1].find(({ question }) => question === content.ru.general[index].question)?.id;
      if (ukId && ruId && ukId !== ruId) throw new Error("The translated shared FAQ has conflicting item IDs");
      return ukId ?? ruId;
    });

    for (const { locale, docs } of services) {
      for (const doc of docs) {
        const items = content[locale].services[doc.slug as keyof typeof content.uk.services];
        const blocks = (doc.extraBlocks as ServiceBlock[]).map((block) => {
          if (block.blockType !== "faq") return block;
          return {
            ...block,
            items: items.map((item) => ({
              ...item, id: block.items?.find(({ question }) => question === item.question)?.id,
            })),
          };
        });
        await payload.update({
          collection: "services", id: doc.id, locale, depth: 0, overrideAccess: true,
          data: { extraBlocks: blocks } as never,
        });
      }
    }

    const uk = await payload.updateGlobal({
      slug: "assistant-settings", locale: "uk", depth: 0, overrideAccess: true,
      data: { faq: [
        ...shared[0].filter(({ id }) => !sharedIds.includes(id)),
        ...content.uk.general.map((item, index) => ({ ...item, id: sharedIds[index] ?? undefined })),
      ] },
    });
    const approved = new Map(content.uk.general.map(({ question }, index) => {
      const id = (uk.faq as FaqItem[] | undefined)?.find((item) => item.question === question)?.id;
      if (!id) throw new Error("Could not find the saved shared FAQ item");
      return [id, content.ru.general[index]];
    }));
    const ru = await payload.findGlobal({
      slug: "assistant-settings", locale: "ru", fallbackLocale: "uk", depth: 0, overrideAccess: true,
    });
    await payload.updateGlobal({
      slug: "assistant-settings", locale: "ru", depth: 0, overrideAccess: true,
      data: { faq: ((ru.faq ?? []) as FaqItem[]).map((item) => ({
        ...item, ...approved.get(item.id ?? ""),
      })) },
    });
    console.log("Service and assistant FAQ saved in both locales.");
  } finally {
    await payload.destroy();
  }
}

main().then(() => process.exit(0), (error: unknown) => {
  console.error(error);
  process.exit(1);
});

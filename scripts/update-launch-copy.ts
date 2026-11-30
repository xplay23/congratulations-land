import { getPayload } from "@engine/lib/payload";
import replacements from "./launch-copy-replacements.json";

const locales = ["uk", "ru"] as const;

function updateText(value: unknown, locale: (typeof locales)[number]): unknown {
  if (typeof value === "string") {
    let result = value;
    for (const [before, after] of replacements) result = result.replaceAll(before, after);
    if (locale === "ru") {
      result = result.replace(
        "VideoVitannya — теплі персоналізовані відеопривітання та ілюстровані казки PDF для дітей в Україні.",
        "VideoVitannya — персональные видеопоздравления, иллюстрированные сказки PDF и оживление фотографий.",
      );
    }
    return result;
  }
  if (Array.isArray(value)) return value.map((item) => updateText(item, locale));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, updateText(item, locale)]));
  }
  return value;
}

function changedFields(doc: object, names: string[], locale: (typeof locales)[number]) {
  const result: Record<string, unknown> = {};
  const record = doc as Record<string, unknown>;
  for (const name of names) {
    const value = record[name];
    const updated = updateText(value, locale);
    if (JSON.stringify(value) !== JSON.stringify(updated)) result[name] = updated;
  }
  return result;
}

async function main() {
  const payload = await getPayload();
  const collections = {
    pages: ["subtitle", "description", "sections", "meta"],
    services: ["shortDescription", "features", "intro", "sections", "extraBlocks"],
    showcases: ["badge", "subtitle", "audienceNote"],
  } as const;
  for (const locale of locales) {
    for (const slug of ["home-template", "site-settings"] as const) {
      const doc = await payload.findGlobal({ slug, locale, depth: 0 });
      const data = changedFields(doc, slug === "home-template" ? ["sections"] : ["footerText"], locale);
      if (Object.keys(data).length) {
        await payload.updateGlobal({ slug, locale, data });
        console.log(`Updated ${slug} (${locale})`);
      }
    }

    for (const [collection, fields] of Object.entries(collections) as [keyof typeof collections, readonly string[]][]) {
      const { docs } = await payload.find({ collection, locale, depth: 0, pagination: false });
      for (const doc of docs) {
        const data = changedFields(doc, [...fields], locale);
        if (Object.keys(data).length) {
          await payload.update({ collection, id: doc.id, locale, data });
          console.log(`Updated ${collection}/${doc.id} (${locale})`);
        }
      }
    }
  }
}

main().then(() => process.exit(0)).catch((error) => {
  console.error(error);
  process.exit(1);
});

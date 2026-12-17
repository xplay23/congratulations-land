import type { Lang } from "@/lib/types";
import translations from "./uk.json";

const localized: Readonly<Record<string, string>> = translations;

function translator(lang: Lang) {
  return (source: string, ...values: (string | number)[]) => {
    const text =
      lang === "uk" && Object.hasOwn(localized, source)
        ? localized[source]
        : source;
    return values.length
      ? text.replace(/\{(\d+)\}/g, (token, index) =>
          String(values[Number(index)] ?? token),
        )
      : text;
  };
}

const copies = { ru: translator("ru"), uk: translator("uk") };

export function albumCopy(lang: Lang) {
  return copies[lang];
}

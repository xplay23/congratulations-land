import type { FieldHook } from "payload";

const CYRILLIC_MAP: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "h",
  ґ: "g",
  д: "d",
  е: "e",
  є: "ye",
  ж: "zh",
  з: "z",
  и: "y",
  і: "i",
  ї: "yi",
  й: "y",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "kh",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "shch",
  ь: "",
  ъ: "",
  ы: "y",
  э: "e",
  ю: "yu",
  я: "ya",
  ё: "yo",
  "'": "",
  "’": "",
  "`": "",
};

export function toSlug(value: string): string {
  const lower = value.toLowerCase();
  let transliterated = "";
  for (const ch of lower) {
    transliterated += ch in CYRILLIC_MAP ? CYRILLIC_MAP[ch] : ch;
  }
  return transliterated
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export const slugFromTitle: FieldHook = ({ data, originalDoc, value }) => {
  if (value || originalDoc?.slug) return value || originalDoc?.slug;
  return typeof data?.title === "string" ? toSlug(data.title) : value;
};

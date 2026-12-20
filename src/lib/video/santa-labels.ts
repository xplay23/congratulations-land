import type { Lang } from "@/lib/types";
import { labels, lines } from "../../../video-pipeline/santa/uk.json";

// Existing installations can still have the original seed values in Payload.
// Only replace those defaults, preserving edits made in the CMS.
export function localizeSantaTitle(title: string, locale: Lang) {
  if (locale === "uk" && (
    title === "Персональное видеопоздравление от Санты — шаблон для Украины" ||
    title === "Персональное видеопоздравление от Санты"
  )) return labels.title;
  return title;
}

export function localizeSantaField(key: string, value: string) {
  if (key === "sender" && value === "ІМ'Я, від кого") return labels.sender;
  if (key === "mischief" && value === "ПУСТОЩІ (необязательно, мягко)") return labels.mischief;
  if (key === "photo" && value === "ФОТО") return labels.photo;
  return value;
}

export function localizeSantaAdvice(value: string) {
  return value === lines["12"] ? labels.advice : value;
}

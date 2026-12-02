import type { DemoStoryPage } from "../site-content";

export function showcaseMediaUrl(value: unknown): string {
  if (typeof value !== "string") return "";
  const url = value.trim();
  if (/[\u0000-\u0020\u007f]/.test(url)) return "";
  if (/^\/(?![\/\\])[^\\]*$/.test(url)) return url;
  try {
    const parsed = new URL(url);
    return ["https:", "http:"].includes(parsed.protocol) && !parsed.username && !parsed.password
      ? parsed.href
      : "";
  } catch {
    return "";
  }
}

export function readShowcaseSource(value: unknown) {
  if (!value || typeof value !== "object") return undefined;
  const { coverImage, pages } = value as Record<string, unknown>;
  const cover = showcaseMediaUrl(coverImage);
  if (!cover || !Array.isArray(pages) || !pages.length || pages.length > 40) return undefined;

  const result: DemoStoryPage[] = [];
  for (const page of pages) {
    if (!page || typeof page !== "object") return undefined;
    const { heading, text, image } = page as Record<string, unknown>;
    const url = showcaseMediaUrl(image);
    if (typeof heading !== "string" || !heading.trim() || typeof text !== "string" || !text.trim() || !url) {
      return undefined;
    }
    result.push({ pageNumber: result.length + 1, heading: heading.trim(), text: text.trim(), image: url });
  }
  return { coverImage: cover, pages: result };
}

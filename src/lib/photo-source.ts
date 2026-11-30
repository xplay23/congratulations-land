export function parsePhotoSourceUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password) {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

export function getPhotoSourceName(url: URL): string {
  const hostname = url.hostname.replace(/\.$/, "").replace(/^www\./, "");
  if (/^[\d.]+$/.test(hostname) || hostname.startsWith("[")) return hostname;

  const parts = hostname.split(".");
  const countryCode = parts.at(-1)?.length === 2;
  const hasCategorySuffix = /^(?:ac|co|com|edu|gov|net|org)$/.test(parts.at(-2) ?? "");
  const name = parts.at(countryCode && hasCategorySuffix ? -3 : -2) ?? hostname;
  return name.charAt(0).toUpperCase() + name.slice(1);
}

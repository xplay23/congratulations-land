import { PhotoAlbumReview } from "@/components/PhotoAlbumReview";
import { getVerifiedEmailFromCookie } from "@/lib/session";

import { getPayload } from "@engine/lib/payload";
import { getServerLocale } from "@/lib/page-helpers";
import { resolveOrderFeedback } from "@/lib/order-feedback";

async function albumFeedback() {
  const locale = await getServerLocale();
  try {
    const payload = await getPayload();
    const settings = await payload.findGlobal({
      slug: "payment-settings", locale, fallbackLocale: false, select: { support: true, reviews: true },
    });
    return resolveOrderFeedback(settings, locale, true);
  } catch {
    return resolveOrderFeedback({}, locale, false);
  }
}

export const metadata = { robots: { index: false, follow: false } };

export default async function AlbumOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, email, feedback] = await Promise.all([params, getVerifiedEmailFromCookie(), albumFeedback()]);
  return <PhotoAlbumReview id={id} email={email} feedback={feedback} />;
}

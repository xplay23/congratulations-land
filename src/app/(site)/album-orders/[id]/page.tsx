import { PhotoAlbumReview } from "@/components/PhotoAlbumReview";
import { getVerifiedEmailFromCookie } from "@/lib/session";

export const metadata = { robots: { index: false, follow: false } };

export default async function AlbumOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, email] = await Promise.all([params, getVerifiedEmailFromCookie()]);
  return <PhotoAlbumReview id={id} email={email} />;
}

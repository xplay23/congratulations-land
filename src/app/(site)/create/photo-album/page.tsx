import { PhotoAlbumForm } from "@/components/PhotoAlbumForm";
import { getServerLocale } from "@/lib/page-helpers";
import { getPhotoAlbumSettings } from "@/lib/photo-album/settings";
import { getVerifiedEmailFromCookie } from "@/lib/session";

export default async function CreatePhotoAlbum() {
  const lang = await getServerLocale();
  const [email, settings] = await Promise.all([getVerifiedEmailFromCookie(), getPhotoAlbumSettings(lang)]);
  return <PhotoAlbumForm email={email} settings={settings} />;
}

import { albumCopy } from "@/lib/photo-album/copy";
import { PhotoAlbumForm } from "@/components/PhotoAlbumForm";
import { getServerLocale } from "@/lib/page-helpers";
import { getPhotoAlbumSettings } from "@/lib/photo-album/settings";
import { getVerifiedEmailFromCookie } from "@/lib/session";

import { getPhotoAnimationSettings } from "@/lib/photo-animation/settings";
export async function generateMetadata() {
  const lang = await getServerLocale();
  return {
    title: {
      absolute: albumCopy(lang)("Создать живой фотоальбом | VideoVitannya"),
    },
  };
}

export default async function CreatePhotoAlbum({
  searchParams,
}: {
  searchParams: Promise<{ track?: string }>;
}) {
  const lang = await getServerLocale();
  const [email, settings, animation, query] = await Promise.all([
    getVerifiedEmailFromCookie(),
    getPhotoAlbumSettings(lang),
    getPhotoAnimationSettings(),
    searchParams,
  ]);
  return (
    <PhotoAlbumForm
      initialTrack={query.track}
      seconds={animation.preset.duration}
      email={email}
      settings={settings}
    />
  );
}

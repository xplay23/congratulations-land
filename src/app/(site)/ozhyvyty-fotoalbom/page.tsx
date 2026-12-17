import { DemoVideo } from "@/components/DemoVideo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { RenderBlocks } from "@/components/RenderBlocks";
import { getCmsServiceBySlug, getPhotoAlbumExamples } from "@/lib/cms-content";
import { getServerLocale, makeServiceMetadata } from "@/lib/page-helpers";
import { getPhotoAlbumSettings } from "@/lib/photo-album/settings";
import { quotePhotoAlbum } from "@/lib/photo-album/pricing";

const slug = "ozhyvyty-fotoalbom";

export function generateMetadata() {
  return makeServiceMetadata(slug);
}

export default async function PhotoAlbumLanding() {
  const lang = await getServerLocale();
  const [service, settings, demos] = await Promise.all([
    getCmsServiceBySlug(slug, lang),
    getPhotoAlbumSettings(lang),
    getPhotoAlbumExamples(lang),
  ]);
  if (!service || service.status === "hidden") notFound();
  const url = `${lang === "ru" ? "/ru" : ""}/create/photo-album`;
  const price = quotePhotoAlbum(settings.minPhotos, settings);
  return (
    <div className="space-y-10 pb-12">
      <Breadcrumbs items={[{ label: service.label }]} />
      <section className="grid overflow-hidden rounded-[32px] border border-[var(--color-rule)] bg-[var(--color-surface)] md:grid-cols-2">
        <div className="flex flex-col items-start justify-center gap-5 p-7 sm:p-12">
          <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-6xl">{service.h1}</h1>
          <p className="max-w-prose text-lg text-[var(--color-ink-2)]">{service.intro}</p>
          {settings.enabled ? (
            <>
              <p className="font-semibold">
                от {price} ₴ за {settings.minPhotos} фото
              </p>
              <Link href={url} className="btn-primary px-7 py-3">
                {service.ctaLabel}
              </Link>
            </>
          ) : (
            <p>Приём заказов временно закрыт.</p>
          )}
        </div>
        <img
          src={service.coverImageUrl}
          alt=""
          className="h-full max-h-[440px] min-h-52 w-full object-cover"
        />
      </section>
      <section className="grid gap-4 md:grid-cols-3">
        {[
          [
            "Фотографии",
            `Выберите от ${settings.minPhotos} до ${settings.maxPhotos} снимков, расставьте их по порядку и при желании опишите движение для каждого кадра.`,
          ],
          [
            "Музыка и подписи",
            "Выберите фонограмму или загрузите свою песню. В подписи можно указать имена, место или дату.",
          ],
          [
            "Первый кадр",
            `Посмотрите анимацию первой фотографии. Если она вам понравится, подтвердите резерв суммы на карте. Мы соберём фильм и спишем оплату после готовности. Монтаж — ${settings.assemblyPriceUah} ₴, каждый кадр — ${settings.perPhotoPriceUah} ₴.`,
          ],
        ].map(([heading, body]) => (
          <div key={heading} className="rounded-3xl border border-[var(--color-rule)] p-6">
            <h2 className="font-display text-xl font-bold">{heading}</h2>
            <p className="mt-2 text-[var(--color-ink-2)]">{body}</p>
          </div>
        ))}
      </section>
      {demos.length > 0 && (
        <section className="space-y-5">
          <h2 className="font-display text-3xl font-bold">Примеры альбомов</h2>
          <div className="grid gap-6 md:grid-cols-2">
            {demos.map((demo) => (
              <figure key={demo.id}>
                <div className="aspect-video w-full">
                  <DemoVideo
                    controls
                    playsInline
                    poster={demo.posterUrl || undefined}
                    src={demo.videoUrl}
                    className="h-full w-full rounded-3xl bg-black object-contain"
                  />
                </div>
                <figcaption className="mt-2 font-semibold">{demo.title}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
      {service.extraBlocks.length > 0 && <RenderBlocks blocks={service.extraBlocks} />}
    </div>
  );
}

import { albumCopy } from "@/lib/photo-album/copy";
import {
  LivingPhoto,
  AlbumGallery,
  AlbumChoices,
} from "@/components/AlbumShowcase";
import { getPhotoAnimationSettings } from "@/lib/photo-animation/settings";
import {
  ArrowRight,
  Play,
  Plus,
  Heart,
  Cake,
  Baby,
  CircleHelp,
} from "lucide-react";
import {
  IconBookPhoto,
  IconPalette,
  IconStepPreview,
  IconVideoGift,
  IconGiftPreview,
} from "@/components/TactileIcons";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { RenderBlocks } from "@/components/RenderBlocks";
import { getCmsServiceBySlug, getPhotoAlbumExamples } from "@/lib/cms-content";
import { AlbumTiming } from "@/components/AlbumTiming";
import { getServerLocale, makeServiceMetadata } from "@/lib/page-helpers";
import { getPhotoAlbumSettings } from "@/lib/photo-album/settings";
import { quotePhotoAlbum } from "@/lib/photo-album/pricing";

const slug = "ozhyvyty-fotoalbom";

export function generateMetadata() {
  return makeServiceMetadata(slug);
}

export default async function PhotoAlbumLanding() {
  const lang = await getServerLocale();
  const t = albumCopy(lang);
  const [service, settings, demos, animation] = await Promise.all([
    getCmsServiceBySlug(slug, lang),
    getPhotoAlbumSettings(lang),
    getPhotoAlbumExamples(lang),
    getPhotoAnimationSettings(),
  ]);
  if (!service || service.status === "hidden") notFound();
  const url = `${lang === "ru" ? "/ru" : ""}/create/photo-album`;
  const price = quotePhotoAlbum(settings.minPhotos, settings);

  const action = settings.enabled ? (
    <Link href={url} className="btn-primary px-5 py-3">
      {service.ctaLabel}
      <ArrowRight size={17} />
    </Link>
  ) : (
    <p>{t("Приём заказов временно закрыт.")}</p>
  );
  const faq = [
    [
      t("Можно ли оживить старую фотографию?"),
      t(
        "Да, подойдёт и чёрно-белый снимок. Отсканируйте его или сфотографируйте при рассеянном свете без бликов. Лучше всего получаются кадры, где хорошо видны глаза и черты лица.",
      ),
    ],
    [
      t("Как выбрать первый кадр?"),
      t(
        "Поставьте первым самый важный для вас снимок. Мы оживим его бесплатно, а остальные покажем как фотографии с подписями и музыкой. В готовый фильм войдёт именно этот первый клип.",
      ),
    ],
    [
      t("Можно ли добавить любимую песню?"),
      t(
        "Да. Загрузите MP3, M4A или WAV до 20 МБ, на который у вас есть права. Выберите, с какого момента включить музыку. Короткая запись будет повторяться.",
      ),
    ],
    [
      t("Можно ли указать движение?"),
      t(
        "Для каждого снимка можно оставить пожелание. Для портрета подойдёт лёгкая улыбка, для пары — взгляд друг на друга. Движение создаёт ИИ, поэтому точное совпадение с описанием не гарантировано.",
      ),
    ],
    [
      t("Когда спишутся деньги?"),
      t(
        "После просмотра вы решаете, продолжать ли заказ. С вашего согласия банк резервирует сумму на карте. Списание происходит после сборки и проверки фильма. Если фильм не удастся собрать, мы отправим запрос на отмену резерва.",
      ),
    ],
    [
      t("Как я получу фильм?"),
      t(
        "Когда фильм будет готов, отправим уведомление на подтверждённую почту. Скачать видео в формате MP4 можно также в разделе «Мои заказы».",
      ),
    ],
  ];
  return (
    <div className="album-page pb-14">
      <Breadcrumbs items={[{ label: service.label }]} />
      <section className="album-hero">
        <div className="album-intro">
          <h1>{service.h1}</h1>
          <p className="mt-4 text-lg">{service.intro}</p>
          <div className="mt-4"><AlbumTiming lang={lang} count={settings.minPhotos} mode="intro" /></div>
          <div className="flex flex-wrap gap-4 mt-6 items-center">
            {action}
            {demos.length > 0 && (
              <a
                href="#films"
                className="inline-flex items-center gap-2 font-semibold text-sm"
              >
                <Play size={16} />
                {t("Смотреть фильмы")}
              </a>
            )}
          </div>
          <p className="mt-4 text-sm">
            <b>
              {t("От")} {price} {t("₴ за")} {settings.minPhotos} {t("фото")}
            </b>{" "}
            {t("· Первый кадр бесплатно")}
          </p>
        </div>
        <LivingPhoto cover={service.coverImageUrl} />
      </section>
      {demos.length > 0 && (
        <section id="films" className="scroll-mt-24 space-y-6">
          <h2 className="album-heading">
            <IconVideoGift />
            {t("Как будет выглядеть фильм")}
          </h2>
          <AlbumGallery demos={demos} />
        </section>
      )}
      <section className="album-stories">
        <h2>{t("С чего начать вашу историю?")}</h2>
        <div className="grid gap-8 sm:grid-cols-3 mt-8">
          {[
            [
              "34193850",
              t("К годовщине"),
              t(
                "Первое свидание, свадьба, любимый маршрут для прогулок. В финале напишите, куда мечтаете поехать вдвоём.",
              ),
            ],
            [
              "8317785",
              t("К юбилею родителей"),
              t(
                "Найдите снимок из детства и добавьте сегодняшнее семейное фото. Вспомните, как называли вас дома, и подпишите первый кадр.",
              ),
            ],
            [
              "6712046",
              t("На память о детстве"),
              t(
                "Первый снег, смешная шапка, каникулы у бабушки. Соберите маленькие события одного года, пока вы помните детали.",
              ),
            ],
          ].map(([id, title, body], i) => (
            <article key={id}>
              <div className="relative">
                <img
                  loading="lazy"
                  src={"/samples/photo-animation/" + id + ".webp"}
                  alt=""
                />
                <span className="album-seal" aria-hidden="true">
                  {
                    [
                      <Heart key="love" />,
                      <Cake key="birthday" />,
                      <Baby key="baby" />,
                    ][i]
                  }
                </span>
              </div>
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="space-y-7">
        <h2>{t("От первого снимка до фильма")}</h2>
        <ol className="grid md:grid-cols-3 gap-6">
          {[
            [
              t("Отберите снимки"),
              t("Загрузите от ") +
                settings.minPhotos +
                t(" до ") +
                settings.maxPhotos +
                t(
                  " фото. Для телефона подойдут вертикальные кадры, для телевизора — горизонтальные.",
                ),
            ],
            [
              t("Добавьте музыку и подписи"),
              t(
                "Назовите фильм, укажите даты или имена. Выберите музыку и оставьте близким пару слов на последнем кадре.",
              ),
            ],
            [
              t("Посмотрите первый кадр"),
              t(
                "Подтвердите почту и посмотрите пробную версию. Если она понравится, подтвердите резерв на карте. Остальные снимки оживут при сборке.",
              ),
            ],
          ].map(([title, body], i) => (
            <li
              key={title}
              className="border-t border-[var(--color-rule)] pt-4"
            >
              <div className="flex items-center gap-3">
                {
                  [
                    <IconBookPhoto key="photo" className="size-14" />,
                    <IconPalette key="style" className="size-14" />,
                    <IconStepPreview key="preview" className="size-14" />,
                  ][i]
                }
                <b className="text-[var(--color-accent)]">
                  {t("Шаг")} {i + 1}
                </b>
              </div>
              <h3>{title}</h3>
              <p>{body}</p>
            </li>
          ))}
        </ol>
      </section>
      <AlbumChoices
        settings={settings}
        url={url}
        seconds={animation.preset.duration}
      />
      <section className="max-w-3xl mx-auto">
        <h2 className="album-heading mb-7">
          <CircleHelp aria-hidden className="text-[var(--color-accent)]" />
          {t("Вопросы о фотоальбоме")}
        </h2>
        {faq.map(([q, a]) => (
          <details
            key={q}
            className="border-b border-[var(--color-rule)] py-5 group"
          >
            <summary className="list-none cursor-pointer flex justify-between gap-4 font-bold text-lg">
              {q}
              <Plus className="shrink-0 group-open:rotate-45" />
            </summary>
            <p className="mt-3">{a}</p>
          </details>
        ))}
      </section>
      {service.extraBlocks.length > 0 && (
        <RenderBlocks blocks={service.extraBlocks} />
      )}
      <section className="text-center space-y-5">
        <IconGiftPreview className="mx-auto size-20" />
        <h2>{t("Какой снимок вы покажете первым?")}</h2>
        {action}
      </section>
    </div>
  );
}

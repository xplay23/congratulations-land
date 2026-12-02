"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  Film,
  Globe,
  ImagePlay,
  Images,
  Info,
  Instagram,
  ListChecks,
  RefreshCw,
  Send,
  Video,
  Volume2,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { usePricing } from "@/components/PricingContext";
import { PhotoAnimationShowcase } from "@/components/PhotoAnimationShowcase";
import { FaqSection } from "@/components/FaqSection";
import { ArticleCards } from "@/components/ArticleCards";
import { WaveBand } from "@/components/WaveBand";
import { PriceTicket } from "@/components/PriceTicket";
import {
  HandUnderline,
  IconBookLayouts,
  IconBookPhoto,
  IconDeliverySend,
  IconGiftPreview,
  IconLivingPhoto,
  IconOneTimePay,
  IconPalette,
  IconPreviewEye,
  IconPrivacyShield,
  IconStepDetails,
  IconStepPay,
  IconStepPreview,
  IconStepReceive,
  IconStorybook,
  IconVideoGift,
  IconVoiceName,
} from "@/components/TactileIcons";
import { DEMO_STORYBOOKS, DEMO_VIDEOS } from "@/lib/site-content";
import type {
  CmsBlogPostItem,
  CmsReviewItem,
  CmsShowcasesBundle,
  PhotoAnimationDemo,
} from "@/lib/cms-content";
import type { Lang } from "@/lib/types";

const FALLBACK_PHOTO_ANIMATIONS: PhotoAnimationDemo[] = [
  {
    id: "fallback-family",
    title: "Бабушка, дедушка и внуки",
    videoUrl: "/samples/photo-animation/8317785.mp4",
    posterUrl: "/samples/photo-animation/8317785.webp",
    originalPhotoUrl: "",
    sourceName: "",
    featuredOnHome: true,
    note: "Мягкие улыбки и естественное движение взгляда без искажения черт лица.",
  },
  {
    id: "fallback-winter",
    title: "Зимний портрет пары",
    videoUrl: "/samples/photo-animation/6712046.mp4",
    posterUrl: "/samples/photo-animation/6712046.webp",
    originalPhotoUrl: "",
    sourceName: "",
    featuredOnHome: true,
    note: "Плавное оживление тёплого портрета с сохранением атмосферы снимка.",
  },
  {
    id: "fallback-archive",
    title: "Семья в поле",
    videoUrl: "/samples/photo-animation/10954877.mp4",
    posterUrl: "/samples/photo-animation/10954877.webp",
    originalPhotoUrl: "",
    sourceName: "",
    featuredOnHome: true,
    note: "Бережно оживляет семейные фотографии.",
  },
  {
    id: "fallback-dance",
    title: "Танец вдвоём",
    videoUrl: "/samples/photo-animation/15927094.mp4",
    posterUrl: "/samples/photo-animation/15927094.webp",
    originalPhotoUrl: "",
    sourceName: "",
    featuredOnHome: true,
    note: "Лёгкое живое движение на памятном снимке.",
  },
];

const STORYBOOK_STYLE_TILES = [
  { label: "Акварель", src: "/samples/style_watercolor.jpg" },
  { label: "Гуашь и карандаш", src: "/samples/style_pencil.jpg" },
  { label: "Книжная сказка", src: "/samples/style_folk.jpg" },
  { label: "2D-мультфильм", src: "/samples/style_2d.jpg" },
  { label: "3D-анимация", src: "/samples/style_3d.jpg" },
  { label: "Пластилин", src: "/samples/style_clay.jpg" },
];

const HOME_FAQ_RU = [
  {
    id: "preview",
    question: "Что именно я увижу до оплаты?",
    answer:
      "Для видео от Святого Николая вы смотрите готовый ролик со звуком и проверяете, как звучит имя и выглядит фото в книге. Для именной сказки — читаете весь текст истории и видите обложку с первыми двумя иллюстрациями. Для оживления фото — оцениваете превью анимации до списания средств, и при желании делаете бесплатный повтор.",
  },
  {
    id: "privacy",
    question: "Безопасно ли загружать фотографии ребёнка и семьи?",
    answer:
      "Да. При загрузке система сразу вырезает технические метаданные (EXIF и геолокацию). Загруженные снимки используются только для создания вашего подарка, нигде не публикуются и удаляются с сервера после завершения генерации.",
  },
  {
    id: "languages",
    question: "На каких языках можно сделать подарок?",
    answer:
      "Видео от Святого Николая и именные сказки создаются на русском или украинском языке — вы выбираете нужный язык прямо в форме заказа. Для оживления фото язык не имеет значения.",
  },
  {
    id: "print",
    question: "Можно ли распечатать именную сказку?",
    answer:
      "Да. Сказка приходит в виде качественного PDF-файла с аккуратной книжной вёрсткой и полями. Её удобно читать вечером с телефона или планшета, а также отдать в любую типографию для печати на бумаге.",
  },
  {
    id: "delivery",
    question: "Как я получу готовый файл и сколько он хранится?",
    answer:
      "Сразу после оплаты файл открывается на странице заказа — его можно скачать в высоком качестве или переслать себе в Telegram одной кнопкой. Ссылку на заказ мы дублируем на почту, а файлы хранятся 30 дней.",
  },
  {
    id: "subscription",
    question: "Нужно ли оформлять подписку?",
    answer:
      "Нет. Вы платите один раз только за выбранный подарок через защищённую оплату Plata by mono — без привязки карты и скрытых списаний.",
  },
];

function toInstagramEmbedUrl(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  const m = rawUrl.match(/instagram\.com\/(p|reel|tv)\/([A-Za-z0-9_-]+)/i);
  if (!m) return null;
  return `https://www.instagram.com/${m[1].toLowerCase()}/${m[2]}/embed/captioned/`;
}

function SectionIndexEyebrow({
  number,
  label,
  accentClass,
}: {
  number: string;
  label: string;
  accentClass: string;
}) {
  return (
    <div className="text-[12px] font-bold uppercase leading-relaxed tracking-[0.07em] sm:text-[13px]">
      <span className={`font-mono tabular-nums ${accentClass}`}>{number}</span>
      <span
        aria-hidden="true"
        className="mx-2 inline-block h-[1.5px] w-3.5 -translate-y-[1px] rounded-full bg-[var(--color-ink-2)]/40 align-middle"
      />
      <span className="text-[var(--color-ink-2)]">{label}</span>
    </div>
  );
}

export function HomeRedesignRu({
  showcases,
  reviews,
  articles,
}: {
  showcases: CmsShowcasesBundle;
  reviews: CmsReviewItem[];
  articles: CmsBlogPostItem[];
}) {
  const { l } = useLanguage();
  const { pricing, getVideoPrice, getStorybookPrice } = usePricing();

  const videoEnabled = pricing.services.video?.enabled ?? true;
  const storybookEnabled = pricing.services.storybook?.enabled ?? true;
  const photoEnabled = pricing.services.photo_animation?.enabled ?? true;

  const videoPrice = getVideoPrice();
  const sbBasePrice = getStorybookPrice(6);
  const sbLongPrice = getStorybookPrice(8);
  const photoPrice = pricing.services.photo_animation?.basePriceUah ?? 50;

  const videos = showcases.videos.length > 0 ? showcases.videos : DEMO_VIDEOS;
  const [videoLang, setVideoLang] = useState<Lang>("ru");
  const activeVideo = videos.find((v) => v.lang === videoLang) ?? videos[0];

  const storybooks = showcases.storybooks.length > 0 ? showcases.storybooks : DEMO_STORYBOOKS;
  const featuredBook = storybooks.find((b) => b.lang === "ru") ?? storybooks[0];
  const [bookPageIdx, setBookPageIdx] = useState(0);
  const bookSlides = [
    {
      label: "Обложка",
      heading: featuredBook.title,
      text: featuredBook.subtitle,
      image: featuredBook.coverImage,
    },
    ...featuredBook.pages.map((p) => ({
      label: `Стр. ${p.pageNumber}`,
      heading: p.heading,
      text: p.text,
      image: p.image,
    })),
  ];
  const currentBookSlide = bookSlides[Math.min(bookPageIdx, bookSlides.length - 1)] ?? bookSlides[0];

  const homePhotoDemos = showcases.photoAnimations.filter((item) => item.featuredOnHome);
  const rawPhotoDemos = homePhotoDemos.length > 0 ? homePhotoDemos : showcases.photoAnimations;
  const photoDemos = rawPhotoDemos.length > 0 ? rawPhotoDemos : FALLBACK_PHOTO_ANIMATIONS;
  const heroPhoto = photoDemos.find((item) => item.videoUrl && item.posterUrl) ?? photoDemos[0];

  return (
    <div className="space-y-20 pb-2 sm:space-y-28">
      {/* ================================================================ */}
      {/* 1. OPEN-DESK HERO (NO AI EYEBROW PILL!)                          */}
      {/* ================================================================ */}
      <section className="pt-4 sm:pt-8">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="font-display text-4xl font-extrabold leading-[1.06] text-[var(--color-ink)] sm:text-5xl lg:text-[3.75rem]">
            Подарки, от которых у близких{" "}
            <span className="relative inline-block">
              <span>загораются глаза</span>
              <HandUnderline className="pointer-events-none absolute -bottom-2 left-0 h-3 w-full" />
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[var(--color-ink-2)] sm:text-lg">
            Именное видео от Святого Николая, иллюстрированная сказка про вашего ребёнка
            и семейные фотографии, которые оживают. Сначала видите готовый результат —
            оплачиваете, только если понравилось.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <a href="#gifts" className="btn-primary px-7 py-3.5 text-sm sm:text-base">
              Выбрать подарок
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </a>
            <a href="#how-it-works" className="btn-secondary px-6 py-3.5 text-sm sm:text-base">
              <ListChecks className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
              Как это работает
            </a>
          </div>
        </div>

        {/* 3 Tactile Gift Portals with matching decorated backgrounds */}
        <div id="gifts" className="mt-11 scroll-mt-24 grid grid-cols-1 gap-5 md:grid-cols-3">
          {videoEnabled && (
            <a
              href="#gift-video"
              className="card-pattern-sky group flex min-w-0 flex-col justify-between overflow-hidden rounded-[28px] border border-[var(--color-sky-border)] p-5 transition duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)]"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <IconVideoGift className="h-12 w-12 shrink-0" />
                  <span className="rounded-full bg-[var(--color-surface)] px-3.5 py-1 text-sm font-bold text-[var(--color-sky-ink)] shadow-xs">
                    {videoPrice} ₴
                  </span>
                </div>
                {activeVideo?.posterUrl && (
                  <div className="overflow-hidden rounded-2xl bg-[var(--color-surface)]">
                    <img
                      src={activeVideo.posterUrl}
                      alt="Кадр из видеопоздравления от Святого Николая"
                      className="aspect-[16/10] w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                )}
                <div className="space-y-1.5">
                  <h2 className="font-display text-xl font-extrabold text-[var(--color-ink)]">
                    Видео от Святого Николая
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                    Обращение по имени, фото ребёнка в Книге добрых дел и похвала за его успехи.
                  </p>
                </div>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-sky-ink)]">
                <span>Смотреть пример</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </div>
            </a>
          )}

          {storybookEnabled && (
            <a
              href="#gift-storybook"
              className="card-pattern-butter group flex min-w-0 flex-col justify-between overflow-hidden rounded-[28px] border border-[var(--color-butter-border)] p-5 transition duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)]"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <IconStorybook className="h-12 w-12 shrink-0" />
                  <span className="rounded-full bg-[var(--color-surface)] px-3.5 py-1 text-sm font-bold text-[var(--color-butter-ink)] shadow-xs">
                    от {sbBasePrice} ₴
                  </span>
                </div>
                {featuredBook?.coverImage && (
                  <div className="grid grid-cols-2 gap-1.5 overflow-hidden rounded-2xl">
                    <img
                      src={featuredBook.coverImage}
                      alt="Обложка именной сказки"
                      className="aspect-[4/5] w-full rounded-xl object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                    <img
                      src={featuredBook.pages[0]?.image || "/samples/storybooks/ru/page_1.jpg"}
                      alt="Разворот именной сказки"
                      className="aspect-[4/5] w-full rounded-xl object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                )}
                <div className="space-y-1.5">
                  <h2 className="font-display text-xl font-extrabold text-[var(--color-ink)]">
                    Именная сказка PDF
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                    Книга с вашим ребёнком и его питомцем в 6 художественных стилях на выбор.
                  </p>
                </div>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-butter-ink)]">
                <span>Полистать сказку</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </div>
            </a>
          )}

          {photoEnabled && (
            <a
              href="#gift-photo"
              className="card-pattern-sage group flex min-w-0 flex-col justify-between overflow-hidden rounded-[28px] border border-[var(--color-sage-border)] p-5 transition duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)]"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <IconLivingPhoto className="h-12 w-12 shrink-0" />
                  <span className="rounded-full bg-[var(--color-surface)] px-3.5 py-1 text-sm font-bold text-[var(--color-sage-ink)] shadow-xs">
                    {photoPrice} ₴
                  </span>
                </div>
                {heroPhoto && (
                  <div className="relative overflow-hidden rounded-2xl bg-[var(--color-surface)]">
                    <video
                      src={heroPhoto.videoUrl}
                      poster={heroPhoto.posterUrl || undefined}
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      aria-label="Пример ожившего семейного фото"
                      className="aspect-[16/10] w-full object-cover object-center transition duration-300 group-hover:scale-[1.03]"
                    />
                    <span className="pointer-events-none absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-[var(--color-surface)]/92 px-2.5 py-1 text-[11px] font-semibold text-[var(--color-sage-ink)] shadow-xs">
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-sage-ink)]" aria-hidden="true" />
                      Живое видео
                    </span>
                  </div>
                )}
                <div className="space-y-1.5">
                  <h2 className="font-display text-xl font-extrabold text-[var(--color-ink)]">
                    Оживление фото
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                    Архивные и семейные портреты, которые мягко улыбаются и оживают на видео.
                  </p>
                </div>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-sage-ink)]">
                <span>Смотреть до и после</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </div>
            </a>
          )}
        </div>

        {/* Calm honest trust strip */}
        <ul className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: <IconPreviewEye className="h-10 w-10 shrink-0" />,
              title: "Предпросмотр до оплаты",
              note: "Сначала оцениваете результат",
            },
            {
              icon: <IconPrivacyShield className="h-10 w-10 shrink-0" />,
              title: "Исходные фото удаляем",
              note: "EXIF и геолокацию очищаем сразу",
            },
            {
              icon: <IconOneTimePay className="h-10 w-10 shrink-0" />,
              title: "Без подписок",
              note: "Разовая оплата через Plata by mono",
            },
            {
              icon: <IconDeliverySend className="h-10 w-10 shrink-0" />,
              title: "На почту и в Telegram",
              note: "Файлы хранятся 30 дней",
            },
          ].map((item) => (
            <li
              key={item.title}
              className="flex items-center gap-3.5 rounded-2xl border border-[var(--color-rule-2)] bg-[var(--color-surface)] px-4 py-3.5"
            >
              {item.icon}
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--color-ink)]">
                  {item.title}
                </div>
                <div className="text-xs text-[var(--color-muted)]">{item.note}</div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ================================================================ */}
      {/* 2. PRODUCT #1 — SKY WAVE BAND + INLINE ICON + DIE-CUT TICKET     */}
      {/* ================================================================ */}
      {videoEnabled && (
        <WaveBand id="gift-video" variant="sky" className="space-y-8">
          {/* Header spanning ABOVE both video and right column + die-cut PriceTicket opposite */}
          <div className="space-y-3">
            <SectionIndexEyebrow
              number="01"
              label="Видео от Святого Николая"
              accentClass="text-[var(--color-sky-ink)]"
            />
            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
              <h2 className="font-display max-w-2xl text-3xl font-extrabold leading-[1.15] text-[var(--color-ink)] sm:text-4xl">
                <IconVideoGift className="mr-2.5 inline-block h-9 w-9 align-[-0.2em] sm:mr-3 sm:h-11 sm:w-11" />
                Обращается по имени и открывает Книгу добрых дел
              </h2>

              <div className="shrink-0 self-start lg:self-center">
                <PriceTicket
                  variant="sky"
                  price={`${videoPrice} ₴`}
                  details={
                    <>
                      <div className="font-semibold text-[var(--color-ink)]">Разовая оплата</div>
                      <div>превью со звуком</div>
                    </>
                  }
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1 text-xs font-semibold text-[var(--color-ink)]">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-surface)]/90 px-3.5 py-1.5 shadow-xs">
                <Clock className="h-3.5 w-3.5 text-[var(--color-sky-ink)]" aria-hidden="true" />
                Длительность ~49 сек
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-surface)]/90 px-3.5 py-1.5 shadow-xs">
                <Globe className="h-3.5 w-3.5 text-[var(--color-sky-ink)]" aria-hidden="true" />
                Озвучка на русском и украинском (RU / UA)
              </span>
            </div>
          </div>

          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-center lg:gap-12">
            {/* Left: Pure frameless video — ZERO nested boxes */}
            <div className="min-w-0 space-y-3.5">
              <div className="overflow-hidden rounded-[28px] bg-[#1a1410] shadow-[var(--shadow-card-hover)]">
                <div className="relative aspect-video w-full">
                  <video
                    key={activeVideo.videoUrl}
                    src={activeVideo.videoUrl}
                    poster={activeVideo.posterUrl}
                    controls
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
                <div className="inline-flex items-center gap-2 text-[var(--color-ink-2)]">
                  <Volume2 className="h-4 w-4 text-[var(--color-sky-ink)]" aria-hidden="true" />
                  <span>
                    Пример со звуком:{" "}
                    <strong className="font-semibold text-[var(--color-ink)]">
                      {activeVideo.recipientName}
                    </strong>
                    , {activeVideo.age} — «{activeVideo.achievement}»
                  </span>
                </div>
                {videos.length > 1 && (
                  <div className="flex items-center gap-1.5">
                    {videos.map((v) => {
                      const active = v.lang === activeVideo.lang;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setVideoLang(v.lang)}
                          className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                            active
                              ? "bg-[var(--color-sky-ink)] text-[var(--color-surface)]"
                              : "bg-[var(--color-surface)]/80 text-[var(--color-ink-2)] hover:bg-[var(--color-surface)] hover:text-[var(--color-ink)]"
                          }`}
                        >
                          {v.lang === "uk" ? "UA" : "RU"}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Tactile icon timeline + right-aligned action buttons */}
            <div className="space-y-6">
              <ol className="divide-y divide-[var(--color-sky-border)] border-y border-[var(--color-sky-border)]">
                {[
                  {
                    time: "0:05",
                    icon: <IconVoiceName className="h-11 w-11 shrink-0" />,
                    title: "Ласковое обращение по имени",
                    desc: "Здоровается на русском или украинском так, как ребёнка зовут дома.",
                  },
                  {
                    time: "0:18",
                    icon: <IconBookPhoto className="h-11 w-11 shrink-0" />,
                    title: "Фото на странице Книги добрых дел",
                    desc: "Показывает фотографию и хвалит за реальный успех этого года.",
                  },
                  {
                    time: "0:39",
                    icon: <IconGiftPreview className="h-11 w-11 shrink-0" />,
                    title: "Волшебная коробка и превью до оплаты",
                    desc: "Повод вручить подарок сразу после просмотра. Проверяете ролик со звуком до оплаты.",
                  },
                ].map((moment) => (
                  <li key={moment.time} className="flex items-start gap-3.5 py-4">
                    {moment.icon}
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display rounded-full bg-[var(--color-surface)] px-2 py-0.5 text-[11px] font-extrabold text-[var(--color-sky-ink)]">
                          {moment.time}
                        </span>
                        <span className="font-display text-sm font-extrabold text-[var(--color-ink)]">
                          {moment.title}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-[var(--color-ink-2)] sm:text-sm">
                        {moment.desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="flex flex-wrap items-center gap-3 lg:justify-end">
                <Link href={l("/create/video")} className="btn-primary px-6 py-3.5 text-sm">
                  <Video className="h-4 w-4" aria-hidden="true" />
                  Создать видео
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href={l("/svyatyj-mykolaj")} className="btn-secondary px-5 py-3.5 text-sm">
                  <Info className="h-4 w-4 text-[var(--color-sky-ink)]" aria-hidden="true" />
                  Подробнее
                </Link>
              </div>
            </div>
          </div>
        </WaveBand>
      )}

      {/* ================================================================ */}
      {/* 3. PRODUCT #2 — EDGE-TO-EDGE BOOK SPREAD + DIE-CUT PRICE TICKET  */}
      {/* ================================================================ */}
      {storybookEnabled && (
        <section id="gift-storybook" className="scroll-mt-24 space-y-8 pt-2">
          <div className="space-y-4">
            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
              <div className="max-w-2xl space-y-3">
                <SectionIndexEyebrow
                  number="02"
                  label="Именная иллюстрированная книга PDF"
                  accentClass="text-[var(--color-butter-ink)]"
                />
                <h2 className="font-display text-3xl font-extrabold leading-[1.15] text-[var(--color-ink)] sm:text-4xl">
                  <IconStorybook className="mr-2.5 inline-block h-9 w-9 align-[-0.2em] sm:mr-3 sm:h-11 sm:w-11" />
                  Ребёнок становится главным героем собственной книги
                </h2>
              </div>

              <div className="shrink-0 self-start">
                <PriceTicket
                  variant="butter"
                  price={`от ${sbBasePrice} ₴`}
                  details={
                    <>
                      <div>
                        4–6 стр. —{" "}
                        <strong className="font-extrabold text-[var(--color-accent)]">
                          {sbBasePrice} ₴
                        </strong>
                      </div>
                      <div>
                        8 стр. —{" "}
                        <strong className="font-extrabold text-[var(--color-accent)]">
                          {sbLongPrice} ₴
                        </strong>
                      </div>
                    </>
                  }
                />
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <p className="max-w-2xl text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
                Герой узнаётся на каждой странице, а в приключение можно взять питомца или
                близких. До оплаты вы читаете весь текст и видите первые иллюстрации.
              </p>

              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <Link href={l("/create/storybook")} className="btn-primary px-6 py-3.5 text-sm">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  Собрать сказку
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href={l("/kazka")} className="btn-secondary px-5 py-3.5 text-sm">
                  <Info className="h-4 w-4 text-[var(--color-butter-ink)]" aria-hidden="true" />
                  Подробнее о сказке
                </Link>
              </div>
            </div>
          </div>

          {/* ONE single clean Open Book Spread — full-bleed left art, textured right page */}
          <div className="overflow-hidden rounded-[30px] border border-[var(--color-butter-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
            <div className="grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.95fr)]">
              {/* Left page: full-bleed illustration stretching smoothly to match any page text height */}
              <div className="relative aspect-[4/3] overflow-hidden bg-[var(--color-paper-2)] lg:aspect-auto lg:h-full lg:min-h-[480px]">
                <img
                  src={currentBookSlide.image}
                  alt={`${featuredBook.title} — ${currentBookSlide.label}`}
                  className="h-full w-full object-cover object-center lg:absolute lg:inset-0"
                />
              </div>

              {/* Right page: warm textured printed-book page typography & controls */}
              <div className="book-page-texture flex flex-col justify-between p-6 sm:p-9 lg:p-10">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[var(--color-butter-ink)]">
                      {currentBookSlide.label} · {bookPageIdx + 1} / {bookSlides.length}
                    </span>
                    <a
                      href={featuredBook.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-butter-ink)] hover:text-[var(--color-accent)] hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Открыть PDF
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>

                  <h3 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
                    {currentBookSlide.heading}
                  </h3>

                  <p className="text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
                    {currentBookSlide.text}
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-butter-border)] pt-5">
                  <div className="flex flex-wrap gap-1.5">
                    {bookSlides.map((s, idx) => (
                      <button
                        key={s.label}
                        type="button"
                        onClick={() => setBookPageIdx(idx)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                          idx === bookPageIdx
                            ? "bg-[var(--color-butter-ink)] text-[var(--color-surface)]"
                            : "bg-[var(--color-surface)]/80 text-[var(--color-ink-2)] hover:bg-[var(--color-surface)] hover:text-[var(--color-ink)]"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setBookPageIdx((i) => (i > 0 ? i - 1 : bookSlides.length - 1))}
                      aria-label="Предыдущая страница"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-butter-border)] bg-[var(--color-surface)] text-[var(--color-ink)] transition hover:border-[var(--color-butter-ink)]"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setBookPageIdx((i) => (i + 1) % bookSlides.length)}
                      aria-label="Следующая страница"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-butter-border)] bg-[var(--color-surface)] text-[var(--color-ink)] transition hover:border-[var(--color-butter-ink)]"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 6 Bare Art-Style Prints + Visual 2-Layout Strip */}
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <IconPalette className="h-10 w-10 shrink-0" />
                <div>
                  <h3 className="font-display text-lg font-extrabold text-[var(--color-ink)]">
                    6 художественных стилей иллюстраций
                  </h3>
                  <p className="text-xs text-[var(--color-muted)]">
                    От нежной акварели до объёмного 3D и пластилина
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <IconBookLayouts className="h-9 w-9 shrink-0" />
                <span className="text-xs font-semibold text-[var(--color-ink-2)]">
                  2 формата вёрстки: классическая книга или панорамный разворот
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {STORYBOOK_STYLE_TILES.map((tile) => (
                <figure key={tile.label} className="group space-y-2">
                  <div className="overflow-hidden rounded-2xl shadow-xs">
                    <img
                      src={tile.src}
                      alt={tile.label}
                      loading="lazy"
                      className="aspect-square w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  </div>
                  <figcaption className="text-center text-xs font-semibold text-[var(--color-ink)]">
                    {tile.label}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ================================================================ */}
      {/* 4. PRODUCT #3 — SAGE WAVE BAND + INLINE ICON + DIE-CUT TICKET    */}
      {/* ================================================================ */}
      {photoEnabled && (
        <WaveBand id="gift-photo" variant="sage" className="space-y-8">
          {/* Top header row: Eyebrow above, Heading with inline icon + vertically centered PriceTicket opposite */}
          <div className="space-y-3">
            <SectionIndexEyebrow
              number="03"
              label="Оживление фото · старые и семейные снимки"
              accentClass="text-[var(--color-sage-ink)]"
            />
            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
              <h2 className="font-display max-w-2xl text-3xl font-extrabold leading-[1.15] text-[var(--color-ink)] sm:text-4xl">
                <IconLivingPhoto className="mr-2.5 inline-block h-9 w-9 align-[-0.2em] sm:mr-3 sm:h-11 sm:w-11" />
                Семейные фотографии, которые начинают улыбаться и двигаться
              </h2>

              <div className="shrink-0 self-start lg:self-center">
                <PriceTicket
                  variant="sage"
                  price={`${photoPrice} ₴`}
                  details={
                    <>
                      <div className="font-semibold text-[var(--color-ink)]">За одно фото</div>
                      <div>бесплатный повтор</div>
                    </>
                  }
                />
              </div>
            </div>
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
              Загрузите архивный портрет или любимый кадр с телефона — смотрите превью до
              списания оплаты, с бесплатной повторной попыткой.
            </p>
          </div>

          {/* Feature chips on left + Action buttons aligned right */}
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="flex flex-wrap gap-2 text-xs font-semibold text-[var(--color-ink)]">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-surface)]/90 px-3.5 py-1.5 shadow-xs">
                <Film className="h-3.5 w-3.5 text-[var(--color-sage-ink)]" aria-hidden="true" />
                Старые и новые фото
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-surface)]/90 px-3.5 py-1.5 shadow-xs">
                <RefreshCw className="h-3.5 w-3.5 text-[var(--color-sage-ink)]" aria-hidden="true" />
                Бесплатный повтор
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-surface)]/90 px-3.5 py-1.5 shadow-xs">
                <Send className="h-3.5 w-3.5 text-[var(--color-sage-ink)]" aria-hidden="true" />
                1080p и отправка в Telegram
              </span>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2.5">
              <Link href={l("/create/photo-animation")} className="btn-primary px-6 py-3 text-sm">
                <ImagePlay className="h-4 w-4" aria-hidden="true" />
                Оживить фото
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href={l("/ozhyvyty-foto")} className="btn-secondary px-5 py-3 text-sm">
                <Images className="h-4 w-4 text-[var(--color-sage-ink)]" aria-hidden="true" />
                Все примеры
              </Link>
            </div>
          </div>

          <PhotoAnimationShowcase items={photoDemos} />
        </WaveBand>
      )}

      {/* ================================================================ */}
      {/* 5. HOW IT WORKS + PRIVACY PROMISE                                */}
      {/* ================================================================ */}
      <section id="how-it-works" className="scroll-mt-24 space-y-8">
        <div className="mx-auto max-w-2xl space-y-2.5 text-center">
          <h2 className="font-display text-3xl font-extrabold text-[var(--color-ink)] sm:text-4xl">
            Как всё устроено — спокойно и без сюрпризов
          </h2>
          <p className="text-base text-[var(--color-ink-2)]">
            От идеи до готового файла проходит несколько минут, и на каждом шаге вы
            контролируете результат.
          </p>
        </div>

        <ol className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              num: "01",
              icon: <IconStepDetails className="h-14 w-14" />,
              title: "Расскажите о герое",
              desc: "Заполните короткую форму за 2–3 минуты: имя, возраст, повод и при желании фотографию.",
            },
            {
              num: "02",
              icon: <IconStepPreview className="h-14 w-14" />,
              title: "Посмотрите превью",
              desc: "Убедитесь, что имя звучит ласково, ребёнок узнаётся, а движение на фото выглядит естественно.",
            },
            {
              num: "03",
              icon: <IconStepPay className="h-14 w-14" />,
              title: "Оплатите один раз",
              desc: "Защищённая разовая оплата через Plata by mono. Никаких подписок и скрытых продлений.",
            },
            {
              num: "04",
              icon: <IconStepReceive className="h-14 w-14" />,
              title: "Скачайте или в Telegram",
              desc: "Готовый HD-файл или PDF сразу открывается в заказе. Ссылку отправим на почту, храним 30 дней.",
            },
          ].map((step) => (
            <li key={step.num} className="tactile-card flex flex-col justify-between p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  {step.icon}
                  <span className="font-display text-sm font-extrabold text-[var(--color-muted)]">
                    {step.num}
                  </span>
                </div>
                <h3 className="font-display text-lg font-extrabold text-[var(--color-ink)]">
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                  {step.desc}
                </p>
              </div>
            </li>
          ))}
        </ol>

        {/* Privacy Promise Callout */}
        <div className="flex flex-col items-start gap-4 rounded-3xl border border-[var(--color-sage-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div className="flex items-start gap-4">
            <IconPrivacyShield className="h-12 w-12 shrink-0" />
            <div className="space-y-1">
              <h3 className="font-display text-lg font-extrabold text-[var(--color-ink)]">
                Бережное отношение к семейным фотографиям
              </h3>
              <p className="max-w-3xl text-sm leading-relaxed text-[var(--color-ink-2)]">
                Сразу при загрузке мы удаляем EXIF-метаданные и геолокацию. Фотографии
                ребёнка и близких никогда не публикуются на сайте и удаляются после
                создания подарка.
              </p>
            </div>
          </div>
          <Link
            href={l("/konfidentsiynist")}
            className="btn-secondary shrink-0 px-4 py-2 text-xs"
          >
            Политика приватности
          </Link>
        </div>
      </section>

      {/* ================================================================ */}
      {/* 6. REVIEWS (ONLY WHEN REAL REVIEWS EXIST IN PAYLOAD)             */}
      {/* ================================================================ */}
      {reviews.length > 0 && (
        <section className="space-y-7">
          <div className="space-y-2">
            <h2 className="font-display text-3xl font-extrabold text-[var(--color-ink)] sm:text-4xl">
              Отзывы семей
            </h2>
            <p className="text-base text-[var(--color-ink-2)]">
              Живые впечатления родителей и близких, которые уже подарили VideoVitannya.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {reviews.slice(0, 3).map((review) => {
              if (review.reviewType === "instagram") {
                const embedUrl = toInstagramEmbedUrl(review.instagramUrl);
                return (
                  <article
                    key={review.id}
                    className="tactile-card overflow-hidden p-4"
                  >
                    <div className="mb-3 flex items-center justify-between gap-2 text-xs text-[var(--color-ink-2)]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-ink)]">
                        <Instagram className="h-4 w-4 text-[var(--color-accent)]" />
                        {review.authorName || "Instagram"}
                      </span>
                      {review.instagramUrl && (
                        <a
                          href={review.instagramUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--color-accent)] hover:underline"
                        >
                          Открыть
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    {review.instagramScreenshotUrl ? (
                      <a
                        href={review.instagramUrl || "#"}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block overflow-hidden rounded-2xl border border-[var(--color-rule-2)]"
                      >
                        <img
                          src={review.instagramScreenshotUrl}
                          alt={review.authorName}
                          className="aspect-[4/5] w-full object-cover"
                        />
                      </a>
                    ) : embedUrl ? (
                      <iframe
                        src={embedUrl}
                        title={`Отзыв ${review.authorName}`}
                        className="h-[360px] w-full rounded-2xl border border-[var(--color-rule-2)] bg-white"
                        loading="lazy"
                      />
                    ) : null}
                    {review.quote && (
                      <p className="mt-3 text-sm leading-relaxed text-[var(--color-ink)]">
                        «{review.quote}»
                      </p>
                    )}
                  </article>
                );
              }

              return (
                <article
                  key={review.id}
                  className="tactile-card flex flex-col justify-between p-6"
                >
                  <div className="space-y-4">
                    {review.photoUrl && (
                      <img
                        src={review.photoUrl}
                        alt={review.authorName}
                        className="aspect-[16/10] w-full rounded-2xl object-cover"
                      />
                    )}
                    {review.quote && (
                      <p className="text-sm leading-relaxed text-[var(--color-ink)]">
                        «{review.quote}»
                      </p>
                    )}
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-[var(--color-rule-2)] pt-4 text-xs">
                    <span className="font-display font-extrabold text-[var(--color-ink)]">
                      {review.authorName}
                    </span>
                    {review.authorLocation && (
                      <span className="text-[var(--color-muted)]">{review.authorLocation}</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* ================================================================ */}
      {/* 7. FAQ                                                           */}
      {/* ================================================================ */}
      <FaqSection
        items={HOME_FAQ_RU}
        title={{ uk: "Часті запитання", ru: "Частые вопросы" }}
        subtitle={{
          uk: "Відповідаємо прямо й без дрібного шрифту.",
          ru: "Всё важное про предпросмотр, приватность фотографий, печать и оплату.",
        }}
      />

      {/* ================================================================ */}
      {/* 8. BLOG GRID (PRESERVED PER HANDOFF)                             */}
      {/* ================================================================ */}
      {articles.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="font-display text-3xl font-extrabold text-[var(--color-ink)] sm:text-4xl">
                Полезное из блога
              </h2>
              <p className="text-base text-[var(--color-ink-2)]">
                Идеи, как вручить подарок красиво и какие детали особенно запоминаются детям.
              </p>
            </div>
            <Link href={l("/blog")} className="btn-secondary px-5 py-2.5 text-sm">
              Все статьи
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <ArticleCards articles={articles.slice(0, 3)} />
        </section>
      )}

      {/* ================================================================ */}
      {/* 9. WARM FINAL CTA WITH DECORATED BACKGROUND & BUTTON ICONS       */}
      {/* ================================================================ */}
      <section className="cta-banner-pattern relative overflow-hidden rounded-[32px] border border-[var(--color-butter-border)] px-6 py-10 text-center shadow-[var(--shadow-card)] sm:px-12 sm:py-14">
        <div className="mx-auto max-w-2xl space-y-5">
          <h2 className="font-display text-3xl font-extrabold text-[var(--color-ink)] sm:text-4xl">
            Готовы сделать подарок, который захочется пересматривать?
          </h2>
          <p className="text-base leading-relaxed text-[var(--color-ink-2)]">
            Выберите формат — заполнение займёт пару минут, а готовый результат вы
            увидите ещё до оплаты.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {videoEnabled && (
              <Link href={l("/create/video")} className="btn-primary px-6 py-3.5 text-sm">
                <Video className="h-4 w-4" aria-hidden="true" />
                Видео от Николая
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
            {storybookEnabled && (
              <Link href={l("/create/storybook")} className="btn-secondary px-6 py-3.5 text-sm">
                <BookOpen className="h-4 w-4 text-[var(--color-butter-ink)]" aria-hidden="true" />
                Именная сказка PDF
              </Link>
            )}
            {photoEnabled && (
              <Link href={l("/create/photo-animation")} className="btn-secondary px-6 py-3.5 text-sm">
                <ImagePlay className="h-4 w-4 text-[var(--color-sage-ink)]" aria-hidden="true" />
                Оживить фото
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

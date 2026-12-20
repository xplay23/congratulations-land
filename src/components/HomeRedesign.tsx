"use client";

import { DemoVideo } from "@/components/DemoVideo";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  BookOpenText,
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
import { santaCopy } from "@/lib/video/santa-copy";
import { PhotoAnimationShowcase } from "@/components/PhotoAnimationShowcase";
import { FaqSection } from "@/components/FaqSection";
import { ArticleCards } from "@/components/ArticleCards";
import { RenderBlocks } from "@/components/RenderBlocks";
import { WaveBand } from "@/components/WaveBand";
import { PriceTicket } from "@/components/PriceTicket";
import { SectionIndexEyebrow } from "@/components/SectionIndexEyebrow";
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
import { DEMO_STORYBOOKS, DEMO_VIDEOS, type BilingualText } from "@/lib/site-content";
import { StorybookPdfPreview } from "@/components/StorybookPdfPreview";
import type {
  CmsBlock,
  CmsBlogPostItem,
  CmsHomeTemplateData,
  CmsReviewItem,
  CmsServiceItem,
  CmsShowcasesBundle,
  PhotoAnimationDemo,
} from "@/lib/cms-content";
import type { StorybookPublicStyle } from "@/lib/storybook/config-shared";
import type { Lang } from "@/lib/types";

const FALLBACK_PHOTO_ANIMATIONS: PhotoAnimationDemo[] = [
  {
    id: "fallback-family",
    title: "Бабуся, дідусь і онуки",
    videoUrl: "/samples/photo-animation/8317785.mp4",
    posterUrl: "/samples/photo-animation/8317785.webp",
    originalPhotoUrl: "",
    sourceName: "",
    featuredOnHome: true,
    note: "",
  },
  {
    id: "fallback-winter",
    title: "Зимовий портрет пари",
    videoUrl: "/samples/photo-animation/6712046.mp4",
    posterUrl: "/samples/photo-animation/6712046.webp",
    originalPhotoUrl: "",
    sourceName: "",
    featuredOnHome: true,
    note: "",
  },
  {
    id: "fallback-archive",
    title: "Сім’я в полі",
    videoUrl: "/samples/photo-animation/10954877.mp4",
    posterUrl: "/samples/photo-animation/10954877.webp",
    originalPhotoUrl: "",
    sourceName: "",
    featuredOnHome: true,
    note: "",
  },
  {
    id: "fallback-dance",
    title: "Танець удвох",
    videoUrl: "/samples/photo-animation/15927094.mp4",
    posterUrl: "/samples/photo-animation/15927094.webp",
    originalPhotoUrl: "",
    sourceName: "",
    featuredOnHome: true,
    note: "",
  },
];

const STORYBOOK_STYLE_TILES: Array<{ label: BilingualText; src: string }> = [
  { label: { uk: "Акварель", ru: "Акварель" }, src: "/samples/style_watercolor.jpg" },
  { label: { uk: "Гуаш і олівець", ru: "Гуашь и карандаш" }, src: "/samples/style_pencil.jpg" },
  { label: { uk: "Книжкова казка", ru: "Книжная сказка" }, src: "/samples/style_folk.jpg" },
  { label: { uk: "2D-мультфільм", ru: "2D-мультфильм" }, src: "/samples/style_2d.jpg" },
  { label: { uk: "3D-анімація", ru: "3D-анимация" }, src: "/samples/style_3d.jpg" },
  { label: { uk: "Пластилін", ru: "Пластилин" }, src: "/samples/style_clay.jpg" },
];

const HOME_FAQ: Array<{ q: BilingualText; a: BilingualText }> = [
  {
    q: {
      uk: "Що саме я побачу до оплати?",
      ru: "Что именно я увижу до оплаты?",
    },
    a: {
      uk: "Для відео від Святого Миколая ви дивитесь готовий ролик зі звуком і перевіряєте, як звучить ім’я та виглядає фото у книзі. Для іменної казки — читаєте весь текст історії й бачите обкладинку з першими двома ілюстраціями. Для оживлення фото — оцінюєте прев’ю анімації до списання коштів і за бажанням робите безкоштовний повтор.",
      ru: "Для видео от Святого Николая вы смотрите готовый ролик со звуком и проверяете, как звучит имя и выглядит фото в книге. Для именной сказки — читаете весь текст истории и видите обложку с первыми двумя иллюстрациями. Для оживления фото — оцениваете превью анимации до списания средств, и при желании делаете бесплатный повтор.",
    },
  },
  {
    q: {
      uk: "Чи безпечно завантажувати фотографії дитини та сім’ї?",
      ru: "Безопасно ли загружать фотографии ребёнка и семьи?",
    },
    a: {
      uk: "Так. Під час завантаження система одразу очищає технічні метадані (EXIF і геолокацію). Завантажені знімки використовуються лише для створення вашого подарунка, ніде не публікуються та видаляються із сервера після завершення генерації.",
      ru: "Да. При загрузке система сразу вырезает технические метаданные (EXIF и геолокацию). Загруженные снимки используются только для создания вашего подарка, нигде не публикуются и удаляются с сервера после завершения генерации.",
    },
  },
  {
    q: {
      uk: "Якими мовами можна створити подарунок?",
      ru: "На каких языках можно сделать подарок?",
    },
    a: {
      uk: "Відео від Святого Миколая та іменні казки створюються українською або російською мовою — ви обираєте потрібну мову просто у формі замовлення. Для оживлення фото мова не має значення.",
      ru: "Видео от Святого Николая и именные сказки создаются на русском или украинском языке — вы выбираете нужный язык прямо в форме заказа. Для оживления фото язык не имеет значения.",
    },
  },
  {
    q: {
      uk: "Чи можна надрукувати іменну казку?",
      ru: "Можно ли распечатать именную сказку?",
    },
    a: {
      uk: "Так. Казка приходить у вигляді якісного PDF-файлу з охайною книжковою версткою та полями. Її зручно читати ввечері з телефона чи планшета, а також віддати в будь-яку типографію для друку на папері.",
      ru: "Да. Сказка приходит в виде качественного PDF-файла с аккуратной книжной вёрсткой и полями. Её удобно читать вечером с телефона или планшета, а также отдать в любую типографию для печати на бумаге.",
    },
  },
  {
    q: {
      uk: "Як я отримаю готовий файл і скільки він зберігається?",
      ru: "Как я получу готовый файл и сколько он хранится?",
    },
    a: {
      uk: "Одразу після оплати файл відкривається на сторінці замовлення — його можна завантажити у високій якості або переслати собі в Telegram однією кнопкою. Посилання на замовлення ми дублюємо на пошту, а файли зберігаються 30 днів.",
      ru: "Сразу после оплаты файл открывается на странице заказа — его можно скачать в высоком качестве или переслать себе в Telegram одной кнопкой. Ссылку на заказ мы дублируем на почту, а файлы хранятся 30 дней.",
    },
  },
  {
    q: {
      uk: "Чи потрібно оформлювати підписку?",
      ru: "Нужно ли оформлять подписку?",
    },
    a: {
      uk: "Ні. Ви платите один раз лише за обраний подарунок через захищену оплату Plata by mono — без прив’язки картки та прихованих списань.",
      ru: "Нет. Вы платите один раз только за выбранный подарок через защищённую оплату Plata by mono — без привязки карты и скрытых списаний.",
    },
  },
];

function toInstagramEmbedUrl(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  const m = rawUrl.match(/instagram\.com\/(p|reel|tv)\/([A-Za-z0-9_-]+)/i);
  if (!m) return null;
  return `https://www.instagram.com/${m[1].toLowerCase()}/${m[2]}/embed/captioned/`;
}

function renderHeroHeading(heading: string): ReactNode {
  const accentPhrase = heading.match(/(загоряються\s+очі|загораются\s+глаза|ваша\s+дитина|ваш\s+реб[ёе]нок)/i);
  if (accentPhrase && accentPhrase.index !== undefined) {
    const before = heading.slice(0, accentPhrase.index);
    const phrase = accentPhrase[0];
    const after = heading.slice(accentPhrase.index + phrase.length);
    return (
      <>
        {before}
        <span className="relative inline-block">
          <span>{phrase}</span>
          <HandUnderline className="pointer-events-none absolute -bottom-2 left-0 h-3 w-full" />
        </span>
        {after}
      </>
    );
  }
  const words = heading.trim().split(/\s+/);
  if (words.length >= 4) {
    const before = `${words.slice(0, -2).join(" ")} `;
    const tail = words.slice(-2).join(" ");
    return (
      <>
        {before}
        <span className="relative inline-block">
          <span>{tail}</span>
          <HandUnderline className="pointer-events-none absolute -bottom-2 left-0 h-3 w-full" />
        </span>
      </>
    );
  }
  return heading;
}

const BUILTIN_HOME_BLOCK_TYPES = new Set<CmsBlock["blockType"]>([
  "hero",
  "live-demos",
  "services-catalog",
  "steps",
  "privacy-trust",
  "reviews",
  "faq",
  "blog-grid",
  "cta",
  "banner",
]);

export function HomeRedesign({
  homeTemplate,
  showcases,
  reviews,
  articles,
  services = [],
  storybookStyles = [],
}: {
  homeTemplate?: CmsHomeTemplateData;
  showcases: CmsShowcasesBundle;
  reviews: CmsReviewItem[];
  articles: CmsBlogPostItem[];
  services?: CmsServiceItem[];
  storybookStyles?: StorybookPublicStyle[];
}) {
  const { lang, l } = useLanguage();
  const { pricing, santa, getVideoPrice, getStorybookPrice } = usePricing();
  const isUk = lang === "uk";

  // Extract editable sections from Payload HomeTemplate (Variant A hybrid — zero DB migrations)
  const tplSections = homeTemplate?.sections ?? [];
  const heroBlock = tplSections.find(
    (b): b is Extract<CmsBlock, { blockType: "hero" }> => b.blockType === "hero"
  );
  const bannerBlocks = tplSections.filter(
    (b): b is Extract<CmsBlock, { blockType: "banner" }> => b.blockType === "banner"
  );
  const trustFeaturesBlock = tplSections.find(
    (b): b is Extract<CmsBlock, { blockType: "features" }> =>
      b.blockType === "features" && b.items.length > 0
  );
  const stepsBlock = tplSections.find(
    (b): b is Extract<CmsBlock, { blockType: "steps" }> => b.blockType === "steps"
  );
  const privacyBlock = tplSections.find(
    (b): b is Extract<CmsBlock, { blockType: "privacy-trust" }> =>
      b.blockType === "privacy-trust"
  );
  const reviewsBlock = tplSections.find(
    (b): b is Extract<CmsBlock, { blockType: "reviews" }> => b.blockType === "reviews"
  );
  const faqBlock = tplSections.find(
    (b): b is Extract<CmsBlock, { blockType: "faq" }> => b.blockType === "faq"
  );
  const blogBlock = tplSections.find(
    (b): b is Extract<CmsBlock, { blockType: "blog-grid" }> => b.blockType === "blog-grid"
  );
  const ctaBlock = tplSections.find(
    (b): b is Extract<CmsBlock, { blockType: "cta" }> => b.blockType === "cta"
  );
  const extraCustomBlocks = tplSections.filter(
    (b) =>
      !BUILTIN_HOME_BLOCK_TYPES.has(b.blockType) &&
      (!trustFeaturesBlock || b.id !== trustFeaturesBlock.id)
  );

  const heroHeadingText =
    heroBlock?.heading?.trim() ||
    (isUk
      ? "Подарунки, від яких у близьких загоряються очі"
      : "Подарки, от которых у близких загораются глаза");
  const heroSubtitleText =
    heroBlock?.subtitle?.trim() ||
    (isUk
      ? "Іменне відео від Святого Миколая, ілюстрована казка про вашу дитину та сімейні фотографії, які оживають. Спочатку бачите готовий результат — оплачуєте, лише якщо сподобалося."
      : "Именное видео от Святого Николая, иллюстрированная сказка про вашего ребёнка и семейные фотографии, которые оживают. Сначала видите готовый результат — оплачиваете, только если понравилось.");
  const showHeroQuickCtas = heroBlock?.showQuickPicker ?? true;

  const resolvedStyleTiles =
    storybookStyles.length > 0
      ? storybookStyles.slice(0, 6).map((s) => ({
          label: s.title,
          src: s.previewImageUrl,
        }))
      : STORYBOOK_STYLE_TILES;

  const resolvedReviews =
    reviewsBlock && reviewsBlock.reviews.length > 0
      ? reviewsBlock.reviews
      : reviews.slice(0, 3);

  const resolvedFaqItems: Array<{ q: BilingualText; a: BilingualText }> =
    faqBlock && faqBlock.items.length > 0
      ? faqBlock.items.map((it) => ({
          q: { uk: it.question, ru: it.question },
          a: { uk: it.answer, ru: it.answer },
        }))
      : HOME_FAQ;

  const blogLimit = blogBlock?.limit && blogBlock.limit > 0 ? blogBlock.limit : 3;

  const videoCardClass = "card-pattern-sky group flex min-w-0 flex-col justify-between overflow-hidden rounded-[28px] border border-[var(--color-sky-border)] p-5 transition duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)]";
  const videoEnabled = pricing.services.video?.enabled ?? true;
  const storybookEnabled = pricing.services.storybook?.enabled ?? true;
  const photoEnabled = pricing.services.photo_animation?.enabled ?? true;

  const videoPrice = getVideoPrice();
  const sbBasePrice = getStorybookPrice(6);
  const sbLongPrice = getStorybookPrice(8);
  const photoPrice = pricing.services.photo_animation?.basePriceUah ?? 50;

  const videos = showcases.videos.length > 0 ? showcases.videos : DEMO_VIDEOS;
  const [videoLang, setVideoLang] = useState<Lang>(lang);
  useEffect(() => {
    setVideoLang(lang);
  }, [lang]);
  const activeVideo = videos.find((v) => v.lang === videoLang) ?? videos[0];

  const storybooks = showcases.storybooks.length > 0 ? showcases.storybooks : DEMO_STORYBOOKS;
  const featuredBook = storybooks.find((b) => b.lang === lang) ?? storybooks[0];
  const [bookPageIdx, setBookPageIdx] = useState(0);
  useEffect(() => {
    setBookPageIdx(0);
  }, [lang]);

  const bookSlides = [
    {
      label: isUk ? "Обкладинка" : "Обложка",
      heading: featuredBook.title,
      text: featuredBook.subtitle,
      image: featuredBook.coverImage,
    },
    ...featuredBook.pages.map((p) => ({
      label: isUk ? `Стор. ${p.pageNumber}` : `Стр. ${p.pageNumber}`,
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
      {/* Optional seasonal promo banners added in Payload HomeTemplate */}
      {bannerBlocks.length > 0 && (
        <RenderBlocks
          blocks={bannerBlocks}
          services={services}
          showcases={showcases}
          articles={articles}
        />
      )}

      {/* ================================================================ */}
      {/* 1. OPEN-DESK HERO (NO AI EYEBROW PILL!)                          */}
      {/* ================================================================ */}
      <section className="pt-4 sm:pt-8">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="font-display text-4xl font-extrabold leading-[1.06] text-[var(--color-ink)] sm:text-5xl lg:text-[3.75rem]">
            {renderHeroHeading(heroHeadingText)}
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[var(--color-ink-2)] sm:text-lg">
            {heroSubtitleText}
          </p>

          {showHeroQuickCtas && (
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <a href="#gifts" className="btn-primary px-7 py-3.5 text-sm sm:text-base">
                {isUk ? "Обрати подарунок" : "Выбрать подарок"}
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>
              <a href="#how-it-works" className="btn-secondary px-6 py-3.5 text-sm sm:text-base">
                <ListChecks className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
                {isUk ? "Як це працює" : "Как это работает"}
              </a>
            </div>
          )}
        </div>

        <div id="gifts" className="mt-11 grid scroll-mt-24 grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {videoEnabled && (
            <Link
              href={l("/svyatyj-mykolaj")}
              className={videoCardClass}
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
                      alt={
                        isUk
                          ? "Кадр із відеопривітання від Святого Миколая"
                          : "Кадр из видеопоздравления от Святого Николая"
                      }
                      className="aspect-[16/10] w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                )}
                <div className="space-y-1.5">
                  <h2 className="font-display text-xl font-extrabold text-[var(--color-ink)]">
                    {isUk ? "Відео від Святого Миколая" : "Видео от Святого Николая"}
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                    {isUk
                      ? "Миколай звертається до дитини на ім’я, показує її фото в Книзі добрих справ і хвалить за успіхи."
                      : "Обращение по имени, фото ребёнка в Книге добрых дел и похвала за его успехи."}
                  </p>
                </div>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-sky-ink)]">
                <span>{isUk ? "Детальніше про відео" : "Подробнее о видео"}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </div>
            </Link>
          )}

          {santa && (
            <Link href={l("/santa")} className={videoCardClass}>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <IconGiftPreview className="h-12 w-12" />
                  <span className="rounded-full bg-[var(--color-surface)] px-3.5 py-1 text-sm font-bold text-[var(--color-sky-ink)] shadow-xs">{santa.price} ₴</span>
                </div>
                <img src={santa.posterUrl} alt="" className="aspect-[16/10] w-full rounded-2xl object-cover" />
                <div className="space-y-1.5">
                  <h2 className="font-display text-xl font-extrabold">{santaCopy[lang].label}</h2>
                  <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">«{santa.description}»</p>
                </div>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-sky-ink)]">
                <span>{isUk ? "Детальніше про відео" : "Подробнее о видео"}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          )}

          {storybookEnabled && (
            <Link
              href={l("/kazka")}
              className="card-pattern-butter group flex min-w-0 flex-col justify-between overflow-hidden rounded-[28px] border border-[var(--color-butter-border)] p-5 transition duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)]"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <IconStorybook className="h-12 w-12 shrink-0" />
                  <span className="rounded-full bg-[var(--color-surface)] px-3.5 py-1 text-sm font-bold text-[var(--color-butter-ink)] shadow-xs">
                    {isUk ? `від ${sbBasePrice} ₴` : `от ${sbBasePrice} ₴`}
                  </span>
                </div>
                {featuredBook?.coverImage && (
                  <div className="grid grid-cols-2 gap-1.5 overflow-hidden rounded-2xl">
                    <img
                      src={featuredBook.coverImage}
                      alt={isUk ? "Обкладинка іменної казки" : "Обложка именной сказки"}
                      className="aspect-[4/5] w-full rounded-xl object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                    {featuredBook.pages[0] && <img
                      src={featuredBook.pages[0].image}
                      alt={isUk ? "Розворот іменної казки" : "Разворот именной сказки"}
                      className="aspect-[4/5] w-full rounded-xl object-cover transition duration-300 group-hover:scale-[1.03]"
                    />}
                  </div>
                )}
                <div className="space-y-1.5">
                  <h2 className="font-display text-xl font-extrabold text-[var(--color-ink)]">
                    {isUk ? "Іменна казка PDF" : "Именная сказка PDF"}
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                    {isUk
                      ? "Книга з вашою дитиною та її улюбленцем у 6 художніх стилях на вибір."
                      : "Книга с вашим ребёнком и его питомцем в 6 художественных стилях на выбор."}
                  </p>
                </div>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-butter-ink)]">
                <span>{isUk ? "Детальніше про казку" : "Подробнее о сказке"}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </div>
            </Link>
          )}

          {pricing.services.photo_album.enabled && (
            <Link href={l("/ozhyvyty-fotoalbom")} className="card-pattern-sage group flex min-w-0 flex-col gap-4 rounded-[28px] border border-[var(--color-sage-border)] p-5 hover:shadow-[var(--shadow-card-hover)]">
              <div className="flex items-center justify-between">
                <Images className="h-10 w-10 text-[var(--color-sage-ink)]" aria-hidden="true" />
                <span className="rounded-full bg-[var(--color-surface)] px-3 py-1 text-sm font-bold">{lang === "uk" ? "від" : "от"} {pricing.services.photo_album.basePriceUah} ₴</span>
              </div>
              <img src="/samples/photo-animation/5961557.webp" alt="" className="aspect-[16/10] w-full rounded-2xl object-cover" />
              <h3 className="font-display text-2xl font-extrabold">{pricing.services.photo_album.title[lang]}</h3>
              <p className="text-sm text-[var(--color-ink-2)]">{pricing.services.photo_album.description[lang]}</p>
              <span className="mt-auto inline-flex items-center gap-2 font-semibold">Подробнее <ArrowRight className="h-4 w-4" /></span>
            </Link>
          )}
          {photoEnabled && (
            <Link
              href={l("/ozhyvyty-foto")}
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
                    <DemoVideo
                      src={heroPhoto.videoUrl}
                      poster={heroPhoto.posterUrl || undefined}
                      deferUntilVisible
                      autoPlay
                      muted
                      loop
                      playsInline
                      aria-label={isUk ? "Приклад оживленого сімейного фото" : "Пример ожившего семейного фото"}
                      className="aspect-[16/10] w-full object-cover object-center transition duration-300 group-hover:scale-[1.03]"
                    />
                    <span className="pointer-events-none absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-[var(--color-surface)]/92 px-2.5 py-1 text-[11px] font-semibold text-[var(--color-sage-ink)] shadow-xs">
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-sage-ink)]" aria-hidden="true" />
                      {isUk ? "Живе відео" : "Живое видео"}
                    </span>
                  </div>
                )}
                <div className="space-y-1.5">
                  <h2 className="font-display text-xl font-extrabold text-[var(--color-ink)]">
                    {isUk ? "Оживлення фото" : "Оживление фото"}
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                    {isUk
                      ? "Архівні та сімейні портрети, які лагідно усміхаються й оживають на відео."
                      : "Архивные и семейные портреты, которые мягко улыбаются и оживают на видео."}
                  </p>
                </div>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-sage-ink)]">
                <span>{isUk ? "Детальніше про оживлення" : "Подробнее об оживлении"}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </div>
            </Link>
          )}
        </div>

        {/* Calm honest trust strip (editable via first Features block in Payload HomeTemplate) */}
        {(() => {
          const trustIcons = [
            <IconPreviewEye key="ti-0" className="h-10 w-10 shrink-0" />,
            <IconPrivacyShield key="ti-1" className="h-10 w-10 shrink-0" />,
            <IconOneTimePay key="ti-2" className="h-10 w-10 shrink-0" />,
            <IconDeliverySend key="ti-3" className="h-10 w-10 shrink-0" />,
          ];
          const defaultTrustItems = [
            {
              title: isUk ? "Перегляд до оплати" : "Предпросмотр до оплаты",
              note: isUk ? "Спочатку оцінюєте результат" : "Сначала оцениваете результат",
            },
            {
              title: isUk ? "Вихідні фото видаляємо" : "Исходные фото удаляем",
              note: isUk ? "EXIF і геолокацію очищаємо одразу" : "EXIF и геолокацию очищаем сразу",
            },
            {
              title: isUk ? "Без підписок" : "Без подписок",
              note: isUk ? "Разова оплата через Plata by mono" : "Разовая оплата через Plata by mono",
            },
            {
              title: isUk ? "На пошту та в Telegram" : "На почту и в Telegram",
              note: isUk ? "Файли зберігаються 30 днів" : "Файлы хранятся 30 дней",
            },
          ];
          const trustItems =
            trustFeaturesBlock && trustFeaturesBlock.items.length > 0
              ? trustFeaturesBlock.items.map((it) => ({
                  title: it.title,
                  note: it.description || "",
                }))
              : defaultTrustItems;
          const colsClass =
            trustItems.length === 2
              ? "sm:grid-cols-2"
              : trustItems.length === 3
              ? "sm:grid-cols-3"
              : "sm:grid-cols-2 lg:grid-cols-4";

          return (
            <ul className={`mt-7 grid grid-cols-1 gap-3 ${colsClass}`}>
              {trustItems.map((item, idx) => (
                <li
                  key={`${item.title}-${idx}`}
                  className="flex items-center gap-3.5 rounded-2xl border border-[var(--color-rule-2)] bg-[var(--color-surface)] px-4 py-3.5"
                >
                  {trustIcons[idx % trustIcons.length]}
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--color-ink)]">
                      {item.title}
                    </div>
                    {item.note && (
                      <div className="text-xs text-[var(--color-muted)]">{item.note}</div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          );
        })()}
      </section>

      {/* ================================================================ */}
      {/* 2. PRODUCT #1 — SKY WAVE BAND + INLINE ICON + DIE-CUT TICKET     */}
      {/* ================================================================ */}
      {videoEnabled && (
        <WaveBand id="gift-video" variant="sky" className="space-y-8">
          <div className="space-y-3">
            <SectionIndexEyebrow
              number="01"
              label={isUk ? "Відео від Святого Миколая" : "Видео от Святого Николая"}
              accentClass="text-[var(--color-sky-ink)]"
            />
            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
              <h2 className="font-display max-w-2xl text-3xl font-extrabold leading-[1.15] text-[var(--color-ink)] sm:text-4xl">
                <IconVideoGift className="mr-2.5 inline-block h-9 w-9 align-[-0.2em] sm:mr-3 sm:h-11 sm:w-11" />
                {isUk
                  ? "Звертається до дитини на ім’я та відкриває Книгу добрих справ"
                  : "Обращается по имени и открывает Книгу добрых дел"}
              </h2>

              <div className="shrink-0 self-start lg:self-center">
                <PriceTicket
                  variant="sky"
                  price={`${videoPrice} ₴`}
                  details={
                    <>
                      <div className="font-semibold text-[var(--color-ink)]">
                        {isUk ? "Разова оплата" : "Разовая оплата"}
                      </div>
                      <div>{isUk ? "прев’ю зі звуком" : "превью со звуком"}</div>
                    </>
                  }
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1 text-xs font-semibold text-[var(--color-ink)]">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-surface)]/90 px-3.5 py-1.5 shadow-xs">
                <Clock className="h-3.5 w-3.5 text-[var(--color-sky-ink)]" aria-hidden="true" />
                {isUk ? "Тривалість ~49 сек" : "Длительность ~49 сек"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-surface)]/90 px-3.5 py-1.5 shadow-xs">
                <Globe className="h-3.5 w-3.5 text-[var(--color-sky-ink)]" aria-hidden="true" />
                {isUk
                  ? "Озвучка українською та російською (UA / RU)"
                  : "Озвучка на русском и украинском (RU / UA)"}
              </span>
            </div>
          </div>

          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-center lg:gap-12">
            {/* Left: Pure frameless video */}
            <div className="min-w-0 space-y-3.5">
              <div className="overflow-hidden rounded-[28px] bg-[#1a1410] shadow-[var(--shadow-card-hover)]">
                <div className="relative aspect-video w-full">
                  <DemoVideo
                    key={activeVideo.videoUrl}
                    src={activeVideo.videoUrl}
                    poster={activeVideo.posterUrl}
                    controls
                    playsInline
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
                <div className="inline-flex items-center gap-2 text-[var(--color-ink-2)]">
                  <Volume2 className="h-4 w-4 text-[var(--color-sky-ink)]" aria-hidden="true" />
                  <span>
                    {isUk ? "Приклад зі звуком:" : "Пример со звуком:"}{" "}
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
                    title: isUk
                      ? "Лагідне звертання на ім’я"
                      : "Ласковое обращение по имени",
                    desc: isUk
                      ? "Вітається українською або російською так, як дитину звуть удома."
                      : "Здоровается на русском или украинском так, как ребёнка зовут дома.",
                  },
                  {
                    time: "0:18",
                    icon: <IconBookPhoto className="h-11 w-11 shrink-0" />,
                    title: isUk
                      ? "Фото на сторінці Книги добрих справ"
                      : "Фото на странице Книги добрых дел",
                    desc: isUk
                      ? "Показує фотографію та хвалить за реальний успіх цього року."
                      : "Показывает фотографию и хвалит за реальный успех этого года.",
                  },
                  {
                    time: "0:39",
                    icon: <IconGiftPreview className="h-11 w-11 shrink-0" />,
                    title: isUk
                      ? "Чарівна коробка й прев’ю до оплати"
                      : "Волшебная коробка и превью до оплаты",
                    desc: isUk
                      ? "Привід вручити подарунок одразу після перегляду. Перевіряєте ролик зі звуком до оплати."
                      : "Повод вручить подарок сразу после просмотра. Проверяете ролик со звуком до оплаты.",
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
                  {isUk ? "Створити відео" : "Создать видео"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href={l("/svyatyj-mykolaj")} className="btn-secondary px-5 py-3.5 text-sm">
                  <Info className="h-4 w-4 text-[var(--color-sky-ink)]" aria-hidden="true" />
                  {isUk ? "Детальніше" : "Подробнее"}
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
                  label={
                    isUk
                      ? "Іменна ілюстрована книга PDF"
                      : "Именная иллюстрированная книга PDF"
                  }
                  accentClass="text-[var(--color-butter-ink)]"
                />
                <h2 className="font-display text-3xl font-extrabold leading-[1.15] text-[var(--color-ink)] sm:text-4xl">
                  <IconStorybook className="mr-2.5 inline-block h-9 w-9 align-[-0.2em] sm:mr-3 sm:h-11 sm:w-11" />
                  {isUk
                    ? "Дитина стає головним героєм власної книги"
                    : "Ребёнок становится главным героем собственной книги"}
                </h2>
              </div>

              <div className="shrink-0 self-start">
                <PriceTicket
                  variant="butter"
                  price={isUk ? `від ${sbBasePrice} ₴` : `от ${sbBasePrice} ₴`}
                  details={
                    <>
                      <div>
                        {isUk ? "4–6 стор. — " : "4–6 стр. — "}
                        <strong className="font-extrabold text-[var(--color-accent)]">
                          {sbBasePrice} ₴
                        </strong>
                      </div>
                      <div>
                        {isUk ? "8 стор. — " : "8 стр. — "}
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
                {isUk
                  ? "Герой впізнається на кожній сторінці, а в пригоду можна взяти улюбленця або близьких. До оплати ви читаєте весь текст і бачите перші ілюстрації."
                  : "Герой узнаётся на каждой странице, а в приключение можно взять питомца или близких. До оплаты вы читаете весь текст и видите первые иллюстрации."}
              </p>

              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <Link href={l("/create/storybook")} className="btn-primary px-6 py-3.5 text-sm">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  {isUk ? "Створити казку" : "Создать сказку"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href={l("/kazka")} className="btn-secondary px-5 py-3.5 text-sm">
                  <Info className="h-4 w-4 text-[var(--color-butter-ink)]" aria-hidden="true" />
                  {isUk ? "Детальніше про казку" : "Подробнее о сказке"}
                </Link>
              </div>
            </div>
          </div>

          {/* ONE single clean Open Book Spread — full-bleed left art, textured right page */}
          {featuredBook.pages.length === 0 ? (
            <StorybookPdfPreview book={featuredBook} openLabel={isUk ? "Відкрити PDF" : "Открыть PDF"} />
          ) : <div className="overflow-hidden rounded-[30px] border border-[var(--color-butter-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
            <div className="grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.95fr)]">
              <div className="relative aspect-[4/3] overflow-hidden bg-[var(--color-paper-2)] lg:aspect-auto lg:h-full lg:min-h-[480px]">
                <img
                  src={currentBookSlide.image}
                  alt={`${featuredBook.title} — ${currentBookSlide.label}`}
                  className="h-full w-full object-cover object-center lg:absolute lg:inset-0"
                />
              </div>

              <div className="book-page-texture flex flex-col justify-between p-6 sm:p-9 lg:p-10">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[var(--color-butter-ink)]">
                      <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {bookPageIdx === 0
                        ? isUk
                          ? "Обкладинка книги"
                          : "Обложка книги"
                        : isUk
                          ? `Сторінка ${bookPageIdx} із ${featuredBook.pages.length}`
                          : `Страница ${bookPageIdx} из ${featuredBook.pages.length}`}
                    </span>
                    <a
                      href={featuredBook.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-butter-ink)] hover:text-[var(--color-accent)] hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      {isUk ? "Відкрити PDF" : "Открыть PDF"}
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>

                  <h3 className="font-display text-2xl font-extrabold text-[var(--color-ink)] sm:text-3xl">
                    {currentBookSlide.heading}
                  </h3>

                  <p className="text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
                    {currentBookSlide.text}
                  </p>

                  {bookPageIdx === 0 && bookSlides.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setBookPageIdx(1)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-butter-border)] bg-[var(--color-surface)]/90 px-4 py-2 text-xs font-semibold text-[var(--color-butter-ink)] transition hover:border-[var(--color-butter-ink)] hover:bg-[var(--color-surface)]"
                    >
                      <BookOpenText className="h-3.5 w-3.5" aria-hidden="true" />
                      {isUk ? "Читати першу сторінку" : "Читать первую страницу"}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {/* Compact 8-page-ready single-row page flipper */}
                <div className="mt-8 flex items-center justify-between gap-2 border-t border-[var(--color-butter-border)] pt-5">
                  <button
                    type="button"
                    onClick={() =>
                      setBookPageIdx((i) => (i > 0 ? i - 1 : bookSlides.length - 1))
                    }
                    aria-label={isUk ? "Попередня сторінка" : "Предыдущая страница"}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--color-butter-border)] bg-[var(--color-surface)] text-[var(--color-ink)] transition hover:border-[var(--color-butter-ink)]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <div className="flex flex-wrap items-center justify-center gap-1">
                    {bookSlides.map((s, idx) => {
                      const isCover = idx === 0;
                      const active = idx === bookPageIdx;
                      return (
                        <button
                          key={s.label}
                          type="button"
                          title={s.label}
                          aria-current={active ? "page" : undefined}
                          onClick={() => setBookPageIdx(idx)}
                          className={`inline-flex h-8 items-center justify-center rounded-full text-xs font-bold tabular-nums transition ${
                            isCover ? "px-2.5" : "w-8"
                          } ${
                            active
                              ? "bg-[var(--color-butter-ink)] text-[var(--color-surface)] shadow-xs"
                              : "bg-[var(--color-surface)]/80 text-[var(--color-ink-2)] hover:bg-[var(--color-surface)] hover:text-[var(--color-ink)]"
                          }`}
                        >
                          {isCover ? (isUk ? "Обкл." : "Обл.") : idx}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setBookPageIdx((i) => (i + 1) % bookSlides.length)}
                    aria-label={isUk ? "Наступна сторінка" : "Следующая страница"}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--color-butter-border)] bg-[var(--color-surface)] text-[var(--color-ink)] transition hover:border-[var(--color-butter-ink)]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          }
          {/* 6 Bare Art-Style Prints + Visual 2-Layout Strip */}
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <IconPalette className="h-10 w-10 shrink-0" />
                <div>
                  <h3 className="font-display text-lg font-extrabold text-[var(--color-ink)]">
                    {isUk
                      ? `${resolvedStyleTiles.length} художніх стилів ілюстрацій`
                      : `${resolvedStyleTiles.length} художественных стилей иллюстраций`}
                  </h3>
                  <p className="text-xs text-[var(--color-muted)]">
                    {isUk
                      ? "Від ніжної акварелі до об’ємного 3D і пластиліну"
                      : "От нежной акварели до объёмного 3D и пластилина"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <IconBookLayouts className="h-9 w-9 shrink-0" />
                <span className="text-xs font-semibold text-[var(--color-ink-2)]">
                  {isUk
                    ? "2 формати верстки: класична книга або панорамний розворот"
                    : "2 формата вёрстки: классическая книга или панорамный разворот"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {resolvedStyleTiles.map((tile) => (
                <figure key={tile.src} className="group space-y-2">
                  <div className="overflow-hidden rounded-2xl shadow-xs">
                    <img
                      src={tile.src}
                      alt={tile.label[lang]}
                      className="aspect-square w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  </div>
                  <figcaption className="text-center text-xs font-semibold text-[var(--color-ink)]">
                    {tile.label[lang]}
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
          <div className="space-y-3">
            <SectionIndexEyebrow
              number="03"
              label={
                isUk
                  ? "Оживлення фото · старі та сімейні знімки"
                  : "Оживление фото · старые и семейные снимки"
              }
              accentClass="text-[var(--color-sage-ink)]"
            />
            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
              <h2 className="font-display max-w-2xl text-3xl font-extrabold leading-[1.15] text-[var(--color-ink)] sm:text-4xl">
                <IconLivingPhoto className="mr-2.5 inline-block h-9 w-9 align-[-0.2em] sm:mr-3 sm:h-11 sm:w-11" />
                {isUk
                  ? "Сімейні фотографії, які починають усміхатися й рухатися"
                  : "Семейные фотографии, которые начинают улыбаться и двигаться"}
              </h2>

              <div className="shrink-0 self-start lg:self-center">
                <PriceTicket
                  variant="sage"
                  price={`${photoPrice} ₴`}
                  details={
                    <>
                      <div className="font-semibold text-[var(--color-ink)]">
                        {isUk ? "За одне фото" : "За одно фото"}
                      </div>
                      <div>{isUk ? "безкоштовний повтор" : "бесплатный повтор"}</div>
                    </>
                  }
                />
              </div>
            </div>
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
              {isUk
                ? "Завантажте архівний портрет або улюблений кадр із телефона — дивіться прев’ю до списання оплати, з безкоштовною повторною спробою."
                : "Загрузите архивный портрет или любимый кадр с телефона — смотрите превью до списания оплаты, с бесплатной повторной попыткой."}
            </p>
          </div>

          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="flex flex-wrap gap-2 text-xs font-semibold text-[var(--color-ink)]">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-surface)]/90 px-3.5 py-1.5 shadow-xs">
                <Film className="h-3.5 w-3.5 text-[var(--color-sage-ink)]" aria-hidden="true" />
                {isUk ? "Старі й нові фото" : "Старые и новые фото"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-surface)]/90 px-3.5 py-1.5 shadow-xs">
                <RefreshCw className="h-3.5 w-3.5 text-[var(--color-sage-ink)]" aria-hidden="true" />
                {isUk ? "Безкоштовний повтор" : "Бесплатный повтор"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-surface)]/90 px-3.5 py-1.5 shadow-xs">
                <Send className="h-3.5 w-3.5 text-[var(--color-sage-ink)]" aria-hidden="true" />
                {isUk ? "1080p і надсилання в Telegram" : "1080p и отправка в Telegram"}
              </span>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2.5">
              <Link href={l("/create/photo-animation")} className="btn-primary px-6 py-3 text-sm">
                <ImagePlay className="h-4 w-4" aria-hidden="true" />
                {isUk ? "Оживити фото" : "Оживить фото"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href={l("/ozhyvyty-foto")} className="btn-secondary px-5 py-3 text-sm">
                <Images className="h-4 w-4 text-[var(--color-sage-ink)]" aria-hidden="true" />
                {isUk ? "Усі приклади" : "Все примеры"}
              </Link>
            </div>
          </div>

          <PhotoAnimationShowcase items={photoDemos} />
        </WaveBand>
      )}

      {/* ================================================================ */}
      {/* 5. HOW IT WORKS + PRIVACY PROMISE                                */}
      {/* ================================================================ */}
      {(() => {
        const defaultSteps = [
          {
            title: isUk ? "Розкажіть про героя" : "Расскажите о герое",
            description: isUk
              ? "Заповніть коротку форму за 2–3 хвилини: ім’я, вік, привід і за бажанням фотографію."
              : "Заполните короткую форму за 2–3 минуты: имя, возраст, повод и при желании фотографию.",
          },
          {
            title: isUk ? "Подивіться прев’ю" : "Посмотрите превью",
            description: isUk
              ? "Переконайтеся, що ім’я звучить лагідно, дитина впізнається, а рух на фото виглядає природно."
              : "Убедитесь, что имя звучит ласково, ребёнок узнаётся, а движение на фото выглядит естественно.",
          },
          {
            title: isUk ? "Оплатіть один раз" : "Оплатите один раз",
            description: isUk
              ? "Захищена разова оплата через Plata by mono. Жодних підписок і прихованих продовжень."
              : "Защищённая разовая оплата через Plata by mono. Никаких подписок и скрытых продлений.",
          },
          {
            title: isUk ? "Скачайте або в Telegram" : "Скачайте или в Telegram",
            description: isUk
              ? "Готовий HD-файл або PDF одразу відкривається в замовленні. Посилання надішлемо на пошту, зберігаємо 30 днів."
              : "Готовый HD-файл или PDF сразу открывается в заказе. Ссылку отправим на почту, храним 30 дней.",
          },
        ];
        const stepIcons = [
          <IconStepDetails key="s1" className="h-14 w-14" />,
          <IconStepPreview key="s2" className="h-14 w-14" />,
          <IconStepPay key="s3" className="h-14 w-14" />,
          <IconStepReceive key="s4" className="h-14 w-14" />,
        ];
        const stepsList =
          stepsBlock && stepsBlock.steps.length > 0 ? stepsBlock.steps : defaultSteps;
        const stepsColsClass =
          stepsBlock?.columns === 3
            ? "grid-cols-1 gap-5 sm:grid-cols-3"
            : "grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4";
        const privacyTitle =
          privacyBlock?.title?.trim() ||
          (isUk
            ? "Дбайливе ставлення до сімейних фотографій"
            : "Бережное отношение к семейным фотографиям");
        const privacyText =
          privacyBlock?.text?.trim() ||
          (isUk
            ? "Одразу під час завантаження ми видаляємо EXIF-метадані та геолокацію. Фотографії дитини й близьких ніколи не публікуються на сайті та видаляються після створення подарунка."
            : "Сразу при загрузке мы удаляем EXIF-метаданные и геолокацию. Фотографии ребёнка и близких никогда не публикуются на сайте и удаляются после создания подарка.");
        const privacyHref = privacyBlock?.href?.trim() || "/konfidentsiynist";

        return (
          <section id="how-it-works" className="scroll-mt-24 space-y-8">
            <div className="mx-auto max-w-2xl space-y-2.5 text-center">
              <h2 className="font-display text-3xl font-extrabold text-[var(--color-ink)] sm:text-4xl">
                {stepsBlock?.heading?.trim() ||
                  (isUk
                    ? "Як усе влаштовано — спокійно й без сюрпризів"
                    : "Как всё устроено — спокойно и без сюрпризов")}
              </h2>
              <p className="text-base text-[var(--color-ink-2)]">
                {isUk
                  ? "Від ідеї до готового файлу минає кілька хвилин, і на кожному кроці ви контролюєте результат."
                  : "От идеи до готового файла проходит несколько минут, и на каждом шаге вы контролируете результат."}
              </p>
            </div>

            <ol className={`grid ${stepsColsClass}`}>
              {stepsList.map((step, idx) => (
                <li
                  key={`${step.title}-${idx}`}
                  className="tactile-card flex flex-col justify-between p-6"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      {stepIcons[idx % stepIcons.length]}
                      <span className="font-display text-sm font-extrabold text-[var(--color-muted)]">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-extrabold text-[var(--color-ink)]">
                      {step.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                      {step.description}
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
                    {privacyTitle}
                  </h3>
                  <p className="max-w-3xl text-sm leading-relaxed text-[var(--color-ink-2)]">
                    {privacyText}
                  </p>
                </div>
              </div>
              <Link href={l(privacyHref)} className="btn-secondary shrink-0 px-4 py-2 text-xs">
                {isUk ? "Політика приватності" : "Политика приватности"}
              </Link>
            </div>
          </section>
        );
      })()}

      {/* ================================================================ */}
      {/* 6. REVIEWS (ONLY WHEN REAL REVIEWS EXIST IN PAYLOAD)             */}
      {/* ================================================================ */}
      {resolvedReviews.length > 0 && (
        <section className="space-y-7">
          <div className="space-y-2">
            <h2 className="font-display text-3xl font-extrabold text-[var(--color-ink)] sm:text-4xl">
              {reviewsBlock?.heading?.trim() || (isUk ? "Відгуки сімей" : "Отзывы семей")}
            </h2>
            <p className="text-base text-[var(--color-ink-2)]">
              {reviewsBlock?.eyebrow?.trim() ||
                (isUk
                  ? "Живі враження батьків і близьких, які вже подарували VideoVitannya."
                  : "Живые впечатления родителей и близких, которые уже подарили VideoVitannya.")}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {resolvedReviews.map((review) => {
              if (review.reviewType === "instagram") {
                const embedUrl = toInstagramEmbedUrl(review.instagramUrl);
                return (
                  <article key={review.id} className="tactile-card overflow-hidden p-4">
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
                          {isUk ? "Відкрити" : "Открыть"}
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
                        title={`${isUk ? "Відгук" : "Отзыв"} ${review.authorName}`}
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
        items={resolvedFaqItems}
        title={{
          uk: faqBlock?.heading?.trim() || "Часті запитання",
          ru: faqBlock?.heading?.trim() || "Частые вопросы",
        }}
        subtitle={{
          uk:
            faqBlock?.subtitle?.trim() ||
            "Усе важливе про перегляд до оплати, приватність фотографій, друк і оплату.",
          ru:
            faqBlock?.subtitle?.trim() ||
            "Всё важное про предпросмотр, приватность фотографий, печать и оплату.",
        }}
      />

      {/* ================================================================ */}
      {/* 8. BLOG GRID                                                     */}
      {/* ================================================================ */}
      {articles.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="font-display text-3xl font-extrabold text-[var(--color-ink)] sm:text-4xl">
                {blogBlock?.heading?.trim() ||
                  (isUk ? "Корисне з блогу" : "Полезное из блога")}
              </h2>
              <p className="text-base text-[var(--color-ink-2)]">
                {isUk
                  ? "Ідеї, як гарно вручити подарунок і які деталі найбільше запам’ятовуються дітям."
                  : "Идеи, как вручить подарок красиво и какие детали особенно запоминаются детям."}
              </p>
            </div>
            <Link href={l("/blog")} className="btn-secondary px-5 py-2.5 text-sm">
              {blogBlock?.viewAllLabel?.trim() || (isUk ? "Усі статті" : "Все статьи")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <ArticleCards articles={articles.slice(0, blogLimit)} />
        </section>
      )}

      {/* Optional custom CMS blocks added by editors in Payload HomeTemplate */}
      {extraCustomBlocks.length > 0 && (
        <RenderBlocks
          blocks={extraCustomBlocks}
          services={services}
          showcases={showcases}
          articles={articles}
        />
      )}

      {/* ================================================================ */}
      {/* 9. WARM FINAL CTA WITH DECORATED BACKGROUND & BUTTON ICONS       */}
      {/* ================================================================ */}
      <section className="cta-banner-pattern relative overflow-hidden rounded-[32px] border border-[var(--color-butter-border)] px-6 py-10 text-center shadow-[var(--shadow-card)] sm:px-12 sm:py-14">
        <div className="mx-auto max-w-2xl space-y-5">
          <h2 className="font-display text-3xl font-extrabold text-[var(--color-ink)] sm:text-4xl">
            {ctaBlock?.heading?.trim() ||
              (isUk
                ? "Готові зробити подарунок, який захочеться переглядати?"
                : "Готовы сделать подарок, который захочется пересматривать?")}
          </h2>
          <p className="text-base leading-relaxed text-[var(--color-ink-2)]">
            {ctaBlock?.subtitle?.trim() ||
              (isUk
                ? "Оберіть формат — заповнення займе пару хвилин, а готовий результат ви побачите ще до оплати."
                : "Выберите формат — заполнение займёт пару минут, а готовый результат вы увидите ещё до оплаты.")}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {videoEnabled && (
              <Link href={l("/create/video")} className="btn-primary px-6 py-3.5 text-sm">
                <Video className="h-4 w-4" aria-hidden="true" />
                {isUk ? "Відео від Миколая" : "Видео от Николая"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
            {storybookEnabled && (
              <Link href={l("/create/storybook")} className="btn-secondary px-6 py-3.5 text-sm">
                <BookOpen className="h-4 w-4 text-[var(--color-butter-ink)]" aria-hidden="true" />
                {isUk ? "Іменна казка PDF" : "Именная сказка PDF"}
              </Link>
            )}
            {photoEnabled && (
              <Link href={l("/create/photo-animation")} className="btn-secondary px-6 py-3.5 text-sm">
                <ImagePlay className="h-4 w-4 text-[var(--color-sage-ink)]" aria-hidden="true" />
                {isUk ? "Оживити фото" : "Оживить фото"}
              </Link>
            )}
            {!videoEnabled && !storybookEnabled && !photoEnabled && ctaBlock?.buttonLabel && (
              <Link
                href={ctaBlock.buttonHref?.startsWith("#") ? ctaBlock.buttonHref : l(ctaBlock.buttonHref || "/tsiny")}
                className="btn-primary px-6 py-3.5 text-sm"
              >
                {ctaBlock.buttonLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

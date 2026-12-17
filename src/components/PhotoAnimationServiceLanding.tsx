"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Film,
  Heart,
  History,
  ImagePlay,
  Images,
  ListChecks,
  RefreshCw,
  Send,
  Smile,
  Sparkles,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { usePricing } from "@/components/PricingContext";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ArticleCards } from "@/components/ArticleCards";
import { RenderBlocks } from "@/components/RenderBlocks";
import { PhotoAnimationShowcase } from "@/components/PhotoAnimationShowcase";
import { WaveBand } from "@/components/WaveBand";
import { PriceTicket } from "@/components/PriceTicket";
import { SectionIndexEyebrow } from "@/components/SectionIndexEyebrow";
import { RelatedServicesSection } from "@/components/RelatedServicesSection";
import {
  HandUnderline,
  IconDeliverySend,
  IconLivingPhoto,
  IconOneTimePay,
  IconPreviewEye,
  IconPrivacyShield,
  IconStepDetails,
  IconStepPay,
  IconStepPreview,
  IconStepReceive,
} from "@/components/TactileIcons";
import type {
  CmsBlogPostItem,
  CmsServiceItem,
  CmsServiceSection,
  CmsShowcasesBundle,
  PhotoAnimationDemo,
} from "@/lib/cms-content";

const FALLBACK_PHOTO_DEMOS: PhotoAnimationDemo[] = [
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
];

function renderPhotoHeading(h1: string): ReactNode {
  const match = h1.match(/(Оживить\s+фото|Оживити\s+фото)/i);
  if (!match || match.index === undefined) {
    return h1;
  }
  const before = h1.slice(0, match.index);
  const phrase = match[0];
  const after = h1.slice(match.index + phrase.length);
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

function HighlightIcon({ index }: { index: number }) {
  if (index === 0) return <IconLivingPhoto className="h-11 w-11 shrink-0" />;
  if (index === 1) return <IconPrivacyShield className="h-11 w-11 shrink-0" />;
  return <IconPreviewEye className="h-11 w-11 shrink-0" />;
}

function StepIcon({ index }: { index: number }) {
  if (index === 0) return <IconStepDetails className="h-14 w-14 shrink-0" />;
  if (index === 1) return <IconStepPreview className="h-14 w-14 shrink-0" />;
  if (index === 2) return <IconStepPay className="h-14 w-14 shrink-0" />;
  return <IconStepReceive className="h-14 w-14 shrink-0" />;
}

function getStepTitle(index: number, isUk: boolean): string {
  const titles = isUk
    ? [
        "Завантажте фото й підтвердіть холд",
        "Перегляньте прев’ю або повторіть",
        "Заберіть HD-відео чи скасуйте замовлення",
      ]
    : [
        "Загрузите фото и подтвердите холд",
        "Посмотрите превью или повторите",
        "Заберите HD-видео или отмените заказ",
      ];
  return titles[index] ?? (isUk ? `Крок ${index + 1}` : `Шаг ${index + 1}`);
}

export function PhotoAnimationServiceLanding({
  item,
  allServices = [],
  showcases,
  relatedItems = [],
  articles = [],
}: {
  item: CmsServiceItem;
  allServices?: CmsServiceItem[];
  showcases?: CmsShowcasesBundle;
  relatedItems?: CmsServiceItem[];
  articles?: CmsBlogPostItem[];
}) {
  const { lang, l } = useLanguage();
  const { pricing } = usePricing();
  const isUk = lang === "uk";

  const rawDemos = showcases?.photoAnimations;
  const photoAnimations =
    rawDemos && rawDemos.length > 0 ? rawDemos : FALLBACK_PHOTO_DEMOS;

  const svcConfig = pricing.services.photo_animation;
  const isLiveOrderable = Boolean(
    item.ctaOrderUrl &&
      item.status === "active" &&
      (svcConfig ? svcConfig.enabled && !svcConfig.comingSoon : true)
  );
  const photoPrice = svcConfig?.basePriceUah ?? item.basePriceUah ?? 50;
  const orderHref = item.ctaOrderUrl || "/create/photo-animation";
  const albumService = allServices.find(service => service.serviceKey === "photo_album" && service.status === "active");

  // Extract CMS sections by role so we can pair the two photo-guide blocks visually
  const stepsSection: CmsServiceSection | undefined = item.sections.find(
    (s) => s.steps && s.steps.length > 0
  );
  const pricingSection: CmsServiceSection | undefined = item.sections.find(
    (s) => s.includePriceNote || s.priceLink
  );
  const storySections = item.sections.filter(
    (s) => !(s.steps && s.steps.length > 0) && !s.includePriceNote && !s.priceLink
  );
  const suitableSection = storySections[0];
  const tipsSection = storySections[1];

  // Always show a balanced 3-card highlight strip below Hero
  const highlights = [...item.features.slice(0, 3)];
  if (highlights.length < 3) {
    highlights.push(
      isUk
        ? "Перегляд готового ролика до списання оплати та безкоштовний повтор"
        : "Просмотр готового ролика до списания оплаты и бесплатный повтор"
    );
  }

  const coverImage = item.coverImageUrl || "/samples/photo_animation_cover.webp";
  const thumbSecondary =
    photoAnimations[0]?.posterUrl || "/samples/photo-animation/8317785.webp";

  return (
    <div className="space-y-20 pb-2 sm:space-y-24">
      {/* ================================================================== */}
      {/* 1. CLEAN OPEN-DESK HERO (CALM STATIC VISUAL — VIDEOS RIGHT BELOW!) */}
      {/* ================================================================== */}
      <section className="pt-1 sm:pt-3">
        <Breadcrumbs items={[{ label: item.label }]} />

        <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:items-center lg:gap-12">
          {/* Left column: eyebrow, H1, intro, PriceTicket, CTA buttons */}
          <div className="space-y-5">
            <SectionIndexEyebrow
              number="01"
              label={
                isUk
                  ? "Оживлення фото · старі та сімейні знімки"
                  : "Оживление фото · старые и семейные снимки"
              }
              accentClass="text-[var(--color-sage-ink)]"
            />

            <h1 className="font-display text-3xl font-extrabold leading-[1.08] text-[var(--color-ink)] sm:text-5xl lg:text-[3.15rem]">
              {renderPhotoHeading(item.h1)}
            </h1>

            <p className="max-w-[54ch] text-base leading-relaxed text-[var(--color-ink-2)] sm:text-lg">
              {item.intro}
            </p>

            {/* Die-cut Sage PriceTicket + 2 crisp stacked facts */}
            <div className="flex flex-wrap items-center gap-5 pt-1">
              {isLiveOrderable && photoPrice > 0 && (
                <PriceTicket
                  variant="sage"
                  cutoutBgClass="bg-[var(--color-paper)]"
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
              )}

              <div className="space-y-1.5 text-xs font-semibold text-[var(--color-ink-2)] sm:text-sm">
                <div className="flex items-center gap-2">
                  <Film className="h-4 w-4 shrink-0 text-[var(--color-sage-ink)]" aria-hidden="true" />
                  <span>{isUk ? "Full HD 1080p без водяних знаків" : "Full HD 1080p без водяных знаков"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <RefreshCw className="h-4 w-4 shrink-0 text-[var(--color-sage-ink)]" aria-hidden="true" />
                  <span>{isUk ? "Прев’ю до списання + повтор" : "Превью до списания + повтор"}</span>
                </div>
              </div>
            </div>

            {albumService && <p className="text-sm text-[var(--color-ink-2)]">
              {isUk ? "Кілька світлин?" : "Несколько снимков?"} <Link href={l(`/${albumService.slug}`)} className="font-semibold underline">{albumService.title}</Link>
            </p>}
            {/* Primary & Secondary CTA pills with icons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {isLiveOrderable && (
                <Link
                  href={l(orderHref)}
                  className="btn-primary px-7 py-3.5 text-sm sm:text-base"
                >
                  <ImagePlay className="h-4 w-4" aria-hidden="true" />
                  {isUk ? "Оживити фото" : "Оживить фото"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
              <a
                href="#demo"
                className="btn-secondary px-6 py-3.5 text-sm sm:text-base"
              >
                <Images
                  className="h-4 w-4 text-[var(--color-sage-ink)]"
                  aria-hidden="true"
                />
                {isUk ? "Дивитись приклади" : "Смотреть примеры"}
              </a>
            </div>
          </div>

          {/* Right column: calm frameless editorial cover photo */}
          <div className="min-w-0 space-y-2.5">
            <a
              href="#demo"
              className="group block overflow-hidden rounded-[28px] bg-[var(--color-surface)] shadow-[var(--shadow-card-hover)] transition duration-300 hover:-translate-y-0.5"
            >
              <img
                src={coverImage}
                alt={
                  isUk
                    ? "Оживлення сімейних та архівних фотографій"
                    : "Оживление семейных и архивных фотографий"
                }
                className="aspect-[16/10] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
              />
            </a>
            {item.heroFootnote && (
              <p className="px-1 text-xs text-[var(--color-muted)]">
                {item.heroFootnote}{" "}
                {isUk
                  ? "Оплату можна скасувати в один клік, якщо результат не підійде."
                  : "Оплату можно отменить в один клик, если результат не подойдёт."}
              </p>
            )}
          </div>
        </div>

        {/* Balanced 3-column Key Highlights Strip */}
        <ul className="mt-9 grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {highlights.slice(0, 3).map((feat, idx) => (
            <li
              key={feat}
              className="flex items-center gap-3.5 rounded-2xl border border-[var(--color-rule-2)] bg-[var(--color-surface)] px-4 py-4 shadow-xs"
            >
              <HighlightIcon index={idx} />
              <span className="text-sm font-medium leading-snug text-[var(--color-ink)]">
                {feat}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* ================================================================== */}
      {/* 2. FULL-BLEED SAGE WAVE BAND (#demo) — BEFORE / AFTER SHOWCASE     */}
      {/* ================================================================== */}
      <WaveBand id="demo" variant="sage" className="space-y-8">
        <div className="space-y-4">
          <SectionIndexEyebrow
            number="02"
            label={
              isUk
                ? "Приклади оживлення до та після"
                : "Примеры оживления до и после"
            }
            accentClass="text-[var(--color-sage-ink)]"
          />

          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="space-y-1.5">
              <h2 className="font-display text-3xl font-extrabold leading-[1.15] text-[var(--color-ink)] sm:text-4xl">
                <IconLivingPhoto className="mr-2.5 inline-block h-9 w-9 align-[-0.2em] sm:mr-3 sm:h-11 sm:w-11" />
                {isUk
                  ? "Приклади оживлення фото"
                  : "Примеры оживления фото"}
              </h2>
              <p className="text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
                {isUk
                  ? "Зліва — вихідний знімок, справа — готове плавне відео. Натискайте на мініатюри нижче, щоб переглянути всі приклади."
                  : "Слева — исходный снимок, справа — готовое плавное видео. Переключайте миниатюры ниже, чтобы посмотреть все примеры."}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2 text-xs font-semibold text-[var(--color-ink)]">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-surface)]/92 px-3.5 py-1.5 shadow-xs">
                <Film className="h-3.5 w-3.5 text-[var(--color-sage-ink)]" aria-hidden="true" />
                {isUk ? "Старі й нові фото" : "Старые и новые фото"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-surface)]/92 px-3.5 py-1.5 shadow-xs">
                <RefreshCw className="h-3.5 w-3.5 text-[var(--color-sage-ink)]" aria-hidden="true" />
                {isUk ? "Безкоштовний повтор" : "Бесплатный повтор"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-surface)]/92 px-3.5 py-1.5 shadow-xs">
                <Send className="h-3.5 w-3.5 text-[var(--color-sage-ink)]" aria-hidden="true" />
                {isUk ? "1080p і Telegram" : "1080p и Telegram"}
              </span>
            </div>
          </div>
        </div>

        <PhotoAnimationShowcase items={photoAnimations} />

        {isLiveOrderable && (
          <div className="flex flex-col justify-between gap-4 border-t border-[var(--color-sage-border)] pt-6 sm:flex-row sm:items-center">
            <p className="text-xs leading-relaxed text-[var(--color-ink-2)] sm:text-sm">
              {isUk
                ? "Готові побачити, як оживе ваш знімок? Завантаження займає 30 секунд."
                : "Готовы увидеть, как оживёт ваш снимок? Загрузка занимает 30 секунд."}
            </p>
            <Link
              href={l(orderHref)}
              className="btn-primary shrink-0 self-start px-6 py-3 text-sm sm:self-auto"
            >
              <ImagePlay className="h-4 w-4" aria-hidden="true" />
              {isUk ? "Оживити своє фото" : "Оживить своё фото"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        )}
      </WaveBand>

      {/* ================================================================== */}
      {/* 3. VISUAL PHOTO GUIDE: WHAT WORKS + TIPS (REPLACES 2 BORING BOXES) */}
      {/* ================================================================== */}
      {(suitableSection || tipsSection) && (
        <section className="space-y-7">
          <div className="space-y-2.5">
            <SectionIndexEyebrow
              number="03"
              label={
                isUk
                  ? "Підбір фотографії для кращого результату"
                  : "Подбор фотографии для лучшего результата"
              }
              accentClass="text-[var(--color-sage-ink)]"
            />
            <h2 className="font-display text-3xl font-extrabold leading-[1.15] text-[var(--color-ink)] sm:text-4xl">
              {isUk
                ? "Які знімки оживають найкраще"
                : "Какие снимки оживают лучше всего"}
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Left Card: Suitable Photo Types with 4 visual category mini-cards */}
            {suitableSection && (
              <article className="card-pattern-sage flex flex-col justify-between gap-6 rounded-[28px] border border-[var(--color-sage-border)] p-6 shadow-[var(--shadow-card)] sm:p-8">
                <div className="space-y-4">
                  <div className="flex items-center gap-3.5">
                    <IconLivingPhoto className="h-12 w-12 shrink-0" />
                    <h3 className="font-display text-2xl font-extrabold text-[var(--color-ink)]">
                      {suitableSection.title}
                    </h3>
                  </div>

                  <p className="text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
                    {suitableSection.text}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {[
                    {
                      icon: <History className="h-4 w-4 text-[var(--color-sage-ink)]" aria-hidden="true" />,
                      title: isUk ? "Архівні й ретро" : "Архивные и ретро",
                      note: isUk ? "Чорно-білі та сепія" : "Чёрно-белые и сепия",
                    },
                    {
                      icon: <Heart className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />,
                      title: isUk ? "Портрети рідних" : "Портреты близких",
                      note: isUk ? "Бабусі, дідусі, батьки" : "Бабушки, дедушки, родители",
                    },
                    {
                      icon: <Smile className="h-4 w-4 text-[var(--color-butter-ink)]" aria-hidden="true" />,
                      title: isUk ? "Дитячі й сімейні" : "Детские и семейные",
                      note: isUk ? "Живі усмішки й обійми" : "Живые улыбки и объятия",
                    },
                    {
                      icon: <Camera className="h-4 w-4 text-[var(--color-sky-ink)]" aria-hidden="true" />,
                      title: isUk ? "Пам’ятні моменти" : "Памятные кадры",
                      note: isUk ? "Весілля, подорожі, свята" : "Свадьбы, поездки, праздники",
                    },
                  ].map((cat) => (
                    <div
                      key={cat.title}
                      className="flex items-start gap-2.5 rounded-2xl border border-[var(--color-sage-border)]/80 bg-[var(--color-surface)]/90 px-3.5 py-3 shadow-2xs"
                    >
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[var(--color-paper)]">
                        {cat.icon}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--color-ink)] sm:text-sm">
                          {cat.title}
                        </div>
                        <div className="text-[11px] text-[var(--color-muted)] sm:text-xs">
                          {cat.note}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            )}

            {/* Right Card: Practical Photo Tips with Do / Avoid visual checklist */}
            {tipsSection && (
              <article className="card-pattern-butter flex flex-col justify-between gap-6 rounded-[28px] border border-[var(--color-butter-border)] p-6 shadow-[var(--shadow-card)] sm:p-8">
                <div className="space-y-4">
                  <div className="flex items-center gap-3.5">
                    <IconPreviewEye className="h-12 w-12 shrink-0" />
                    <h3 className="font-display text-2xl font-extrabold text-[var(--color-ink)]">
                      {tipsSection.title}
                    </h3>
                  </div>

                  <p className="text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
                    {tipsSection.text}
                  </p>
                </div>

                <ul className="space-y-3 border-t border-[var(--color-butter-border)] pt-5 text-xs sm:text-sm">
                  <li className="flex items-start gap-2.5 text-[var(--color-ink)]">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-sage-ink)]"
                      aria-hidden="true"
                    />
                    <span>
                      <strong>
                        {isUk ? "Чітке обличчя анфас:" : "Чёткое лицо анфас:"}
                      </strong>{" "}
                      {isUk
                        ? "природна міміка, погляд і м’яка усмішка без спотворень."
                        : "естественная мимика, взгляд и мягкая улыбка без искажений."}
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5 text-[var(--color-ink)]">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-sage-ink)]"
                      aria-hidden="true"
                    />
                    <span>
                      <strong>
                        {isUk ? "Рівне світло без відблисків:" : "Ровный свет без бликов:"}
                      </strong>{" "}
                      {isUk
                        ? "якщо перезнімаєте паперове фото телефоном, робіть це без спалаху."
                        : "если переснимаете бумажное фото телефоном, снимайте без вспышки."}
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5 text-[var(--color-ink)]">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-sage-ink)]"
                      aria-hidden="true"
                    />
                    <span>
                      <strong>
                        {isUk ? "Підказка для руху:" : "Пожелание к движению:"}
                      </strong>{" "}
                      {isUk
                        ? "у формі можна описати бажану дію — усмішка, обійми чи помах рукою."
                        : "в форме можно подсказать желаемое действие — улыбка, объятие или взмах рукой."}
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5 text-[var(--color-ink-2)]">
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]"
                      aria-hidden="true"
                    />
                    <span>
                      <strong>
                        {isUk ? "Краще уникати:" : "Лучше избегать:"}
                      </strong>{" "}
                      {isUk
                        ? "сильно розмитих, дуже темних кадрів або зовсім дрібних облич удалині."
                        : "сильно размытых, слишком тёмных кадров или совсем мелких лиц вдалеке."}
                    </span>
                  </li>
                </ul>
              </article>
            )}
          </div>
        </section>
      )}

      {/* ================================================================== */}
      {/* 4. STEPS + PRIVACY PROMISE                                         */}
      {/* ================================================================== */}
      {stepsSection && stepsSection.steps && stepsSection.steps.length > 0 && (
        <section className="space-y-8">
          <div className="space-y-2.5">
            <SectionIndexEyebrow
              number="04"
              label={isUk ? "Як це працює" : "Как это работает"}
              accentClass="text-[var(--color-sage-ink)]"
            />
            <h2 className="font-display text-3xl font-extrabold leading-[1.15] text-[var(--color-ink)] sm:text-4xl">
              {stepsSection.title}
            </h2>
            <p className="text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
              {isUk
                ? "Спершу ви дивитесь готовий результат — якщо не сподобається, повторіть безкоштовно або скасуйте замовлення."
                : "Сначала вы видите готовый результат — если не понравится, повторите бесплатно или отмените заказ без списания."}
            </p>
          </div>

          <ol className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {stepsSection.steps.map((stepText, idx) => (
              <li key={idx} className="tactile-card flex flex-col justify-between p-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <StepIcon index={idx} />
                    <span className="font-display text-sm font-extrabold text-[var(--color-muted)]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-extrabold text-[var(--color-ink)]">
                    {getStepTitle(idx, isUk)}
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                    {stepText}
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
                  {isUk
                    ? "Дбайливе ставлення до сімейних фотографій"
                    : "Бережное отношение к семейным фотографиям"}
                </h3>
                <p className="max-w-3xl text-sm leading-relaxed text-[var(--color-ink-2)]">
                  {isUk
                    ? "Одразу під час завантаження ми очищаємо EXIF-метадані та геолокацію. Ваші фотографії ніде не публікуються, використовуються лише для анімації та автоматично видаляються із сервера після обробки."
                    : "Сразу при загрузке мы удаляем EXIF-метаданные и геолокацию. Ваши фотографии нигде не публикуются, используются только для анимации и автоматически удаляются с сервера после обработки."}
                </p>
              </div>
            </div>
            <Link
              href={l("/konfidentsiynist")}
              className="btn-secondary shrink-0 px-4 py-2 text-xs"
            >
              {isUk ? "Політика приватності" : "Политика приватности"}
            </Link>
          </div>
        </section>
      )}

      {/* ================================================================== */}
      {/* 5. VISUAL PRICING & DELIVERY SECTION (MATCHING STORYBOOK STYLE)    */}
      {/* ================================================================== */}
      {pricingSection && (
        <section className="hero-sage-pattern overflow-hidden rounded-[32px] border border-[var(--color-sage-border)] p-6 shadow-[var(--shadow-card)] sm:p-10">
          <div className="space-y-7">
            {/* Top row: Eyebrow top-left + Heading + All Prices button */}
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
              <div className="space-y-2.5">
                <SectionIndexEyebrow
                  number="05"
                  label={pricingSection.title}
                  accentClass="text-[var(--color-sage-ink)]"
                />
                <h2 className="font-display text-3xl font-extrabold leading-[1.15] text-[var(--color-ink)] sm:text-4xl">
                  <IconLivingPhoto className="mr-2.5 inline-block h-9 w-9 align-[-0.2em] sm:mr-3 sm:h-11 sm:w-11" />
                  {isUk
                    ? "Прозора ціна за одне оживлене фото"
                    : "Прозрачная цена за одно ожившее фото"}
                </h2>
                <p className="max-w-3xl text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
                  {pricingSection.text}{" "}
                  {isUk
                    ? "Оплата списується лише після того, як ви оберете готовий ролик."
                    : "Оплата списывается только после того, как вы выберете готовый ролик."}
                </p>
              </div>

              {pricingSection.priceLink && (
                <Link
                  href={l("/tsiny")}
                  className="btn-secondary shrink-0 self-start px-5 py-2.5 text-sm lg:self-end"
                >
                  <ListChecks
                    className="h-4 w-4 text-[var(--color-sage-ink)]"
                    aria-hidden="true"
                  />
                  {isUk ? "Усі ціни" : "Все цены"}
                </Link>
              )}
            </div>

            {/* Two visual tactile cards: Main 50 ₴ Card + Free Retry Guarantee Card */}
            <div className="grid gap-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
              {/* Card 1: Single Photo Animation 50 ₴ */}
              <div className="flex flex-col justify-between gap-5 rounded-[26px] border-2 border-[var(--color-sage-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-sage-bg)] px-3 py-1 text-xs font-bold text-[var(--color-sage-ink)]">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      {isUk ? "Full HD 1080p · без водяних знаків" : "Full HD 1080p · без водяных знаков"}
                    </span>
                    <h3 className="font-display text-xl font-extrabold text-[var(--color-ink)] sm:text-2xl">
                      {isUk ? "Оживлення однієї фотографії" : "Оживление одной фотографии"}
                    </h3>
                    <p className="text-xs leading-relaxed text-[var(--color-ink-2)] sm:text-sm">
                      {isUk
                        ? "Плавне відео у високій якості, готове до завантаження на телефон та надсилання рідним у Telegram."
                        : "Плавное видео в высоком качестве, готовое для скачивания на телефон и отправки близким в Telegram."}
                    </p>
                  </div>

                  {/* Miniature fanned photo preview */}
                  <div className="relative hidden h-20 w-24 shrink-0 sm:block">
                    <img
                      src={thumbSecondary}
                      alt=""
                      aria-hidden="true"
                      className="absolute right-0 top-1.5 h-16 w-16 rotate-6 rounded-xl border-2 border-[var(--color-surface)] object-cover shadow-xs"
                    />
                    <img
                      src={coverImage}
                      alt=""
                      aria-hidden="true"
                      className="absolute left-0 top-0 h-17 w-16 -rotate-4 rounded-xl border-2 border-[var(--color-surface)] object-cover shadow-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--color-rule-2)] pt-4">
                  <div className="flex items-baseline gap-2">
                    <span className="font-display text-4xl font-extrabold text-[var(--color-sage-ink)]">
                      {photoPrice} ₴
                    </span>
                    <span className="text-xs font-medium text-[var(--color-muted)]">
                      {isUk ? "разова оплата" : "разовая оплата"}
                    </span>
                  </div>
                  {isLiveOrderable && (
                    <Link
                      href={l(orderHref)}
                      className="btn-primary px-6 py-3 text-xs sm:text-sm"
                    >
                      <ImagePlay className="h-4 w-4" aria-hidden="true" />
                      {isUk ? "Оживити фото" : "Оживить фото"}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </div>

              {/* Card 2: Free Second Try & Cancelable Hold */}
              <div className="flex flex-col justify-between gap-5 rounded-[26px] border border-[var(--color-butter-border)] bg-[var(--color-surface)] p-5 shadow-xs sm:p-6">
                <div className="space-y-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-butter-bg)] px-3 py-1 text-xs font-bold text-[var(--color-butter-ink)]">
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                    {isUk ? "Вже у вартості" : "Уже включено в цену"}
                  </span>
                  <h3 className="font-display text-xl font-extrabold text-[var(--color-ink)] sm:text-2xl">
                    {isUk
                      ? "Безкоштовний повтор до оплати"
                      : "Бесплатный повтор до оплаты"}
                  </h3>
                  <p className="text-xs leading-relaxed text-[var(--color-ink-2)] sm:text-sm">
                    {isUk
                      ? "Якщо перший варіант руху захочеться зробити інакше, ви зможете безкоштовно створити другу версію й обрати кращу — або просто скасувати замовлення."
                      : "Если первый вариант движения захочется сделать иначе, вы сможете бесплатно создать вторую версию и выбрать лучшую — или просто отменить заказ."}
                  </p>
                </div>

                <div className="flex items-center gap-2 border-t border-[var(--color-rule-2)] pt-4 text-xs font-semibold text-[var(--color-sage-ink)]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {isUk
                      ? "Скасування в один клік миттєво знімає холд на картці"
                      : "Отмена в один клик мгновенно снимает холд на карте"}
                  </span>
                </div>
              </div>
            </div>

            {/* 3-Item Zero-Risk Payment & Delivery Strip */}
            <div className="grid gap-3.5 md:grid-cols-3">
              {[
                {
                  icon: <IconPreviewEye className="h-10 w-10 shrink-0" />,
                  title: isUk ? "Прев’ю до списання" : "Превью до списания",
                  desc: isUk
                    ? "Спочатку переглядаєте анімацію, а потім вирішуєте, чи забирати ролик."
                    : "Сначала смотрите анимацию, а потом решаете, забирать ли ролик.",
                },
                {
                  icon: <IconOneTimePay className="h-10 w-10 shrink-0" />,
                  title: isUk ? "Холд Plata by mono" : "Холд Plata by mono",
                  desc: isUk
                    ? "Без підписок і прихованих платежів — разова оплата за обране відео."
                    : "Без подписок и скрытых платежей — разовая оплата за выбранное видео.",
                },
                {
                  icon: <IconDeliverySend className="h-10 w-10 shrink-0" />,
                  title: isUk ? "Зберігання відео 30 днів" : "Хранение видео 30 дней",
                  desc: isUk
                    ? "Готовий Full HD 1080p файл доступний у замовленні та в Telegram."
                    : "Готовый Full HD 1080p файл доступен в заказе и отправляется в Telegram.",
                },
              ].map((fact) => (
                <div
                  key={fact.title}
                  className="flex items-start gap-3 rounded-2xl border border-[var(--color-sage-border)]/80 bg-[var(--color-surface)]/85 px-4 py-3.5"
                >
                  {fact.icon}
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[var(--color-ink)]">
                      {fact.title}
                    </div>
                    <div className="text-xs leading-relaxed text-[var(--color-ink-2)]">
                      {fact.desc}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ================================================================== */}
      {/* 6. FREE VISUAL BUILDER AREA (FAQ, REVIEWS, CUSTOM CMS BLOCKS)      */}
      {/* ================================================================== */}
      {item.extraBlocks.length > 0 && (
        <RenderBlocks
          blocks={item.extraBlocks}
          services={allServices}
          showcases={showcases}
          articles={articles}
        />
      )}

      {/* ================================================================== */}
      {/* 7. RELATED GIFTS (MATCHING HOMEPAGE TACTILE PASTEL WORLDS)         */}
      {/* ================================================================== */}
      <RelatedServicesSection
        items={relatedItems}
        subtitle={{
          uk: "Подаруйте ще іменне відео від Святого Миколая або власну ілюстровану казку.",
          ru: "Подарите ещё именное видео от Святого Николая или собственную иллюстрированную сказку.",
        }}
      />

      {/* ================================================================== */}
      {/* 8. RELEVANT BLOG ARTICLES (ONLY WHEN MATCHING ARTICLES EXIST)      */}
      {/* ================================================================== */}
      {articles.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="font-display text-3xl font-extrabold text-[var(--color-ink)] sm:text-4xl">
                {isUk ? "Корисні статті за темою" : "Полезные статьи по теме"}
              </h2>
              <p className="text-base text-[var(--color-ink-2)]">
                {isUk
                  ? "Ідеї для сімейних подарунків та поради, як підготувати старі фотографії."
                  : "Идеи для семейных подарков и советы, как подготовить старые фотографии."}
              </p>
            </div>
            <Link href={l("/blog")} className="btn-secondary px-5 py-2.5 text-sm">
              {isUk ? "Усі статті" : "Все статьи"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <ArticleCards articles={articles} />
        </section>
      )}

      {/* ================================================================== */}
      {/* 9. WARM DECORATED FINAL CTA BANNER                                 */}
      {/* ================================================================== */}
      {isLiveOrderable && (
        <section className="cta-banner-pattern relative overflow-hidden rounded-[32px] border border-[var(--color-butter-border)] px-6 py-10 text-center shadow-[var(--shadow-card)] sm:px-12 sm:py-14">
          <div className="mx-auto max-w-2xl space-y-5">
            <h2 className="font-display text-3xl font-extrabold text-[var(--color-ink)] sm:text-4xl">
              {isUk
                ? "Готові побачити, як оживе ваша улюблена фотографія?"
                : "Готовы увидеть, как оживёт ваша любимая фотография?"}
            </h2>
            <p className="text-base leading-relaxed text-[var(--color-ink-2)]">
              {isUk
                ? "Завантажте сімейний чи архівний знімок — подивитесь результат до фінальної оплати з безкоштовною повторною спробою."
                : "Загрузите семейный или архивный снимок — посмотрите результат до финального списания с бесплатной повторной попыткой."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link href={l(orderHref)} className="btn-primary px-7 py-3.5 text-sm sm:text-base">
                <ImagePlay className="h-4 w-4" aria-hidden="true" />
                {isUk ? "Оживити фото" : "Оживить фото"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a href="#demo" className="btn-secondary px-6 py-3.5 text-sm sm:text-base">
                <Images
                  className="h-4 w-4 text-[var(--color-sage-ink)]"
                  aria-hidden="true"
                />
                {isUk ? "Дивитись приклади" : "Смотреть примеры"}
              </a>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

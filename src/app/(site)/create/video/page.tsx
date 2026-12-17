"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { usePricing } from "@/components/PricingContext";
import { DynamicVideoForm } from "@/components/DynamicVideoForm";
import { IconVideoGift } from "@/components/TactileIcons";
import type { PublicVideoTemplateConfig } from "@/lib/video/form-config";
import { VIDEO_PRAISE_OPTIONS } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

interface VideoVariationOption {
  variationSlug: string;
  title: string;
  shortBadge: string;
  description: string;
  posterUrl: string;
  demoVideoUrl: string;
  isDefault: boolean;
  priceOverrideUah: number | null;
  template?: PublicVideoTemplateConfig | null;
}

function buildFallbackVideoTemplate(lang: Lang): PublicVideoTemplateConfig {
  const isUk = lang === "uk";
  return {
    id: 0,
    slug: "st-nicholas-room",
    title: isUk ? "Святий Миколай" : "Святой Николай",
    cardBadge: "",
    cardTitle: "",
    cardDescription: "",
    cardPreviewUrl: "/samples/nicholas_preview.jpg",
    parentAdviceTitle: "",
    parentAdviceText: "",
    formFields: [
      {
        blockType: "genderField",
        fieldKey: "gender",
        label: isUk ? "Стать дитини" : "Пол ребёнка",
        required: true,
        boyLabel: isUk ? "Хлопчик" : "Мальчик",
        boyHint: isUk ? "він • молодчина" : "он • молодец",
        girlLabel: isUk ? "Дівчинка" : "Девочка",
        girlHint: isUk ? "вона • розумниця" : "она • умница",
      },
      {
        blockType: "textField",
        fieldKey: "childName",
        label: isUk ? "Ім'я дитини" : "Имя ребёнка",
        placeholder: isUk ? "Андрійко" : "Михаил",
        required: true,
        minLength: 2,
        maxLength: 15,
        width: "half",
        enableVocative: true,
        vocativeFieldKey: "childNameVocative",
        vocativeLabel: isUk ? "Кличний відмінок" : "Обращение в речи (опц.)",
        vocativePlaceholder: isUk ? "Андрійку" : "Миша",
        vocativeMaxLength: 17,
      },
      {
        blockType: "ageStepperField",
        fieldKey: "age",
        label: isUk ? "Вік дитини" : "Возраст ребёнка",
        minAge: 1,
        maxAge: 14,
        defaultAge: 6,
        allowOmit: true,
        omitLabel: isUk ? "Не озвучувати вік" : "Не озвучивать возраст",
      },
      {
        blockType: "praisePresetsField",
        fieldKey: "achievement",
        label: isUk ? "За що похвалити у ролику" : "За что похвалить в ролике",
        required: true,
        minLength: 10,
        maxLength: 90,
        optimalMin: 25,
        optimalMax: 75,
        allowCustom: true,
        showSpokenPreview: true,
        spokenPreviewTemplate: "{agePrefix} {achievement}…",
        presets: VIDEO_PRAISE_OPTIONS.map((opt) => ({
          presetId: opt.id,
          icon: opt.icon,
          title: opt.title[lang],
          desc: opt.desc[lang],
          phraseBoy: opt.phrase[lang].boy,
          phraseGirl: opt.phrase[lang].girl,
        })),
      },
      {
        blockType: "photoUploadField",
        fieldKey: "photo",
        label: isUk
          ? "Фото у «Книзі добрих справ»"
          : "Фото в «Книге добрых дел»",
        required: true,
        requireConsent: true,
        autoDeleteAfterRender: true,
        showOverlayMockup: true,
        consentText: isUk
          ? "Я — батько/мати або законний опікун та даю згоду на тимчасову обробку фото для створення відео. Метадані EXIF видаляються, фото стирається одразу після рендеру."
          : "Я — родитель или законный опекун и даю согласие на временную обработку фото для создания видео. Метаданные EXIF удаляются, фото стирается сразу после рендера.",
        privacyNote: isUk
          ? "EXIF-метадані очищаються автоматично; фото видаляється одразу після збірки."
          : "EXIF-метаданные очищаются автоматически; фото удаляется сразу после сборки.",
      },
    ],
    overlayMockups: {
      photo: {
        photoFieldKey: "photo",
        frameUrl: "/samples/book_04b_bg.jpg",
        cx: 822,
        cy: 286,
        width: 244,
        height: 244,
        borderRadius: 12,
        rotation: 0,
        framePreset: "antique_book",
        captionFieldKey: "childName",
        captionColor: "#442610",
        captionOffsetY: 18,
      },
    },
  };
}

export default function CreateVideoPage() {
  const router = useRouter();
  const { lang, setLang, l, setAssistantContext } = useLanguage();
  const { pricing, getVideoPrice } = usePricing();
  const isUk = lang === "uk";
  const baseVideoPrice = getVideoPrice();
  const videoEnabled = pricing.services.video?.enabled ?? true;

  const [variations, setVariations] = useState<VideoVariationOption[]>([]);
  const [selectedVariationSlug, setSelectedVariationSlug] = useState<string>("");
  const [serviceSlug, setServiceSlug] = useState<string>("svyatyj-mykolaj");
  const [serviceBasePriceUah, setServiceBasePriceUah] = useState<number | null>(null);
  const [videoLang, setVideoLang] = useState<Lang>(lang);

  useEffect(() => {
    setVideoLang(lang);
  }, [lang]);

  useEffect(() => {
    const rawService = new URLSearchParams(window.location.search).get("service") ?? "";
    const service = /^[\w-]{1,80}$/.test(rawService) ? rawService : undefined;
    if (service) setServiceSlug(service);
    setAssistantContext({
      path: "/create/video",
      variation: selectedVariationSlug || undefined,
      service,
    });
    return () => setAssistantContext(null);
  }, [selectedVariationSlug, setAssistantContext]);

  useEffect(() => {
    let active = true;
    const urlVariation =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("variation") || ""
        : "";
    const urlService =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("service") || ""
        : "";
    const qs = new URLSearchParams({ lang: videoLang });
    if (urlService) qs.set("service", urlService);
    fetch(`/api/config/video-variations?${qs.toString()}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { variations: [] }))
      .then(
        (data: {
          serviceBasePriceUah?: number | null;
          variations?: VideoVariationOption[];
        }) => {
          if (!active) return;
          setServiceBasePriceUah(
            typeof data.serviceBasePriceUah === "number" &&
              data.serviceBasePriceUah > 0
              ? data.serviceBasePriceUah
              : null
          );
          const list = Array.isArray(data.variations) ? data.variations : [];
          setVariations(list);
          if (list.length > 0) {
            const matched =
              (urlVariation &&
                list.find((v) => v.variationSlug === urlVariation)) ||
              list.find((v) => v.isDefault) ||
              list[0];
            setSelectedVariationSlug((prev) =>
              prev && list.some((v) => v.variationSlug === prev)
                ? prev
                : matched.variationSlug
            );
          }
        }
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [videoLang]);

  const selectedVariation = variations.find(
    (v) => v.variationSlug === selectedVariationSlug
  );
  const effectiveBasePrice = serviceBasePriceUah ?? baseVideoPrice;
  const videoPrice =
    selectedVariation?.priceOverrideUah && selectedVariation.priceOverrideUah > 0
      ? selectedVariation.priceOverrideUah
      : effectiveBasePrice;

  const fallbackTemplate = useMemo(
    () => buildFallbackVideoTemplate(videoLang),
    [videoLang]
  );

  const activeTemplate =
    selectedVariation?.template && selectedVariation.template.formFields.length > 0
      ? selectedVariation.template
      : fallbackTemplate;

  if (!videoEnabled) {
    return (
      <div className="mx-auto max-w-xl py-16">
        <div className="space-y-4 rounded-[28px] border border-[var(--color-rule)] bg-[var(--color-surface)] p-8 text-center shadow-[var(--shadow-card)]">
          <div className="mx-auto flex justify-center">
            <IconVideoGift className="h-14 w-14" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-[var(--color-ink)]">
            {isUk ? "Послуга тимчасово вимкнена" : "Услуга временно отключена"}
          </h1>
          <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
            {isUk
              ? "Замовлення нових відеопривітань зараз призупинено адміністратором. Завітайте трохи згодом."
              : "Заказ новых видеопоздравлений сейчас приостановлен администратором. Загляните чуть позже."}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => router.push(l("/"))}
              className="btn-primary px-6 py-3 text-sm"
            >
              {isUk ? "На головну" : "На главную"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[680px] space-y-6 pb-12 pt-4 sm:pt-8">
      {/* Compact Variation Picker (only when >1 enabled variations exist in CMS) */}
      {variations.length > 1 && (
        <div className="mx-auto max-w-[560px] space-y-2.5">
          <div className="text-center text-xs font-bold uppercase tracking-[0.07em] text-[var(--color-muted)]">
            {isUk ? "Сюжет відео" : "Сюжет видео"}
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {variations.map((v) => {
              const active = v.variationSlug === selectedVariationSlug;
              const vPrice = v.priceOverrideUah ?? effectiveBasePrice;
              return (
                <button
                  key={v.variationSlug}
                  type="button"
                  onClick={() => setSelectedVariationSlug(v.variationSlug)}
                  className={`relative flex items-center gap-3 rounded-[16px] border p-2.5 text-left transition ${
                    active
                      ? "border-[var(--color-sky-ink)] bg-[var(--color-sky-bg)] ring-1 ring-[var(--color-sky-ink)]/15"
                      : "border-[var(--color-rule)] bg-[var(--color-surface)] hover:border-[var(--color-sky-border)]"
                  }`}
                >
                  <img
                    src={v.posterUrl}
                    alt={v.title}
                    className="h-12 w-18 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 pr-5">
                    <div className="truncate text-xs font-bold text-[var(--color-ink)]">
                      {v.title}
                    </div>
                    <div className="text-xs font-extrabold text-[var(--color-sky-ink)]">
                      {vPrice} ₴
                    </div>
                  </div>
                  {active && (
                    <span className="absolute right-2.5 top-2.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[var(--color-sky-ink)] text-[var(--color-surface)]">
                      <Check className="h-3 w-3 stroke-[2.8]" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {selectedVariation?.demoVideoUrl && variations.length > 1 && (
        <details className="mx-auto max-w-[560px]">
          <summary className="cursor-pointer text-sm font-semibold text-[var(--color-sky-ink)]">
            {selectedVariation.title} ? ? {selectedVariation.shortBadge}
          </summary>
          <video className="mt-3 aspect-video w-full rounded-2xl" key={selectedVariation.demoVideoUrl}
            controls playsInline preload="none" poster={selectedVariation.posterUrl}
            src={selectedVariation.demoVideoUrl} />
        </details>
      )}
      <DynamicVideoForm
        key={activeTemplate.slug}
        template={activeTemplate}
        variationSlug={selectedVariation?.variationSlug || undefined}
        videoPrice={videoPrice}
        videoLang={videoLang}
        backHref={l(`/${serviceSlug}`)}
        onLangSwitch={(next) => {
          setVideoLang(next);
          setLang(next, { replaceUrlOnly: true });
        }}
      />
    </div>
  );
}

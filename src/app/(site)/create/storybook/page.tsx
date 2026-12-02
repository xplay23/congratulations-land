"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as LucideIcons from "lucide-react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Ban,
  Camera,
  Check,
  ChevronDown,
  Glasses,
  Loader2,
  Palette,
  PawPrint,
  Pencil,
  ShieldAlert,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Upload,
  UserCheck,
  Users,
  X,
  ZoomIn,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { usePricing } from "@/components/PricingContext";
import { IconPrivacyShield, IconStorybook } from "@/components/TactileIcons";
import {
  GenderIconBadge,
  StorybookHeroPreview,
  TactileAgeVisual,
  TactileCompanionTypeVisual,
  TactileFamilyRelationVisual,
  TactileLightbox,
  TactilePetSpeciesVisual,
  TactilePhotoUploadVisual,
  TactileStorybookVisual,
  TactileToyPresetVisual,
  WizardProgress,
  type TactileLightboxItem,
} from "@/components/FormTactileVisuals";
import {
  buildStaticStorybookPublicConfig,
  normalizeStorybookIconName,
  type StorybookPublicConfig,
} from "@/lib/storybook/config-shared";
import type {
  AgeGroup,
  ArtStyle,
  ChildGender,
  CompanionGender,
  CompanionType,
  Lang,
  LayoutMode,
  StoryTone,
} from "@/lib/types";

function renderDynamicIcon(
  iconName: string | undefined,
  fallback = "Sparkles",
  active = false,
  slug?: string,
  sizeClass = "h-11 w-11"
) {
  const normalized = normalizeStorybookIconName(iconName, fallback);
  const tactile = TactileStorybookVisual({
    icon: normalized,
    slug,
    className: sizeClass,
  });
  if (tactile) return tactile;

  const IconComp = (
    LucideIcons as unknown as Record<string, React.ComponentType<{ className?: string }>>
  )[normalized];
  const Comp = IconComp || Sparkles;
  return (
    <span
      className={`inline-flex ${sizeClass} shrink-0 items-center justify-center rounded-[14px] transition ${
        active
          ? "bg-[var(--color-butter-ink)] text-[var(--color-surface)]"
          : "bg-[var(--color-butter-bg)] text-[var(--color-butter-ink)]"
      }`}
    >
      <Comp className="h-5 w-5" />
    </span>
  );
}

export default function CreateStorybookPage() {
  const router = useRouter();
  const { lang, setLang, l, setAssistantContext } = useLanguage();
  const { pricing, getStorybookPrice } = usePricing();
  const isUk = lang === "uk";
  const sbEnabled = pricing.services.storybook?.enabled ?? true;

  const initialConfig = useMemo(() => buildStaticStorybookPublicConfig(), []);
  const [sbConfig, setSbConfig] = useState<StorybookPublicConfig>(initialConfig);

  // 4 core steps + 2 optional enrichment steps (5: companion, 6: toy & dedication)
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingChild, setUploadingChild] = useState(false);
  const [uploadingCompanion, setUploadingCompanion] = useState(false);
  const [dragChild, setDragChild] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<
    | "gender"
    | "childName"
    | "consent"
    | "companionSpecies"
    | "companionRelation"
    | "companionGender"
    | "companionConsent"
    | "customSetting"
    | "customPlot"
    | null
  >(null);
  const [lightbox, setLightbox] = useState<TactileLightboxItem | null>(null);
  const childFileRef = useRef<HTMLInputElement | null>(null);
  const companionFileRef = useRef<HTMLInputElement | null>(null);

  // Step 1: Recipient
  const [bookLang, setBookLang] = useState<Lang>(lang);
  const [childName, setChildName] = useState("");
  const [childNameVocative, setChildNameVocative] = useState("");
  const [showVocative, setShowVocative] = useState(false);
  const [gender, setGender] = useState<ChildGender | null>(null);
  const [ageGroup, setAgeGroup] = useState<AgeGroup>(
    initialConfig.ageGroups.find((a) => a.isDefault)?.code ||
      initialConfig.ageGroups[0]?.code ||
      "6-8"
  );

  // Step 2: Hero Appearance (either Photo OR Interactive Manual Builder)
  const [appearanceMode, setAppearanceMode] = useState<"photo" | "manual">("photo");
  const [photoUploadId, setPhotoUploadId] = useState<string | undefined>();
  const [photoName, setPhotoName] = useState<string>("");
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [parentalConsent, setParentalConsent] = useState(false);
  const [hairColor, setHairColor] = useState("");
  const [eyeColor, setEyeColor] = useState("");
  const [hasGlasses, setHasGlasses] = useState(false);

  // Step 3: Layout & Art Style
  const [layoutMode, setLayoutMode] = useState<LayoutMode>(
    initialConfig.layouts.find((lm) => lm.isDefault)?.code || "classic"
  );
  const [artStyle, setArtStyle] = useState<ArtStyle>(
    initialConfig.styles.find((s) => s.isDefault)?.slug ||
      initialConfig.styles[0]?.slug ||
      "watercolor"
  );

  // Step 4: Story & Volume
  const [presetIdx, setPresetIdx] = useState(0);
  const [tone, setTone] = useState<StoryTone>(
    initialConfig.presets[0]?.toneSlug || initialConfig.tones[0]?.slug || "magical"
  );
  const [settingChoice, setSettingChoice] = useState<string>(
    initialConfig.presets[0]?.settingSlug || initialConfig.settings[0]?.slug || "fantasy"
  );
  const [customSetting, setCustomSetting] = useState<string>("");
  const [plotChoice, setPlotChoice] = useState<string>(
    initialConfig.presets[0]?.plotSlug || initialConfig.plots[0]?.slug || "mystery_treasure"
  );
  const [customPlot, setCustomPlot] = useState<string>("");
  const [pageCount, setPageCount] = useState<number>(initialConfig.defaultPageCount || 6);

  // Step 5 (optional): Companion
  const [companionType, setCompanionType] = useState<CompanionType>("none");
  const [petSpeciesChoice, setPetSpeciesChoice] = useState<string>("");
  const [customPetSpecies, setCustomPetSpecies] = useState<string>("");
  const [familyRelationChoice, setFamilyRelationChoice] = useState<string>("");
  const [customFamilyRelation, setCustomFamilyRelation] = useState<string>("");
  const [companionGender, setCompanionGender] = useState<CompanionGender | null>(null);
  const [companionName, setCompanionName] = useState("");
  const [companionDescription, setCompanionDescription] = useState("");
  const [companionPhotoUploadId, setCompanionPhotoUploadId] = useState<string | undefined>();
  const [companionPhotoName, setCompanionPhotoName] = useState("");
  const [companionPreviewUrl, setCompanionPreviewUrl] = useState<string | null>(null);
  const [companionConsent, setCompanionConsent] = useState(false);

  // Step 6 (optional): Toy & Dedication
  const [toyChoice, setToyChoice] = useState<"none" | "preset" | "custom">("none");
  const [favoriteToy, setFavoriteToy] = useState("");
  const [dedication, setDedication] = useState("");

  useEffect(() => {
    setAssistantContext({ path: "/create/storybook", step, pages: pageCount });
    return () => setAssistantContext(null);
  }, [step, pageCount, setAssistantContext]);

  useEffect(() => {
    let active = true;
    fetch("/api/config/storybook", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: StorybookPublicConfig | null) => {
        if (!active || !data || !Array.isArray(data.styles) || data.styles.length === 0) {
          return;
        }
        setSbConfig(data);

        const params =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search)
            : null;
        const presetParam = params?.get("preset")?.trim();
        const styleParam = params?.get("style")?.trim();
        const settingParam = params?.get("setting")?.trim();
        const plotParam = params?.get("plot")?.trim();
        const toneParam = params?.get("tone")?.trim();

        const matchedPreset = presetParam
          ? data.presets.find((p) => p.slug === presetParam)
          : undefined;

        const defaultStyle =
          data.styles.find((s) => s.slug === (styleParam || matchedPreset?.styleSlug)) ||
          data.styles.find((s) => s.isDefault) ||
          data.styles[0];
        if (defaultStyle) setArtStyle(defaultStyle.slug);

        const defaultLayout =
          data.layouts.find((lm) => lm.isDefault) || data.layouts[0];
        if (defaultLayout) setLayoutMode(defaultLayout.code);

        const defaultAge =
          data.ageGroups.find((a) => a.isDefault) || data.ageGroups[0];
        if (defaultAge) setAgeGroup(defaultAge.code);

        const defaultVol =
          data.pageVolumes.find((v) => v.isDefault)?.pages || data.defaultPageCount;
        if (defaultVol) setPageCount(defaultVol);

        const nextTone =
          toneParam ||
          matchedPreset?.toneSlug ||
          data.presets[0]?.toneSlug ||
          data.tones[0]?.slug;
        if (nextTone && data.tones.some((t) => t.slug === nextTone)) {
          setTone(nextTone);
        }

        const nextSetting =
          settingParam ||
          matchedPreset?.settingSlug ||
          data.presets[0]?.settingSlug ||
          data.settings[0]?.slug;
        if (nextSetting && data.settings.some((s) => s.slug === nextSetting)) {
          setSettingChoice(nextSetting);
        }

        const nextPlot =
          plotParam ||
          matchedPreset?.plotSlug ||
          data.presets[0]?.plotSlug ||
          data.plots[0]?.slug;
        if (nextPlot && data.plots.some((p) => p.slug === nextPlot)) {
          setPlotChoice(nextPlot);
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  const selectedHairSwatch = sbConfig.hairSwatches.find(
    (s) => (s.promptEn && s.promptEn === hairColor) || s.label[lang] === hairColor
  );
  const selectedEyeSwatch = sbConfig.eyeSwatches.find(
    (s) => (s.promptEn && s.promptEn === eyeColor) || s.label[lang] === eyeColor
  );

  const resolvedSetting =
    settingChoice === "custom"
      ? customSetting.trim()
      : sbConfig.settings.find((s) => s.slug === settingChoice)?.promptValue[bookLang] ||
        sbConfig.settings[0]?.promptValue[bookLang] ||
        "";

  const resolvedPlot =
    plotChoice === "custom"
      ? customPlot.trim()
      : sbConfig.plots.find((p) => p.slug === plotChoice)?.promptValue[bookLang] ||
        sbConfig.plots[0]?.promptValue[bookLang] ||
        "";

  const applyPreset = (idx: number) => {
    if (sbConfig.presets.length === 0) return;
    const p = sbConfig.presets[idx % sbConfig.presets.length];
    setPresetIdx(idx % sbConfig.presets.length);
    if (sbConfig.tones.some((t) => t.slug === p.toneSlug)) setTone(p.toneSlug);
    if (sbConfig.settings.some((s) => s.slug === p.settingSlug)) setSettingChoice(p.settingSlug);
    if (sbConfig.plots.some((pl) => pl.slug === p.plotSlug)) setPlotChoice(p.plotSlug);
    if (p.styleSlug && sbConfig.styles.some((st) => st.slug === p.styleSlug)) {
      setArtStyle(p.styleSlug);
    }
  };

  const handleBookLangChange = (next: Lang) => {
    setBookLang(next);
    setLang(next, { replaceUrlOnly: true });
  };

  const goStep = (next: 1 | 2 | 3 | 4 | 5 | 6) => {
    setError(null);
    setErrorField(null);
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePhotoUpload = async (
    file: File | undefined,
    purpose: "child" | "companion"
  ) => {
    if (!file) return;
    setError(null);
    const localUrl = URL.createObjectURL(file);
    if (purpose === "child") setUploadingChild(true);
    else setUploadingCompanion(true);

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("purpose", purpose);
      fd.append("companionType", companionType);
      const prevId = purpose === "child" ? photoUploadId : companionPhotoUploadId;
      if (prevId) fd.append("replaceUploadId", prevId);

      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");

      if (purpose === "child") {
        setPhotoUploadId(data.uploadId);
        setPhotoName(file.name);
        setPhotoPreviewUrl(localUrl);
        setAppearanceMode("photo");
      } else {
        setCompanionPhotoUploadId(data.uploadId);
        setCompanionPhotoName(file.name);
        setCompanionPreviewUrl(localUrl);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploadingChild(false);
      setUploadingCompanion(false);
    }
  };

  const clearChildPhoto = () => {
    if (photoUploadId) {
      void fetch(`/api/uploads?uploadId=${encodeURIComponent(photoUploadId)}`, {
        method: "DELETE",
      });
    }
    setPhotoUploadId(undefined);
    setPhotoName("");
    setPhotoPreviewUrl(null);
    setParentalConsent(false);
    if (childFileRef.current) childFileRef.current.value = "";
  };

  const clearCompanionPhoto = () => {
    if (companionPhotoUploadId) {
      void fetch(`/api/uploads?uploadId=${encodeURIComponent(companionPhotoUploadId)}`, {
        method: "DELETE",
      });
    }
    setCompanionPhotoUploadId(undefined);
    setCompanionPhotoName("");
    setCompanionPreviewUrl(null);
    setCompanionConsent(false);
    if (companionFileRef.current) companionFileRef.current.value = "";
    if (errorField === "companionConsent") {
      setErrorField(null);
      setError(null);
    }
  };

  const validateStep1 = (): boolean => {
    setError(null);
    setErrorField(null);
    if (!gender) {
      setErrorField("gender");
      setError(
        isUk
          ? "Оберіть стать дитини (хлопчик або дівчинка)."
          : "Выберите пол ребёнка (мальчик или девочка)."
      );
      return false;
    }
    if (childName.trim().length < 2) {
      setErrorField("childName");
      setError(
        isUk ? "Введіть ім'я дитини (від 2 літер)." : "Введите имя ребёнка (от 2 букв)."
      );
      return false;
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    setError(null);
    setErrorField(null);
    if (appearanceMode === "photo" && photoUploadId && !parentalConsent) {
      setErrorField("consent");
      setError(
        isUk
          ? "Підтвердіть згоду батьків на тимчасову обробку фото."
          : "Подтвердите согласие родителей на временную обработку фото."
      );
      return false;
    }
    return true;
  };

  const resolvedPetSpecies =
    companionType === "pet"
      ? petSpeciesChoice === "custom"
        ? customPetSpecies.trim()
        : sbConfig.petSpecies.find((p) => p.slug === petSpeciesChoice)?.promptEn || ""
      : "";

  const selectedFamilyOption =
    companionType === "family" && familyRelationChoice !== "custom"
      ? sbConfig.familyRelations.find((f) => f.slug === familyRelationChoice)
      : undefined;

  const familyNeedsGenderChoice =
    companionType === "family" &&
    (familyRelationChoice === "custom" || selectedFamilyOption?.impliedGender === "ask");

  const resolvedFamilyRelation =
    companionType === "family"
      ? familyRelationChoice === "custom"
        ? customFamilyRelation.trim()
        : selectedFamilyOption?.promptEn || ""
      : "";

  const resolvedCompanionGender: CompanionGender | undefined =
    companionType === "none"
      ? undefined
      : companionType === "family" &&
        selectedFamilyOption &&
        (selectedFamilyOption.impliedGender === "male" ||
          selectedFamilyOption.impliedGender === "female")
      ? selectedFamilyOption.impliedGender
      : companionGender || undefined;

  const validateStep5 = (): boolean => {
    setError(null);
    setErrorField(null);

    if (companionType === "pet") {
      if (!petSpeciesChoice || (petSpeciesChoice === "custom" && !customPetSpecies.trim())) {
        setErrorField("companionSpecies");
        setError(
          isUk
            ? "Оберіть або впишіть вид домашнього улюбленця."
            : "Выберите или впишите вид домашнего питомца."
        );
        return false;
      }
      if (!companionGender) {
        setErrorField("companionGender");
        setError(
          isUk
            ? "Оберіть стать улюбленця (хлопчик або дівчинка)."
            : "Выберите пол питомца (мальчик или девочка)."
        );
        return false;
      }
    }

    if (companionType === "family") {
      if (
        !familyRelationChoice ||
        (familyRelationChoice === "custom" && !customFamilyRelation.trim())
      ) {
        setErrorField("companionRelation");
        setError(
          isUk
            ? "Оберіть або впишіть, хто саме з рідних буде в казці."
            : "Выберите или впишите, кто именно из родных будет в сказке."
        );
        return false;
      }
      if (familyNeedsGenderChoice && !companionGender) {
        setErrorField("companionGender");
        setError(
          isUk ? "Оберіть стать члена сім'ї." : "Выберите пол члена семьи."
        );
        return false;
      }
      if (companionPhotoUploadId && !companionConsent) {
        setErrorField("companionConsent");
        setError(
          isUk
            ? "Підтвердіть згоду члена сім'ї на обробку його фото."
            : "Подтвердите согласие члена семьи на обработку его фото."
        );
        return false;
      }
    }

    if (companionType === "friend" && !companionGender) {
      setErrorField("companionGender");
      setError(
        isUk
          ? "Оберіть стать друга або подруги."
          : "Выберите пол друга или подруги."
      );
      return false;
    }

    return true;
  };

  const skipStep5 = () => {
    setCompanionType("none");
    setPetSpeciesChoice("");
    setCustomPetSpecies("");
    setFamilyRelationChoice("");
    setCustomFamilyRelation("");
    setCompanionGender(null);
    setCompanionName("");
    setCompanionDescription("");
    clearCompanionPhoto();
    goStep(6);
  };

  const handleCreateStorybook = async (skipStep6 = false) => {
    if (!validateStep1()) {
      setStep(1);
      return;
    }
    if (!validateStep2()) {
      setStep(2);
      return;
    }
    if (settingChoice === "custom" && !customSetting.trim()) {
      setErrorField("customSetting");
      setError(
        isUk
          ? "Опишіть місце дії або оберіть готовий варіант."
          : "Опишите место действия или выберите готовый вариант."
      );
      setStep(4);
      return;
    }
    if (plotChoice === "custom" && !customPlot.trim()) {
      setErrorField("customPlot");
      setError(
        isUk
          ? "Опишіть свій сюжет або оберіть готовий варіант."
          : "Опишите свой сюжет или выберите готовый вариант."
      );
      setStep(4);
      return;
    }
    if (!validateStep5()) {
      setStep(5);
      return;
    }
    if (
      !skipStep6 &&
      step === 6 &&
      toyChoice === "none" &&
      !favoriteToy.trim() &&
      !dedication.trim()
    ) {
      setError(
        isUk
          ? "Оберіть предмет чи додайте присвяту, або натисніть «Пропустити крок»."
          : "Выберите предмет или добавьте посвящение, либо нажмите «Пропустить шаг»."
      );
      return;
    }

    const usePhoto = appearanceMode === "photo" && Boolean(photoUploadId);
    const effectiveToy =
      skipStep6 || toyChoice === "none" ? undefined : favoriteToy.trim() || undefined;
    const effectiveDedication = skipStep6 ? undefined : dedication.trim() || undefined;

    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders/storybook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lang: bookLang,
          childName: childName.trim(),
          childNameVocative: childNameVocative.trim() || undefined,
          gender,
          ageGroup,
          photoUploadId: usePhoto ? photoUploadId : undefined,
          parentalConsent: usePhoto ? parentalConsent : false,
          hairColor: !usePhoto && hairColor.trim() ? hairColor.trim() : undefined,
          eyeColor: !usePhoto && eyeColor.trim() ? eyeColor.trim() : undefined,
          hasGlasses: !usePhoto ? hasGlasses : false,
          layoutMode,
          artStyle,
          tone,
          setting: resolvedSetting,
          plotIdea: resolvedPlot,
          pageCount,
          companionType,
          companionSpecies: companionType === "pet" ? resolvedPetSpecies : undefined,
          companionRelation: companionType === "family" ? resolvedFamilyRelation : undefined,
          companionGender: resolvedCompanionGender,
          companionName:
            companionType === "none" ? undefined : companionName.trim() || undefined,
          companionDescription:
            companionType === "none" ? undefined : companionDescription.trim() || undefined,
          companionPhotoUploadId:
            companionType === "family" || companionType === "pet"
              ? companionPhotoUploadId
              : undefined,
          companionConsent:
            companionType === "family" && companionPhotoUploadId ? companionConsent : false,
          favoriteToy: effectiveToy,
          dedication: effectiveDedication,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed creating order");
      router.push(l(`/orders/${data.orderId}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed");
      setSubmitting(false);
    }
  };

  if (!sbEnabled) {
    return (
      <div className="mx-auto max-w-xl py-16">
        <div className="space-y-4 rounded-[28px] border border-[var(--color-rule)] bg-[var(--color-surface)] p-8 text-center shadow-[var(--shadow-card)]">
          <div className="mx-auto flex justify-center">
            <IconStorybook className="h-14 w-14" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-[var(--color-ink)]">
            {isUk ? "Послуга тимчасово вимкнена" : "Услуга временно отключена"}
          </h1>
          <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
            {isUk
              ? "Створення нових казок зараз призупинено адміністратором. Завітайте трохи згодом."
              : "Создание новых сказок сейчас приостановлено администратором. Загляните чуть позже."}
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

  const trimmedName = childName.trim();
  const currentPrice = getStorybookPrice(pageCount);

  const containerWidth =
    step === 3 || step === 4 ? "max-w-[820px]" : step === 2 || step >= 5 ? "max-w-[600px]" : "max-w-[560px]";

  const progressLabel = (() => {
    const suffix = step > 1 && trimmedName ? ` · ${trimmedName}` : "";
    if (step <= 4) {
      return `${isUk ? `Крок ${step} з 4` : `Шаг ${step} из 4`}${suffix}`;
    }
    return `${
      step === 5
        ? isUk
          ? "Додатково · Спутник (1 з 2)"
          : "Дополнительно · Спутник (1 из 2)"
        : isUk
        ? "Додатково · Деталі (2 з 2)"
        : "Дополнительно · Детали (2 из 2)"
    }${suffix}`;
  })();

  const stepTitle = (() => {
    switch (step) {
      case 1:
        return isUk ? "Для кого створюємо казку?" : "Для кого создаём сказку?";
      case 2:
        return isUk ? "Як виглядатиме герой?" : "Как будет выглядеть герой?";
      case 3:
        return isUk ? "Формат книги та стиль малюнків" : "Формат книги и стиль рисунков";
      case 4:
        return isUk ? "Сюжет та обсяг книги" : "Сюжет и объём книги";
      case 5:
        return isUk ? "Додати другого персонажа?" : "Добавить второго персонажа?";
      case 6:
        return isUk ? "Улюблена іграшка та присвята" : "Любимая игрушка и посвящение";
    }
  })();

  const inputClass =
    "h-12 w-full rounded-[14px] border bg-[var(--color-surface)] px-4 text-[15px] text-[var(--color-ink)] placeholder:text-[var(--color-muted)]/70 shadow-[0_2px_8px_-6px_rgba(36,29,24,0.16)] transition focus:outline-none";

  return (
    <div className="mx-auto w-full pb-14 pt-4 sm:pt-8">
      <TactileLightbox item={lightbox} onClose={() => setLightbox(null)} />

      <div className={`mx-auto w-full space-y-6 transition-all ${containerWidth}`}>
        {/* Clean Centered Step Progress + Heading directly on warm cream canvas */}
        <header className="space-y-2.5 text-center">
          <WizardProgress
            currentIndex={step <= 4 ? step - 1 : 3}
            total={4}
            label={progressLabel}
            accentClass="bg-[var(--color-butter-ink)]"
            onSelectStep={(idx) => {
              const target = (idx + 1) as 1 | 2 | 3 | 4;
              if (target < step) goStep(target);
            }}
          />
          <h1 className="font-display text-[1.75rem] font-extrabold leading-[1.15] tracking-[-0.02em] text-[var(--color-ink)] sm:text-[2.05rem]">
            {stepTitle}
          </h1>
        </header>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* ================================================================ */}
        {/* STEP 1: LANGUAGE (TEXT ONLY) + GENDER + NAME + AGE GROUP         */}
        {/* ================================================================ */}
        {step === 1 && (
          <div className="space-y-5">
            {/* Book language — pure clean text switcher, zero visuals */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-[var(--color-ink)]">
                {isUk ? "Мова книги" : "Язык книги"}
              </label>
              <div className="grid grid-cols-2 gap-1.5 rounded-[14px] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/75 p-1">
                {(["uk", "ru"] as const).map((code) => {
                  const active = bookLang === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => handleBookLangChange(code)}
                      aria-pressed={active}
                      className={`flex h-10 items-center justify-center rounded-[10px] text-sm transition ${
                        active
                          ? "bg-[var(--color-surface)] font-bold text-[var(--color-ink)] shadow-xs"
                          : "font-medium text-[var(--color-ink-2)] hover:text-[var(--color-ink)]"
                      }`}
                    >
                      {code === "uk" ? "Українська" : "Русский"}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Gender — clean buttons with crisp gender symbol icons only */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-[var(--color-ink)]">
                {isUk ? "Стать дитини" : "Пол ребёнка"}
                <span className="ml-0.5 text-[var(--color-accent)]">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                {(["boy", "girl"] as const).map((g) => {
                  const active = gender === g;
                  const isGirl = g === "girl";
                  const hasErr = errorField === "gender";
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        setGender(g);
                        if (errorField === "gender") {
                          setErrorField(null);
                          setError(null);
                        }
                      }}
                      aria-pressed={active}
                      className={`relative flex h-15 items-center justify-center gap-3 rounded-[16px] border px-4 transition duration-200 ${
                        active
                          ? isGirl
                            ? "border-[var(--color-accent)] bg-[var(--color-accent-soft)]/85 ring-1 ring-[var(--color-accent)]/20 shadow-xs"
                            : "border-[var(--color-sky-ink)] bg-[var(--color-sky-bg)] ring-1 ring-[var(--color-sky-ink)]/20 shadow-xs"
                          : hasErr
                          ? "border-rose-400 bg-rose-50/75"
                          : "border-[var(--color-rule)] bg-[var(--color-surface)] shadow-[0_2px_8px_-6px_rgba(36,29,24,0.16)] hover:-translate-y-0.5 hover:border-[var(--color-butter-border)]"
                      }`}
                    >
                      <GenderIconBadge gender={g} active={active} />
                      <span className="font-display text-base font-extrabold text-[var(--color-ink)]">
                        {g === "boy"
                          ? isUk
                            ? "Хлопчик"
                            : "Мальчик"
                          : isUk
                          ? "Дівчинка"
                          : "Девочка"}
                      </span>
                      {active && (
                        <span
                          className={`absolute right-2.5 top-2.5 flex h-4.5 w-4.5 items-center justify-center rounded-full text-[var(--color-surface)] ${
                            isGirl
                              ? "bg-[var(--color-accent)]"
                              : "bg-[var(--color-sky-ink)]"
                          }`}
                        >
                          <Check className="h-3 w-3 stroke-[2.8]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Child Name + collapsible Vocative */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-[var(--color-ink)]">
                {isUk ? "Ім'я дитини" : "Имя ребёнка"}
                <span className="ml-0.5 text-[var(--color-accent)]">*</span>
              </label>
              <input
                value={childName}
                onChange={(e) => {
                  setChildName(e.target.value);
                  if (errorField === "childName") {
                    setErrorField(null);
                    setError(null);
                  }
                }}
                placeholder={isUk ? "Михайлик або Міла" : "Артём или Мила"}
                className={`${inputClass} ${
                  errorField === "childName"
                    ? "border-rose-400 bg-rose-50/70 ring-2 ring-rose-200"
                    : "border-[var(--color-rule)] focus:border-[var(--color-butter-ink)] focus:ring-2 focus:ring-[var(--color-butter-ink)]/15"
                }`}
              />

              {!showVocative && !childNameVocative ? (
                <button
                  type="button"
                  onClick={() => setShowVocative(true)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-butter-ink)] transition hover:underline"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                  {bookLang === "uk"
                    ? "Уточнити кличний відмінок"
                    : "Уточнить ласковую форму имени"}
                </button>
              ) : (
                <div className="space-y-1.5 pt-1">
                  <label className="block text-xs font-semibold text-[var(--color-ink-2)]">
                    {bookLang === "uk"
                      ? "Кличний відмінок (опціонально)"
                      : "Ласковая / звательная форма (опц.)"}
                  </label>
                  <input
                    value={childNameVocative}
                    onChange={(e) => setChildNameVocative(e.target.value)}
                    placeholder={
                      bookLang === "uk" ? "Напр.: Михайлику, Міло" : "Напр.: Тёма, Милуша"
                    }
                    className={`${inputClass} h-11 border-[var(--color-rule)] text-sm focus:border-[var(--color-butter-ink)] focus:ring-2 focus:ring-[var(--color-butter-ink)]/15`}
                  />
                </div>
              )}
            </div>

            {/* Age Group */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-[var(--color-ink)]">
                {isUk ? "Вікова група" : "Возрастная группа"}
              </label>
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                {sbConfig.ageGroups.map((item) => {
                  const active = ageGroup === item.code;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => setAgeGroup(item.code)}
                      aria-pressed={active}
                      className={`relative flex flex-col items-center gap-1.5 rounded-[16px] border px-3 py-3.5 text-center transition duration-200 ${
                        active
                          ? "border-[var(--color-butter-ink)] bg-[var(--color-butter-bg)] ring-1 ring-[var(--color-butter-ink)]/20 shadow-xs"
                          : "border-[var(--color-rule)] bg-[var(--color-surface)] shadow-[0_2px_8px_-6px_rgba(36,29,24,0.14)] hover:-translate-y-0.5 hover:border-[var(--color-butter-border)]"
                      }`}
                    >
                      <TactileAgeVisual code={item.code} active={active} />
                      <div className="font-display text-sm font-extrabold text-[var(--color-ink)]">
                        {item.code} {isUk ? "р." : "л."}
                      </div>
                      <div className="text-[11px] leading-tight text-[var(--color-ink-2)]">
                        {item.label[lang]}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  if (validateStep1()) goStep(2);
                }}
                className="btn-primary h-[52px] w-full px-6 text-[15px]"
              >
                <span>{isUk ? "Продовжити" : "Продолжить"}</span>
                <ArrowRight className="h-4.5 w-4.5" />
              </button>

              <div className="flex justify-center pt-1">
                <Link
                  href={l("/kazka")}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-muted)] transition hover:text-[var(--color-ink)]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>
                    {isUk ? "Повернутися на сторінку послуги" : "Вернуться к странице услуги"}
                  </span>
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* STEP 2: PHOTO VS LIVE INTERACTIVE HERO BUILDER                   */}
        {/* ================================================================ */}
        {step === 2 && (
          <div className="space-y-5">
            {/* Clean 2-tab mode selector */}
            <div className="grid grid-cols-2 gap-1.5 rounded-[16px] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/75 p-1">
              <button
                type="button"
                onClick={() => {
                  setAppearanceMode("photo");
                  setError(null);
                  setErrorField(null);
                }}
                aria-pressed={appearanceMode === "photo"}
                className={`flex h-11 items-center justify-center gap-2 rounded-[12px] px-3 text-sm transition ${
                  appearanceMode === "photo"
                    ? "bg-[var(--color-surface)] font-bold text-[var(--color-ink)] shadow-xs"
                    : "font-medium text-[var(--color-ink-2)] hover:text-[var(--color-ink)]"
                }`}
              >
                <Camera className="h-4 w-4 text-[var(--color-butter-ink)]" />
                <span>{isUk ? "За фото дитини" : "По фото ребёнка"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAppearanceMode("manual");
                  setError(null);
                  setErrorField(null);
                }}
                aria-pressed={appearanceMode === "manual"}
                className={`flex h-11 items-center justify-center gap-2 rounded-[12px] px-3 text-sm transition ${
                  appearanceMode === "manual"
                    ? "bg-[var(--color-surface)] font-bold text-[var(--color-ink)] shadow-xs"
                    : "font-medium text-[var(--color-ink-2)] hover:text-[var(--color-ink)]"
                }`}
              >
                <Palette className="h-4 w-4 text-[var(--color-butter-ink)]" />
                <span>{isUk ? "Зібрати без фото" : "Собрать без фото"}</span>
              </button>
            </div>

            {/* Hidden child photo file input */}
            <input
              ref={childFileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => void handlePhotoUpload(e.target.files?.[0], "child")}
            />

            {appearanceMode === "photo" ? (
              <div className="space-y-4">
                {photoPreviewUrl ? (
                  <div className="flex items-center gap-4 rounded-[22px] border border-[var(--color-sage-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-card)]">
                    <img
                      src={photoPreviewUrl}
                      alt="Uploaded child preview"
                      className="h-24 w-24 shrink-0 rounded-2xl border border-[var(--color-rule)] object-cover object-top"
                    />
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--color-sage-ink)]">
                        <Check className="h-4 w-4 shrink-0" />
                        <span className="truncate">{photoName}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => childFileRef.current?.click()}
                          className="btn-secondary h-9 px-3.5 text-xs"
                        >
                          {uploadingChild ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Upload className="h-3.5 w-3.5 text-[var(--color-butter-ink)]" />
                          )}
                          {isUk ? "Замінити фото" : "Заменить фото"}
                        </button>
                        <button
                          type="button"
                          onClick={clearChildPhoto}
                          className="inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-xs font-medium text-[var(--color-muted)] transition hover:bg-rose-50 hover:text-rose-700"
                        >
                          <X className="h-3.5 w-3.5" />
                          {isUk ? "Видалити" : "Удалить"}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => childFileRef.current?.click()}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        childFileRef.current?.click();
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragChild(true);
                    }}
                    onDragLeave={() => setDragChild(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragChild(false);
                      const dropped = e.dataTransfer.files?.[0];
                      if (dropped) void handlePhotoUpload(dropped, "child");
                    }}
                    className={`flex cursor-pointer flex-col items-center justify-center gap-3.5 rounded-[22px] border-2 border-dashed bg-[var(--color-surface)] px-6 py-7 text-center shadow-[0_2px_10px_-6px_rgba(36,29,24,0.14)] transition sm:flex-row sm:text-left ${
                      dragChild
                        ? "border-[var(--color-butter-ink)] bg-[var(--color-butter-bg)]/60"
                        : "border-[var(--color-butter-border)] hover:border-[var(--color-butter-ink)] hover:bg-[var(--color-butter-bg)]/30"
                    }`}
                  >
                    {uploadingChild ? (
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-butter-bg)] text-[var(--color-butter-ink)]">
                        <Loader2 className="h-6 w-6 animate-spin" />
                      </span>
                    ) : (
                      <TactilePhotoUploadVisual variant="butter" className="h-14 w-14" />
                    )}
                    <div className="space-y-1">
                      <div className="font-display text-base font-extrabold text-[var(--color-ink)]">
                        {isUk
                          ? "Завантажити фото для схожості героя"
                          : "Загрузить фото для портретного сходства"}
                      </div>
                      <div className="text-xs text-[var(--color-ink-2)]">
                        {isUk
                          ? "Перетягніть сюди або оберіть файл · JPG, PNG, WebP"
                          : "Перетащите сюда или выберите файл · JPG, PNG, WebP"}
                      </div>
                    </div>
                  </div>
                )}

                {photoUploadId && (
                  <label
                    className={`flex cursor-pointer items-start gap-2.5 rounded-[18px] border bg-[var(--color-surface)] p-4 text-xs leading-relaxed text-[var(--color-ink-2)] transition ${
                      errorField === "consent"
                        ? "border-rose-400 bg-rose-50/75 text-rose-900 ring-2 ring-rose-200"
                        : "border-[var(--color-rule)]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={parentalConsent}
                      onChange={(e) => {
                        setParentalConsent(e.target.checked);
                        if (errorField === "consent") {
                          setErrorField(null);
                          setError(null);
                        }
                      }}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[var(--color-accent)]"
                    />
                    <span>
                      {isUk
                        ? "Я є батьком/законним представником дитини і даю згоду на тимчасову обробку фото для створення ілюстрацій казки."
                        : "Я являюсь родителем/законным представителем ребёнка и даю согласие на временную обработку фото для создания иллюстраций сказки."}
                    </span>
                  </label>
                )}

                <div className="flex items-center gap-2.5 px-1 text-xs text-[var(--color-ink-2)]">
                  <IconPrivacyShield className="h-5.5 w-5.5 shrink-0" />
                  <span>
                    {isUk
                      ? "EXIF-метадані очищаються автоматично; вихідне фото видаляється одразу після генерації."
                      : "EXIF-метаданные очищаются автоматически; исходное фото удаляется сразу после генерации."}
                  </span>
                </div>
              </div>
            ) : (
              /* Interactive Live Hero Builder (no photo needed) */
              <div className="grid items-center gap-6 rounded-[26px] border border-[var(--color-butter-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)] sm:grid-cols-[180px_1fr] sm:p-6">
                <div className="flex justify-center">
                  <StorybookHeroPreview
                    gender={gender}
                    hairHex={selectedHairSwatch?.color}
                    eyeHex={selectedEyeSwatch?.color}
                    hasGlasses={hasGlasses}
                    childName={trimmedName}
                  />
                </div>

                <div className="space-y-4">
                  {/* Hair Color Swatches */}
                  <div className="space-y-2">
                    <div className="text-xs font-bold uppercase tracking-[0.05em] text-[var(--color-ink-2)]">
                      {isUk ? "Колір волосся" : "Цвет волос"}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {sbConfig.hairSwatches.map((s) => {
                        const label = s.label[lang];
                        const val = s.promptEn || label;
                        const active = hairColor === val || hairColor === label;
                        return (
                          <button
                            key={s.slug}
                            type="button"
                            onClick={() => setHairColor(active ? "" : val)}
                            aria-pressed={active}
                            className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                              active
                                ? "border-[var(--color-butter-ink)] bg-[var(--color-butter-bg)] text-[var(--color-ink)]"
                                : "border-[var(--color-rule)] bg-[var(--color-paper)]/45 text-[var(--color-ink-2)] hover:border-[var(--color-butter-border)] hover:bg-[var(--color-surface)]"
                            }`}
                          >
                            <span
                              className="h-4 w-4 shrink-0 rounded-full border border-black/15 shadow-2xs"
                              style={{ backgroundColor: s.color }}
                            />
                            <span className="truncate">{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Eye Color Swatches */}
                  <div className="space-y-2">
                    <div className="text-xs font-bold uppercase tracking-[0.05em] text-[var(--color-ink-2)]">
                      {isUk ? "Колір очей" : "Цвет глаз"}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {sbConfig.eyeSwatches.map((s) => {
                        const label = s.label[lang];
                        const val = s.promptEn || label;
                        const active = eyeColor === val || eyeColor === label;
                        return (
                          <button
                            key={s.slug}
                            type="button"
                            onClick={() => setEyeColor(active ? "" : val)}
                            aria-pressed={active}
                            className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                              active
                                ? "border-[var(--color-butter-ink)] bg-[var(--color-butter-bg)] text-[var(--color-ink)]"
                                : "border-[var(--color-rule)] bg-[var(--color-paper)]/45 text-[var(--color-ink-2)] hover:border-[var(--color-butter-border)] hover:bg-[var(--color-surface)]"
                            }`}
                          >
                            <span
                              className="h-4 w-4 shrink-0 rounded-full border border-black/15 shadow-2xs"
                              style={{ backgroundColor: s.color }}
                            />
                            <span className="truncate">{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Glasses Toggle */}
                  <button
                    type="button"
                    onClick={() => setHasGlasses((v) => !v)}
                    aria-pressed={hasGlasses}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                      hasGlasses
                        ? "border-[var(--color-butter-ink)] bg-[var(--color-butter-bg)] text-[var(--color-ink)]"
                        : "border-[var(--color-rule)] bg-[var(--color-paper)]/45 text-[var(--color-ink-2)] hover:border-[var(--color-butter-border)]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Glasses className="h-4 w-4 text-[var(--color-butter-ink)]" />
                      {isUk ? "Дитина носить окуляри" : "Ребёнок носит очки"}
                    </span>
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border transition ${
                        hasGlasses
                          ? "border-[var(--color-butter-ink)] bg-[var(--color-butter-ink)] text-[var(--color-surface)]"
                          : "border-[var(--color-rule)] bg-[var(--color-surface)]"
                      }`}
                    >
                      {hasGlasses && <Check className="h-3 w-3 stroke-[2.8]" />}
                    </span>
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => goStep(1)}
                className="btn-secondary h-[52px] px-5 text-sm"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{isUk ? "Назад" : "Назад"}</span>
              </button>
              <button
                type="button"
                disabled={uploadingChild}
                onClick={() => {
                  if (validateStep2()) goStep(3);
                }}
                className="btn-primary h-[52px] flex-1 px-6 text-[15px] disabled:opacity-55"
              >
                <span>{isUk ? "Продовжити" : "Продолжить"}</span>
                <ArrowRight className="h-4.5 w-4.5" />
              </button>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* STEP 3: LAYOUT MODE + ART STYLES                                 */}
        {/* ================================================================ */}
        {step === 3 && (
          <div className="space-y-7">
            {/* Layout Modes */}
            <section className="space-y-3">
              <div className="flex items-center gap-2.5">
                <TactileStorybookVisual icon="book" className="h-8 w-8" />
                <h2 className="font-display text-base font-extrabold text-[var(--color-ink)] sm:text-lg">
                  {isUk ? "Режим верстки сторінок" : "Режим вёрстки страниц"}
                </h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {sbConfig.layouts.map((meta) => {
                  const selected = layoutMode === meta.code;
                  return (
                    <div
                      key={meta.code}
                      role="button"
                      tabIndex={0}
                      onClick={() => setLayoutMode(meta.code)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") setLayoutMode(meta.code);
                      }}
                      className={`group cursor-pointer overflow-hidden rounded-[22px] border bg-[var(--color-surface)] text-left shadow-[var(--shadow-card)] transition duration-200 ${
                        selected
                          ? "border-[var(--color-butter-ink)] ring-2 ring-[var(--color-butter-ink)]/20"
                          : "border-[var(--color-rule)] hover:-translate-y-0.5 hover:border-[var(--color-butter-border)]"
                      }`}
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--color-paper-2)]">
                        <img
                          src={meta.previewImageUrl}
                          alt={meta.label[lang]}
                          className="h-full w-full object-cover"
                        />
                        {selected && (
                          <span className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-butter-ink)] text-[var(--color-surface)] shadow-md">
                            <Check className="h-4 w-4 stroke-[2.6]" />
                          </span>
                        )}
                        <button
                          type="button"
                          aria-label={isUk ? "Збільшити приклад" : "Увеличить пример"}
                          onClick={(e) => {
                            e.stopPropagation();
                            setLightbox({
                              src: meta.previewImageUrl,
                              title: meta.label[lang],
                              desc: meta.description[lang],
                            });
                          }}
                          className="absolute bottom-3 right-3 flex h-8.5 w-8.5 items-center justify-center rounded-full border border-[var(--color-rule)] bg-[var(--color-surface)]/92 text-[var(--color-ink)] shadow-sm transition hover:bg-[var(--color-surface)]"
                        >
                          <ZoomIn className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="space-y-1 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-base font-extrabold text-[var(--color-ink)]">
                            {meta.label[lang]}
                          </span>
                          {meta.badge && (
                            <span className="rounded-full bg-[var(--color-butter-bg)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--color-butter-ink)]">
                              {meta.badge[lang]}
                            </span>
                          )}
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--color-ink-2)]">
                          {meta.description[lang]}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Art Styles */}
            <section className="space-y-3">
              <div className="flex items-center gap-2.5">
                <TactileStorybookVisual icon="palette" className="h-8 w-8" />
                <h2 className="font-display text-base font-extrabold text-[var(--color-ink)] sm:text-lg">
                  {isUk ? "Художній стиль ілюстрацій" : "Художественный стиль иллюстраций"}
                </h2>
              </div>
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {sbConfig.styles.map((meta) => {
                  const selected = artStyle === meta.slug;
                  return (
                    <div
                      key={meta.slug}
                      role="button"
                      tabIndex={0}
                      onClick={() => setArtStyle(meta.slug)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") setArtStyle(meta.slug);
                      }}
                      className={`group cursor-pointer overflow-hidden rounded-[20px] border bg-[var(--color-surface)] text-left shadow-[var(--shadow-card)] transition duration-200 ${
                        selected
                          ? "border-[var(--color-butter-ink)] ring-2 ring-[var(--color-butter-ink)]/20"
                          : "border-[var(--color-rule)] hover:-translate-y-0.5 hover:border-[var(--color-butter-border)]"
                      }`}
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--color-paper-2)]">
                        <img
                          src={meta.previewImageUrl}
                          alt={meta.title[lang]}
                          className="h-full w-full object-cover"
                        />
                        {selected && (
                          <span className="absolute right-2.5 top-2.5 flex h-6.5 w-6.5 items-center justify-center rounded-full bg-[var(--color-butter-ink)] text-[var(--color-surface)] shadow-md">
                            <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                          </span>
                        )}
                        <button
                          type="button"
                          aria-label={isUk ? "Збільшити стиль" : "Увеличить стиль"}
                          onClick={(e) => {
                            e.stopPropagation();
                            setLightbox({
                              src: meta.previewImageUrl,
                              title: meta.title[lang],
                              desc: meta.description[lang],
                            });
                          }}
                          className="absolute bottom-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-rule)] bg-[var(--color-surface)]/92 text-[var(--color-ink)] shadow-sm transition hover:bg-[var(--color-surface)]"
                        >
                          <ZoomIn className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="space-y-1 p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-extrabold text-[var(--color-ink)]">
                            {meta.title[lang]}
                          </span>
                          {meta.badge && (
                            <span className="shrink-0 rounded-full bg-[var(--color-butter-bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--color-butter-ink)]">
                              {meta.badge[lang]}
                            </span>
                          )}
                        </div>
                        <p className="line-clamp-2 text-xs leading-snug text-[var(--color-ink-2)]">
                          {meta.description[lang]}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => goStep(2)}
                className="btn-secondary h-[52px] px-5 text-sm"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{isUk ? "Назад" : "Назад"}</span>
              </button>
              <button
                type="button"
                onClick={() => goStep(4)}
                className="btn-primary h-[52px] flex-1 px-6 text-[15px]"
              >
                <span>{isUk ? "Продовжити" : "Продолжить"}</span>
                <ArrowRight className="h-4.5 w-4.5" />
              </button>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* STEP 4: TONE, WORLD, PLOT, VOLUME + FAST-TRACK OR ENRICH FORK    */}
        {/* ================================================================ */}
        {step === 4 && (
          <div className="space-y-7">
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => applyPreset(presetIdx + 1)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-butter-border)] bg-[var(--color-butter-bg)] px-4 py-2 text-xs font-bold text-[var(--color-butter-ink)] transition hover:bg-[#F5E6BE]"
              >
                <Shuffle className="h-3.5 w-3.5" />
                {isUk ? "Підібрати випадкову ідею" : "Подобрать случайную идею"}
              </button>
            </div>

            {/* 1. Tone */}
            <section className="space-y-2.5">
              <h2 className="font-display text-base font-extrabold text-[var(--color-ink)]">
                {isUk ? "Настрій казки" : "Настроение сказки"}
              </h2>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {sbConfig.tones.map((tOpt) => {
                  const active = tone === tOpt.slug;
                  return (
                    <button
                      key={tOpt.slug}
                      type="button"
                      onClick={() => setTone(tOpt.slug)}
                      aria-pressed={active}
                      className={`relative flex flex-col items-center gap-2 rounded-[16px] border p-3.5 text-center transition duration-200 ${
                        active
                          ? "border-[var(--color-butter-ink)] bg-[var(--color-butter-bg)] ring-1 ring-[var(--color-butter-ink)]/20 shadow-xs"
                          : "border-[var(--color-rule)] bg-[var(--color-surface)] hover:-translate-y-0.5 hover:border-[var(--color-butter-border)]"
                      }`}
                    >
                      {renderDynamicIcon(tOpt.icon, "Sparkles", active, tOpt.slug, "h-11 w-11")}
                      <span className="text-xs font-bold text-[var(--color-ink)]">
                        {tOpt.label[lang]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 2. World / Setting */}
            <section className="space-y-2.5">
              <h2 className="font-display text-base font-extrabold text-[var(--color-ink)]">
                {isUk ? "Світ казки" : "Мир сказки"}
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {sbConfig.settings.map((opt) => {
                  const active = settingChoice === opt.slug;
                  return (
                    <div
                      key={opt.slug}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSettingChoice(opt.slug)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") setSettingChoice(opt.slug);
                      }}
                      className={`group relative cursor-pointer overflow-hidden rounded-[18px] border bg-[var(--color-surface)] text-left transition duration-200 ${
                        active
                          ? "border-[var(--color-butter-ink)] bg-[var(--color-butter-bg)]/55 ring-1 ring-[var(--color-butter-ink)]/20 shadow-xs"
                          : "border-[var(--color-rule)] hover:-translate-y-0.5 hover:border-[var(--color-butter-border)]"
                      }`}
                    >
                      {opt.previewImageUrl && (
                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--color-paper-2)]">
                          <img
                            src={opt.previewImageUrl}
                            alt={opt.title[lang]}
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            aria-label={isUk ? "Збільшити світ" : "Увеличить мир"}
                            onClick={(e) => {
                              e.stopPropagation();
                              setLightbox({
                                src: opt.previewImageUrl!,
                                title: opt.title[lang],
                                desc: opt.description[lang],
                              });
                            }}
                            className="absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-full border border-[var(--color-rule)] bg-[var(--color-surface)]/92 text-[var(--color-ink)] shadow-2xs"
                          >
                            <ZoomIn className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                      <div className="flex flex-col items-start gap-2 p-3">
                        {!opt.previewImageUrl &&
                          renderDynamicIcon(opt.icon, "Sparkles", active, opt.slug, "h-11 w-11")}
                        <div className="pr-4 text-xs font-bold leading-snug text-[var(--color-ink)]">
                          {opt.title[lang]}
                        </div>
                      </div>
                      {active && (
                        <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-butter-ink)] text-[var(--color-surface)]">
                          <Check className="h-3 w-3 stroke-[2.8]" />
                        </span>
                      )}
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setSettingChoice("custom")}
                  className={`flex flex-col items-center justify-center gap-2 rounded-[18px] border border-dashed p-3.5 text-center transition ${
                    settingChoice === "custom"
                      ? "border-[var(--color-butter-ink)] bg-[var(--color-butter-bg)] text-[var(--color-ink)]"
                      : "border-[var(--color-rule)] bg-[var(--color-surface)]/75 text-[var(--color-ink-2)] hover:border-[var(--color-butter-ink)]/60"
                  }`}
                >
                  <TactileStorybookVisual icon="custom" className="h-11 w-11" />
                  <span className="text-xs font-bold">
                    {isUk ? "Свій світ" : "Свой мир"}
                  </span>
                </button>
              </div>

              {settingChoice === "custom" && (
                <input
                  value={customSetting}
                  onChange={(e) => {
                    setCustomSetting(e.target.value);
                    if (errorField === "customSetting") {
                      setErrorField(null);
                      setError(null);
                    }
                  }}
                  placeholder={
                    isUk
                      ? "Наприклад: чарівна школа магії на вершині старої гори…"
                      : "Например: волшебная школа магии на вершине старой горы…"
                  }
                  className={`${inputClass} mt-2 ${
                    errorField === "customSetting"
                      ? "border-rose-400 bg-rose-50/70 ring-2 ring-rose-200"
                      : "border-[var(--color-rule)] focus:border-[var(--color-butter-ink)]"
                  }`}
                />
              )}
            </section>

            {/* 3. Plot */}
            <section className="space-y-2.5">
              <h2 className="font-display text-base font-extrabold text-[var(--color-ink)]">
                {isUk ? "Головний сюжет" : "Главный сюжет"}
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {sbConfig.plots.map((opt) => {
                  const active = plotChoice === opt.slug;
                  return (
                    <div
                      key={opt.slug}
                      role="button"
                      tabIndex={0}
                      onClick={() => setPlotChoice(opt.slug)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") setPlotChoice(opt.slug);
                      }}
                      className={`group relative cursor-pointer overflow-hidden rounded-[18px] border bg-[var(--color-surface)] text-left transition duration-200 ${
                        active
                          ? "border-[var(--color-butter-ink)] bg-[var(--color-butter-bg)]/55 ring-1 ring-[var(--color-butter-ink)]/20 shadow-xs"
                          : "border-[var(--color-rule)] hover:-translate-y-0.5 hover:border-[var(--color-butter-border)]"
                      }`}
                    >
                      {opt.previewImageUrl && (
                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--color-paper-2)]">
                          <img
                            src={opt.previewImageUrl}
                            alt={opt.title[lang]}
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            aria-label={isUk ? "Збільшити сюжет" : "Увеличить сюжет"}
                            onClick={(e) => {
                              e.stopPropagation();
                              setLightbox({
                                src: opt.previewImageUrl!,
                                title: opt.title[lang],
                                desc: opt.description[lang],
                              });
                            }}
                            className="absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-full border border-[var(--color-rule)] bg-[var(--color-surface)]/92 text-[var(--color-ink)] shadow-2xs"
                          >
                            <ZoomIn className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                      <div className="flex items-start gap-3 p-3">
                        {!opt.previewImageUrl &&
                          renderDynamicIcon(opt.icon, "Compass", active, opt.slug, "h-11 w-11")}
                        <div className="min-w-0 pr-4">
                          <div className="text-xs font-bold leading-snug text-[var(--color-ink)]">
                            {opt.title[lang]}
                          </div>
                          <div className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[var(--color-ink-2)]">
                            {opt.description[lang]}
                          </div>
                        </div>
                      </div>
                      {active && (
                        <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-butter-ink)] text-[var(--color-surface)]">
                          <Check className="h-3 w-3 stroke-[2.8]" />
                        </span>
                      )}
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setPlotChoice("custom")}
                  className={`flex flex-col items-center justify-center gap-2 rounded-[18px] border border-dashed p-3.5 text-center transition ${
                    plotChoice === "custom"
                      ? "border-[var(--color-butter-ink)] bg-[var(--color-butter-bg)] text-[var(--color-ink)]"
                      : "border-[var(--color-rule)] bg-[var(--color-surface)]/75 text-[var(--color-ink-2)] hover:border-[var(--color-butter-ink)]/60"
                  }`}
                >
                  <TactileStorybookVisual icon="custom" className="h-11 w-11" />
                  <span className="text-xs font-bold">
                    {isUk ? "Свій сюжет" : "Свой сюжет"}
                  </span>
                </button>
              </div>

              {plotChoice === "custom" && (
                <textarea
                  rows={2}
                  value={customPlot}
                  onChange={(e) => {
                    setCustomPlot(e.target.value);
                    if (errorField === "customPlot") {
                      setErrorField(null);
                      setError(null);
                    }
                  }}
                  placeholder={
                    isUk
                      ? "Опишіть у 1–2 реченнях, що має статися в казці…"
                      : "Опишите в 1–2 предложениях, что должно произойти в сказке…"
                  }
                  className={`mt-2 w-full rounded-[14px] border bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-ink)] focus:outline-none ${
                    errorField === "customPlot"
                      ? "border-rose-400 bg-rose-50/70 ring-2 ring-rose-200"
                      : "border-[var(--color-rule)] focus:border-[var(--color-butter-ink)]"
                  }`}
                />
              )}
            </section>

            {/* 4. Volume */}
            <section className="space-y-2.5">
              <h2 className="font-display text-base font-extrabold text-[var(--color-ink)]">
                {isUk ? "Обсяг книги" : "Объём книги"}
              </h2>
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                {sbConfig.pageVolumes.map((item) => {
                  const active = pageCount === item.pages;
                  return (
                    <button
                      key={item.pages}
                      type="button"
                      onClick={() => setPageCount(item.pages)}
                      aria-pressed={active}
                      className={`rounded-[16px] border px-3 py-3.5 text-center transition ${
                        active
                          ? "border-[var(--color-butter-ink)] bg-[var(--color-butter-bg)] ring-1 ring-[var(--color-butter-ink)]/20 shadow-xs"
                          : "border-[var(--color-rule)] bg-[var(--color-surface)] hover:border-[var(--color-butter-border)]"
                      }`}
                    >
                      <div className="font-display text-sm font-extrabold text-[var(--color-ink)] sm:text-base">
                        {item.pages} {isUk ? "стор." : "стр."} · {getStorybookPrice(item.pages)} ₴
                      </div>
                      <div className="mt-0.5 text-[11px] text-[var(--color-ink-2)]">
                        {item.readingTimeLabel[lang]}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 4 Fork Footer */}
            <div className="space-y-3 border-t border-[var(--color-rule-2)] pt-5">
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => goStep(3)}
                  className="btn-secondary h-[52px] w-full px-5 text-sm sm:w-auto"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>{isUk ? "Назад" : "Назад"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => goStep(5)}
                  className="inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-[var(--color-butter-border)] bg-[var(--color-butter-bg)] px-5 text-sm font-semibold text-[var(--color-butter-ink)] transition hover:-translate-y-[1.5px] hover:border-[var(--color-butter-ink)] hover:bg-[#F5E6BE] sm:w-auto"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  <span>{isUk ? "Додати супутника й деталі" : "Добавить спутника и детали"}</span>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleCreateStorybook(true)}
                  className="btn-primary h-[52px] w-full px-6 text-[15px] sm:flex-1 disabled:opacity-55"
                >
                  {submitting ? (
                    <Loader2 className="h-4.5 w-4.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-4.5 w-4.5" />
                  )}
                  <span>
                    {submitting
                      ? isUk
                        ? "Створюємо прев'ю…"
                        : "Создаём превью…"
                      : isUk
                      ? "Створити безкоштовне прев'ю"
                      : "Создать бесплатное превью"}
                  </span>
                  {!submitting && <ArrowRight className="h-4.5 w-4.5" />}
                </button>
              </div>

              <p className="text-center text-xs text-[var(--color-muted)]">
                {(() => {
                  const n = sbConfig.previewPagesCount;
                  const mod10 = n % 10;
                  const mod100 = n % 100;
                  const illusWord = isUk
                    ? mod10 === 1 && mod100 !== 11
                      ? "ілюстрація"
                      : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)
                      ? "ілюстрації"
                      : "ілюстрацій"
                    : mod10 === 1 && mod100 !== 11
                    ? "иллюстрация"
                    : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)
                    ? "иллюстрации"
                    : "иллюстраций";
                  return isUk
                    ? `Прев'ю безкоштовне (обкладинка, ${n} ${illusWord} та весь текст) · повна казка після перегляду коштує ${currentPrice} ₴`
                    : `Превью бесплатно (обложка, ${n} ${illusWord} и весь текст) · полная сказка после просмотра стоит ${currentPrice} ₴`;
                })()}
              </p>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* STEP 5 (OPTIONAL): COMPANION                                     */}
        {/* ================================================================ */}
        {step === 5 && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {(
                [
                  { k: "none", uk: "Без супутника", ru: "Без спутника" },
                  { k: "pet", uk: "Улюбленець", ru: "Питомец" },
                  { k: "family", uk: "Член сім'ї", ru: "Член семьи" },
                  { k: "friend", uk: "Друг / подруга", ru: "Друг / подруга" },
                ] as const
              ).map((item) => {
                const active = companionType === item.k;
                return (
                  <button
                    key={item.k}
                    type="button"
                    onClick={() => {
                      setCompanionType(item.k);
                      setErrorField(null);
                      setError(null);
                      if (item.k !== "family") {
                        setCompanionConsent(false);
                        setFamilyRelationChoice("");
                        setCustomFamilyRelation("");
                      }
                      if (item.k !== "pet") {
                        setPetSpeciesChoice("");
                        setCustomPetSpecies("");
                      }
                      setCompanionGender(null);
                      if (item.k === "friend" || item.k === "none") {
                        clearCompanionPhoto();
                      }
                    }}
                    className={`flex flex-col items-center gap-2 rounded-[16px] border p-3.5 text-center text-xs font-bold transition ${
                      active
                        ? "border-[var(--color-butter-ink)] bg-[var(--color-butter-bg)] text-[var(--color-ink)] ring-1 ring-[var(--color-butter-ink)]/20"
                        : "border-[var(--color-rule)] bg-[var(--color-surface)] text-[var(--color-ink-2)] hover:-translate-y-0.5 hover:border-[var(--color-butter-border)]"
                    }`}
                  >
                    <TactileCompanionTypeVisual kind={item.k} className="h-11 w-11" />
                    <span>{isUk ? item.uk : item.ru}</span>
                  </button>
                );
              })}
            </div>

            {companionType !== "none" && (
              <div className="space-y-4 rounded-[22px] border border-[var(--color-rule)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]">
                {/* Pet species + gender */}
                {companionType === "pet" && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="text-xs font-bold text-[var(--color-ink)]">
                        {isUk ? "Вид улюбленця" : "Вид питомца"}
                        <span className="ml-0.5 text-[var(--color-accent)]">*</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {sbConfig.petSpecies.map((sp) => {
                          const active = petSpeciesChoice === sp.slug;
                          return (
                            <button
                              key={sp.slug}
                              type="button"
                              onClick={() => {
                                setPetSpeciesChoice(sp.slug);
                                if (errorField === "companionSpecies") {
                                  setErrorField(null);
                                  setError(null);
                                }
                              }}
                              className={`flex items-center gap-2.5 rounded-[14px] border px-2.5 py-2 text-left text-xs font-semibold transition ${
                                active
                                  ? "border-[var(--color-butter-ink)] bg-[var(--color-butter-bg)] text-[var(--color-ink)] shadow-2xs"
                                  : "border-[var(--color-rule)] bg-[var(--color-paper)]/40 text-[var(--color-ink-2)] hover:border-[var(--color-butter-border)] hover:bg-[var(--color-surface)]"
                              }`}
                            >
                              <TactilePetSpeciesVisual slug={sp.slug} className="h-7 w-7" />
                              <span className="min-w-0 leading-tight">{sp.label[lang]}</span>
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => setPetSpeciesChoice("custom")}
                          className={`flex items-center gap-2.5 rounded-[14px] border border-dashed px-2.5 py-2 text-left text-xs font-semibold transition ${
                            petSpeciesChoice === "custom"
                              ? "border-[var(--color-butter-ink)] bg-[var(--color-butter-bg)] text-[var(--color-ink)]"
                              : "border-[var(--color-rule)] text-[var(--color-ink-2)] hover:border-[var(--color-butter-border)]"
                          }`}
                        >
                          <TactilePetSpeciesVisual slug="custom" className="h-7 w-7" />
                          <span className="min-w-0 leading-tight">
                            {isUk ? "Свій варіант" : "Свой вариант"}
                          </span>
                        </button>
                      </div>
                      {petSpeciesChoice === "custom" && (
                        <input
                          value={customPetSpecies}
                          onChange={(e) => setCustomPetSpecies(e.target.value)}
                          placeholder={
                            isUk ? "Напр.: хамелеон, шиншила…" : "Напр.: хамелеон, шиншилла…"
                          }
                          className={`${inputClass} h-11 border-[var(--color-rule)] text-sm`}
                        />
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-bold text-[var(--color-ink)]">
                        {isUk ? "Стать улюбленця" : "Пол питомца"}
                        <span className="ml-0.5 text-[var(--color-accent)]">*</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        {(
                          [
                            { k: "male" as const, g: "boy" as const, uk: "Хлопчик", ru: "Мальчик" },
                            { k: "female" as const, g: "girl" as const, uk: "Дівчинка", ru: "Девочка" },
                          ] as const
                        ).map((g) => {
                          const active = companionGender === g.k;
                          return (
                            <button
                              key={g.k}
                              type="button"
                              onClick={() => {
                                setCompanionGender(g.k);
                                if (errorField === "companionGender") {
                                  setErrorField(null);
                                  setError(null);
                                }
                              }}
                              className={`flex h-12 items-center justify-center gap-2.5 rounded-xl border px-3 text-sm font-bold transition ${
                                active
                                  ? g.g === "girl"
                                    ? "border-[var(--color-accent)] bg-[var(--color-accent-soft)]/80 text-[var(--color-ink)]"
                                    : "border-[var(--color-sky-ink)] bg-[var(--color-sky-bg)] text-[var(--color-ink)]"
                                  : "border-[var(--color-rule)] bg-[var(--color-paper)]/45 text-[var(--color-ink-2)]"
                              }`}
                            >
                              <GenderIconBadge gender={g.g} active={active} className="h-7 w-7" />
                              <span>{isUk ? g.uk : g.ru}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* Family relation + conditional gender */}
                {companionType === "family" && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="text-xs font-bold text-[var(--color-ink)]">
                        {isUk ? "Хто з рідних?" : "Кто из родных?"}
                        <span className="ml-0.5 text-[var(--color-accent)]">*</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {sbConfig.familyRelations.map((rel) => {
                          const active = familyRelationChoice === rel.slug;
                          return (
                            <button
                              key={rel.slug}
                              type="button"
                              onClick={() => {
                                setFamilyRelationChoice(rel.slug);
                                setCompanionGender(
                                  rel.impliedGender === "male" || rel.impliedGender === "female"
                                    ? rel.impliedGender
                                    : null
                                );
                                setErrorField(null);
                                setError(null);
                              }}
                              className={`flex items-center gap-2.5 rounded-[14px] border px-2.5 py-2 text-left text-xs font-semibold transition ${
                                active
                                  ? "border-[var(--color-butter-ink)] bg-[var(--color-butter-bg)] text-[var(--color-ink)] shadow-2xs"
                                  : "border-[var(--color-rule)] bg-[var(--color-paper)]/40 text-[var(--color-ink-2)] hover:border-[var(--color-butter-border)] hover:bg-[var(--color-surface)]"
                              }`}
                            >
                              <TactileFamilyRelationVisual slug={rel.slug} className="h-7 w-7" />
                              <span className="min-w-0 leading-tight">{rel.label[lang]}</span>
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => {
                            if (familyRelationChoice !== "custom") {
                              setFamilyRelationChoice("custom");
                              setCompanionGender(null);
                            }
                          }}
                          className={`flex items-center gap-2.5 rounded-[14px] border border-dashed px-2.5 py-2 text-left text-xs font-semibold transition ${
                            familyRelationChoice === "custom"
                              ? "border-[var(--color-butter-ink)] bg-[var(--color-butter-bg)] text-[var(--color-ink)]"
                              : "border-[var(--color-rule)] text-[var(--color-ink-2)] hover:border-[var(--color-butter-border)]"
                          }`}
                        >
                          <TactileFamilyRelationVisual slug="custom" className="h-7 w-7" />
                          <span className="min-w-0 leading-tight">
                            {isUk ? "Свій варіант" : "Свой вариант"}
                          </span>
                        </button>
                      </div>

                      {familyRelationChoice === "custom" && (
                        <input
                          value={customFamilyRelation}
                          onChange={(e) => setCustomFamilyRelation(e.target.value)}
                          placeholder={
                            isUk ? "Напр.: хрещений, кузина…" : "Напр.: крёстный, двоюродная сестра…"
                          }
                          className={`${inputClass} h-11 border-[var(--color-rule)] text-sm`}
                        />
                      )}
                    </div>

                    {familyNeedsGenderChoice && (
                      <div className="space-y-2">
                        <div className="text-xs font-bold text-[var(--color-ink)]">
                          {isUk ? "Стать" : "Пол"}
                          <span className="ml-0.5 text-[var(--color-accent)]">*</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          {(
                            [
                              { k: "male" as const, g: "boy" as const, uk: "Чоловіча", ru: "Мужской" },
                              { k: "female" as const, g: "girl" as const, uk: "Жіноча", ru: "Женский" },
                            ] as const
                          ).map((g) => {
                            const active = companionGender === g.k;
                            return (
                              <button
                                key={g.k}
                                type="button"
                                onClick={() => setCompanionGender(g.k)}
                                className={`flex h-12 items-center justify-center gap-2.5 rounded-xl border px-3 text-sm font-bold transition ${
                                  active
                                    ? g.g === "girl"
                                      ? "border-[var(--color-accent)] bg-[var(--color-accent-soft)]/80 text-[var(--color-ink)]"
                                      : "border-[var(--color-sky-ink)] bg-[var(--color-sky-bg)] text-[var(--color-ink)]"
                                    : "border-[var(--color-rule)] bg-[var(--color-paper)]/45 text-[var(--color-ink-2)]"
                                }`}
                              >
                                <GenderIconBadge gender={g.g} active={active} className="h-7 w-7" />
                                <span>{isUk ? g.uk : g.ru}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Friend gender */}
                {companionType === "friend" && (
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-[var(--color-ink)]">
                      {isUk ? "Стать друга / подруги" : "Пол друга / подруги"}
                      <span className="ml-0.5 text-[var(--color-accent)]">*</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(
                        [
                          { k: "male" as const, g: "boy" as const, uk: "Хлопчик", ru: "Мальчик" },
                          { k: "female" as const, g: "girl" as const, uk: "Дівчинка", ru: "Девочка" },
                        ] as const
                      ).map((g) => {
                        const active = companionGender === g.k;
                        return (
                          <button
                            key={g.k}
                            type="button"
                            onClick={() => {
                              setCompanionGender(g.k);
                              setErrorField(null);
                              setError(null);
                            }}
                            className={`flex h-12 items-center justify-center gap-2.5 rounded-xl border px-3 text-sm font-bold transition ${
                              active
                                ? g.g === "girl"
                                  ? "border-[var(--color-accent)] bg-[var(--color-accent-soft)]/80 text-[var(--color-ink)]"
                                  : "border-[var(--color-sky-ink)] bg-[var(--color-sky-bg)] text-[var(--color-ink)]"
                                : "border-[var(--color-rule)] bg-[var(--color-paper)]/45 text-[var(--color-ink-2)]"
                            }`}
                          >
                            <GenderIconBadge gender={g.g} active={active} className="h-7 w-7" />
                            <span>{isUk ? g.uk : g.ru}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <input
                  value={companionName}
                  onChange={(e) => setCompanionName(e.target.value)}
                  placeholder={
                    isUk
                      ? "Ім'я (напр.: Рекс або тато Сергій)"
                      : "Имя (напр.: Рекс или папа Сергей)"
                  }
                  className={`${inputClass} h-11 border-[var(--color-rule)] text-sm`}
                />
                <textarea
                  rows={2}
                  value={companionDescription}
                  onChange={(e) => setCompanionDescription(e.target.value)}
                  placeholder={
                    isUk
                      ? "Зовнішність і характер у 1–2 реченнях (опц.)"
                      : "Внешность и характер в 1–2 предложениях (опц.)"
                  }
                  className="w-full rounded-[14px] border border-[var(--color-rule)] bg-[var(--color-paper)]/45 px-4 py-2.5 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-muted)]/70 focus:border-[var(--color-butter-ink)] focus:bg-[var(--color-surface)] focus:outline-none"
                />

                {companionType === "friend" ? (
                  <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--color-butter-border)] bg-[var(--color-butter-bg)]/65 p-3.5 text-xs leading-relaxed text-[var(--color-ink-2)]">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-butter-ink)]" />
                    <span>
                      {isUk
                        ? "З міркувань захисту персональних даних для друга доступний лише текстовий опис — фото можна завантажувати тільки для своєї сім'ї або улюбленця."
                        : "По соображениям защиты персональных данных для друга доступно только текстовое описание — фото можно загружать только для своей семьи или питомца."}
                    </span>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <input
                      ref={companionFileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) =>
                        void handlePhotoUpload(e.target.files?.[0], "companion")
                      }
                    />
                    <div className="flex flex-wrap items-center gap-3">
                      {companionPreviewUrl && (
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[var(--color-rule)]">
                          <img
                            src={companionPreviewUrl}
                            alt="Companion preview"
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={clearCompanionPhoto}
                            aria-label={isUk ? "Видалити фото" : "Удалить фото"}
                            className="absolute right-0.5 top-0.5 rounded-full bg-[var(--color-ink)]/75 p-0.5 text-white hover:bg-rose-600"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => companionFileRef.current?.click()}
                        className="btn-secondary h-10 px-4 text-xs"
                      >
                        {uploadingCompanion ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Upload className="h-3.5 w-3.5 text-[var(--color-butter-ink)]" />
                        )}
                        {companionPhotoName ||
                          (isUk
                            ? "Фото сім'ї / улюбленця (опц.)"
                            : "Фото семьи / питомца (опц.)")}
                      </button>
                    </div>

                    {companionType === "family" && companionPhotoUploadId && (
                      <label
                        className={`flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3 text-xs leading-relaxed transition ${
                          errorField === "companionConsent"
                            ? "border-rose-400 bg-rose-50/75 text-rose-900"
                            : "border-[var(--color-rule)] bg-[var(--color-paper)]/50 text-[var(--color-ink-2)]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={companionConsent}
                          onChange={(e) => {
                            setCompanionConsent(e.target.checked);
                            if (errorField === "companionConsent") {
                              setErrorField(null);
                              setError(null);
                            }
                          }}
                          className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[var(--color-accent)]"
                        />
                        <span>
                          {isUk
                            ? "Підтверджую згоду члена сім'ї на тимчасову обробку фото (видаляється одразу після генерації)."
                            : "Подтверждаю согласие члена семьи на временную обработку фото (удаляется сразу после генерации)."}
                        </span>
                      </label>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => goStep(4)}
                className="btn-secondary h-[50px] w-full px-5 text-sm sm:w-auto"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{isUk ? "Назад" : "Назад"}</span>
              </button>

              <button
                type="button"
                onClick={skipStep5}
                className="inline-flex h-[50px] w-full items-center justify-center rounded-full border-[1.5px] border-[var(--color-butter-border)] bg-[var(--color-butter-bg)] px-5 text-sm font-semibold text-[var(--color-butter-ink)] transition hover:-translate-y-[1.5px] hover:border-[var(--color-butter-ink)] hover:bg-[#F5E6BE] sm:w-auto"
              >
                {isUk ? "Пропустити крок" : "Пропустить шаг"}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (companionType === "none") {
                    setError(
                      isUk
                        ? "Оберіть супутника або натисніть «Пропустити крок»."
                        : "Выберите спутника или нажмите «Пропустить шаг»."
                    );
                    return;
                  }
                  if (!validateStep5()) return;
                  goStep(6);
                }}
                className="btn-primary h-[50px] w-full px-6 text-sm sm:flex-1"
              >
                <span>{isUk ? "Далі: іграшка й присвята" : "Далее: игрушка и посвящение"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* STEP 6 (OPTIONAL): FAVORITE TOY + DEDICATION                     */}
        {/* ================================================================ */}
        {step === 6 && (
          <div className="space-y-5">
            <div className="space-y-2.5">
              <label className="block text-sm font-semibold text-[var(--color-ink)]">
                {isUk ? "Улюблена іграшка або предмет" : "Любимая игрушка или предмет"}
              </label>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => {
                    setToyChoice("none");
                    setFavoriteToy("");
                  }}
                  className={`flex flex-col items-center justify-center gap-2 rounded-[16px] border p-3.5 text-center text-xs font-bold transition ${
                    toyChoice === "none"
                      ? "border-[var(--color-butter-ink)] bg-[var(--color-butter-bg)] text-[var(--color-ink)] ring-1 ring-[var(--color-butter-ink)]/20"
                      : "border-[var(--color-rule)] bg-[var(--color-surface)] text-[var(--color-ink-2)] hover:-translate-y-0.5 hover:border-[var(--color-butter-border)]"
                  }`}
                >
                  <TactileToyPresetVisual kind="none" className="h-10 w-10" />
                  <span className="leading-snug">{isUk ? "Без предмета" : "Без предмета"}</span>
                </button>

                {sbConfig.toyPresets.map((tp) => {
                  const val = tp.label[lang];
                  const active = toyChoice === "preset" && favoriteToy === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        if (active) {
                          setToyChoice("none");
                          setFavoriteToy("");
                        } else {
                          setToyChoice("preset");
                          setFavoriteToy(val);
                        }
                      }}
                      className={`flex flex-col items-center justify-center gap-2 rounded-[16px] border p-3.5 text-center text-xs font-semibold transition ${
                        active
                          ? "border-[var(--color-butter-ink)] bg-[var(--color-butter-bg)] text-[var(--color-ink)] ring-1 ring-[var(--color-butter-ink)]/20"
                          : "border-[var(--color-rule)] bg-[var(--color-surface)] text-[var(--color-ink-2)] hover:-translate-y-0.5 hover:border-[var(--color-butter-border)]"
                      }`}
                    >
                      <TactileToyPresetVisual label={val} className="h-10 w-10" />
                      <span className="leading-snug">{val}</span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => {
                    if (toyChoice !== "custom") {
                      setToyChoice("custom");
                      if (
                        sbConfig.toyPresets.some(
                          (tp) => tp.label.uk === favoriteToy || tp.label.ru === favoriteToy
                        )
                      ) {
                        setFavoriteToy("");
                      }
                    }
                  }}
                  className={`flex flex-col items-center justify-center gap-2 rounded-[16px] border border-dashed p-3.5 text-center text-xs font-semibold transition ${
                    toyChoice === "custom"
                      ? "border-[var(--color-butter-ink)] bg-[var(--color-butter-bg)] text-[var(--color-ink)] ring-1 ring-[var(--color-butter-ink)]/20"
                      : "border-[var(--color-rule)] bg-[var(--color-surface)]/75 text-[var(--color-ink-2)] hover:-translate-y-0.5 hover:border-[var(--color-butter-border)]"
                  }`}
                >
                  <TactileToyPresetVisual kind="custom" className="h-10 w-10" />
                  <span className="leading-snug">{isUk ? "Свій предмет" : "Свой предмет"}</span>
                </button>
              </div>

              {toyChoice === "custom" && (
                <input
                  value={favoriteToy}
                  onChange={(e) => setFavoriteToy(e.target.value)}
                  placeholder={
                    isUk
                      ? "Напр.: плюшевий жираф у синьому светрі"
                      : "Напр.: плюшевый жираф в синем свитере"
                  }
                  className={`${inputClass} border-[var(--color-rule)] focus:border-[var(--color-butter-ink)]`}
                />
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-semibold text-[var(--color-ink)]">
                {isUk
                  ? "Присвята на титульній сторінці (опціонально)"
                  : "Посвящение на титульной странице (опционально)"}
              </label>
              <textarea
                rows={2}
                value={dedication}
                onChange={(e) => setDedication(e.target.value)}
                placeholder={
                  isUk
                    ? "Напр.: Любому Михайлику на шостий день народження від мами й тата!"
                    : "Напр.: Любимому Артёму на шестой день рождения от мамы и папы!"
                }
                className="w-full rounded-[14px] border border-[var(--color-rule)] bg-[var(--color-surface)] px-4 py-3 text-[15px] leading-relaxed text-[var(--color-ink)] placeholder:text-[var(--color-muted)]/70 shadow-[0_2px_8px_-6px_rgba(36,29,24,0.14)] focus:border-[var(--color-butter-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--color-butter-ink)]/15"
              />
            </div>

            <div className="space-y-3 pt-1">
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => goStep(5)}
                  className="btn-secondary h-[52px] w-full px-5 text-sm sm:w-auto"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>{isUk ? "Назад" : "Назад"}</span>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setToyChoice("none");
                    setFavoriteToy("");
                    setDedication("");
                    void handleCreateStorybook(true);
                  }}
                  className="inline-flex h-[52px] w-full items-center justify-center rounded-full border-[1.5px] border-[var(--color-butter-border)] bg-[var(--color-butter-bg)] px-5 text-sm font-semibold text-[var(--color-butter-ink)] transition hover:-translate-y-[1.5px] hover:border-[var(--color-butter-ink)] hover:bg-[#F5E6BE] sm:w-auto disabled:opacity-50"
                >
                  {isUk ? "Пропустити крок" : "Пропустить шаг"}
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleCreateStorybook(false)}
                  className="btn-primary h-[52px] w-full px-6 text-[15px] sm:flex-1 disabled:opacity-55"
                >
                  {submitting ? (
                    <Loader2 className="h-4.5 w-4.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-4.5 w-4.5" />
                  )}
                  <span>
                    {submitting
                      ? isUk
                        ? "Створюємо прев'ю…"
                        : "Создаём превью…"
                      : isUk
                      ? "Створити безкоштовне прев'ю"
                      : "Создать бесплатное превью"}
                  </span>
                  {!submitting && <ArrowRight className="h-4.5 w-4.5" />}
                </button>
              </div>

              <p className="text-center text-xs text-[var(--color-muted)]">
                {isUk
                  ? `Прев'ю безкоштовне · після перегляду повна казка коштує ${currentPrice} ₴`
                  : `Превью бесплатно · после просмотра полная сказка стоит ${currentPrice} ₴`}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

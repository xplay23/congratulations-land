"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Loader2,
  Minus,
  Pencil,
  Plus,
  Sparkles,
  Upload,
  Volume2,
  X,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { IconPrivacyShield } from "@/components/TactileIcons";
import {
  GenderIconBadge,
  TactilePhotoUploadVisual,
  TactilePraiseVisual,
  WizardProgress,
} from "@/components/FormTactileVisuals";
import { formatAgeWithUnit } from "@/lib/i18n";
import {
  validateDynamicVideoSubmission,
  normalizeLetterSender,
  type PublicAgeStepperField,
  type PublicGenderField,
  type PublicOverlayMockup,
  type PublicPhotoUploadField,
  type PublicPraisePresetsField,
  type PublicSelectCardsField,
  type PublicTextField,
  type PublicVideoFormField,
  type PublicVideoTemplateConfig,
} from "@/lib/video/form-config";
import { santaCopy } from "@/lib/video/santa-copy";
import { buildTemplateVars, interpolateVideoText } from "@/lib/video/template-vars";
import type { ChildGender, Lang } from "@/lib/types";

interface WizardStep {
  id: "recipient" | "story" | "photo";
  fields: PublicVideoFormField[];
}

function buildWizardSteps(formFields: PublicVideoFormField[]): WizardStep[] {
  const recipientFields: PublicVideoFormField[] = [];
  const storyFields: PublicVideoFormField[] = [];
  const photoFields: PublicVideoFormField[] = [];

  for (const field of formFields) {
    if (field.blockType === "textField" && field.fieldKey === "mischief") {
      storyFields.push(field);
    } else if (
      field.blockType === "genderField" ||
      field.blockType === "textField" ||
      field.blockType === "ageStepperField"
    ) {
      recipientFields.push(field);
    } else if (
      field.blockType === "praisePresetsField" ||
      field.blockType === "selectCardsField"
    ) {
      storyFields.push(field);
    } else if (field.blockType === "photoUploadField") {
      photoFields.push(field);
    }
  }

  const steps: WizardStep[] = [];
  // Step 1 always exists because it hosts the Voice Language switcher
  steps.push({ id: "recipient", fields: recipientFields });
  if (storyFields.length > 0) {
    steps.push({ id: "story", fields: storyFields });
  }
  if (photoFields.length > 0) {
    steps.push({ id: "photo", fields: photoFields });
  }
  return steps;
}

interface DynamicVideoFormProps {
  template: PublicVideoTemplateConfig;
  variationSlug?: string;
  videoPrice: number;
  videoLang: Lang;
  backHref: string;
  onLangSwitch: (next: Lang) => void;
}

export function DynamicVideoForm({
  template,
  variationSlug,
  videoPrice,
  videoLang,
  backHref,
  onLangSwitch,
}: DynamicVideoFormProps) {
  const router = useRouter();
  const { lang, l } = useLanguage();
  const isUk = lang === "uk";

  const steps = useMemo(
    () => buildWizardSteps(template.formFields),
    [template.formFields]
  );
  const [stepIdx, setStepIdx] = useState(0);
  const safeStepIdx = Math.min(stepIdx, Math.max(0, steps.length - 1));
  const currentStep = steps[safeStepIdx];
  const isLastStep = safeStepIdx === steps.length - 1;

  // Dynamic form values
  const [fields, setFields] = useState<Record<string, string>>({});
  const [ageNums, setAgeNums] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const f of template.formFields) {
      if (f.blockType === "ageStepperField") {
        init[f.fieldKey] = f.defaultAge;
      }
    }
    return init;
  });
  const [omitAges, setOmitAges] = useState<Record<string, boolean>>({});
  const [showVocative, setShowVocative] = useState<Record<string, boolean>>({});
  const [praiseChoices, setPraiseChoices] = useState<Record<string, string>>({});
  const [editingPraise, setEditingPraise] = useState<Record<string, boolean>>({});
  const [touchedCustom, setTouchedCustom] = useState<Record<string, boolean>>({});
  const [uploads, setUploads] = useState<Record<string, string>>({});
  const [uploadPreviews, setUploadPreviews] = useState<
    Record<string, { url: string; name: string }>
  >({});
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [dragActiveKey, setDragActiveKey] = useState<string | null>(null);
  const [parentalConsent, setParentalConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<string | null>(null);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Sync age fields into `fields` map whenever ageNums / omitAges / videoLang changes
  useEffect(() => {
    setFields((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const f of template.formFields) {
        if (f.blockType === "ageStepperField") {
          const omit = Boolean(omitAges[f.fieldKey]);
          const num = ageNums[f.fieldKey] ?? f.defaultAge;
          const formatted = omit ? "" : formatAgeWithUnit(num, videoLang);
          if (next[f.fieldKey] !== formatted) {
            next[f.fieldKey] = formatted;
            changed = true;
          }
        }
      }
      return changed ? next : prev;
    });
  }, [ageNums, omitAges, videoLang, template.formFields]);

  const genderField = template.formFields.find(
    (f): f is PublicGenderField => f.blockType === "genderField"
  );
  const currentGender = genderField
    ? (fields[genderField.fieldKey] as ChildGender | undefined) || null
    : null;

  // Keep selected praise preset phrase synced with language & gender unless hand-edited
  useEffect(() => {
    if (!currentGender) return;
    setFields((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const f of template.formFields) {
        if (f.blockType !== "praisePresetsField" || f.presets.length === 0) continue;
        const choice = praiseChoices[f.fieldKey];
        if (choice && choice !== "custom" && !touchedCustom[f.fieldKey]) {
          const found = f.presets.find((p) => p.presetId === choice);
          if (found) {
            const phrase =
              currentGender === "girl" ? found.phraseGirl : found.phraseBoy;
            if (next[f.fieldKey] !== phrase) {
              next[f.fieldKey] = phrase;
              changed = true;
            }
          }
        }
      }
      return changed ? next : prev;
    });
  }, [currentGender, videoLang, template.formFields, praiseChoices, touchedCustom]);

  function setFieldValue(key: string, val: string) {
    setFields((prev) => ({ ...prev, [key]: val }));
    if (errorField === key) {
      setErrorField(null);
      setError(null);
    }
  }

  async function handlePhotoUpload(fieldKey: string, file: File | undefined) {
    if (!file) return;
    setError(null);
    const localUrl = URL.createObjectURL(file);
    setUploadingKey(fieldKey);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("purpose", "child");
      if (uploads[fieldKey]) fd.append("replaceUploadId", uploads[fieldKey]);
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        if (!isUk) throw new Error(data.error || "Не удалось загрузить фото.");
        setError(data.error?.startsWith("Unsupported format") ? "Завантажте фото у форматі JPG, PNG або WebP."
          : data.error?.includes("10 MB") ? "Розмір фото не має перевищувати 10 МБ."
          : "Не вдалося завантажити фото. Спробуйте ще раз.");
        URL.revokeObjectURL(localUrl);
        return;
      }
      setUploads((prev) => ({ ...prev, [fieldKey]: data.uploadId }));
      setUploadPreviews((prev) => ({
        ...prev,
        [fieldKey]: { url: localUrl, name: file.name },
      }));
      if (errorField === fieldKey) setErrorField(null);
    } catch (e) {
      URL.revokeObjectURL(localUrl);
      setError(isUk ? "Не вдалося завантажити фото. Перевірте з’єднання та спробуйте ще раз." : e instanceof Error ? e.message : "Не удалось загрузить фото.");
    } finally {
      setUploadingKey(null);
    }
  }

  async function handleClearPhoto(fieldKey: string) {
    const oldId = uploads[fieldKey];
    setUploads((prev) => {
      const next = { ...prev };
      delete next[fieldKey];
      return next;
    });
    setUploadPreviews((prev) => {
      const next = { ...prev };
      delete next[fieldKey];
      return next;
    });
    if (fileInputRefs.current[fieldKey]) {
      fileInputRefs.current[fieldKey]!.value = "";
    }
    if (oldId) {
      await fetch(`/api/uploads?uploadId=${encodeURIComponent(oldId)}`, {
        method: "DELETE",
      }).catch(() => {});
    }
  }

  function validateStep(step: WizardStep): boolean {
    setError(null);
    setErrorField(null);
    const check = validateDynamicVideoSubmission({
      formFields: step.fields,
      fields,
      uploads,
      parentalConsent,
      lang: videoLang,
    });
    if (!check.ok) {
      setErrorField(check.fieldKey);
      setError(check.error);
      return false;
    }
    return true;
  }

  function handleNextStep() {
    if (!validateStep(currentStep)) return;
    setStepIdx((idx) => Math.min(steps.length - 1, idx + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handlePrevStep() {
    setError(null);
    setErrorField(null);
    setStepIdx((idx) => Math.max(0, idx - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isLastStep) {
      handleNextStep();
      return;
    }

    setError(null);
    setErrorField(null);

    const check = validateDynamicVideoSubmission({
      formFields: template.formFields,
      fields,
      uploads,
      parentalConsent,
      lang: videoLang,
    });

    if (!check.ok) {
      // Jump to the step containing the invalid field if needed
      const failingStepIdx = steps.findIndex(
        (s) =>
          s.fields.some((f) => f.fieldKey === check.fieldKey) ||
          (check.fieldKey === "consent" && s.id === "photo")
      );
      if (failingStepIdx >= 0 && failingStepIdx !== safeStepIdx) {
        setStepIdx(failingStepIdx);
      }
      setErrorField(check.fieldKey);
      setError(check.error);
      return;
    }

    setSubmitting(true);
    try {
      const f = check.normalizedFields;
      const u = check.normalizedUploads;
      const res = await fetch("/api/orders/video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lang: videoLang,
          character: template.slug,
          variationSlug: variationSlug || undefined,
          templateSlug: template.slug,
          childName: f.childName || f.name || "",
          childNameVocative: f.childNameVocative || f.voc || undefined,
          gender: f.gender === "girl" ? "girl" : "boy",
          age: f.age || "",
          achievement: f.achievement || "",
          photoUploadId: u.photo || Object.values(u)[0] || "",
          parentalConsent,
          fields: f,
          uploads: u,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.fieldKey) setErrorField(data.fieldKey);
        if (isUk) {
          setSubmitting(false);
          setError(data.fieldKey && data.error ? data.error
            : res.status === 503 ? "Створення відео тимчасово недоступне. Спробуйте пізніше."
            : res.status === 429 ? "Ви досягли ліміту попередніх переглядів. Поверніться до своїх відео на головній сторінці."
            : "Не вдалося оформити замовлення. Перевірте дані та спробуйте ще раз.");
          return;
        }
        if (data.code === "offline" && !isUk) throw new Error("Создание видео временно недоступно. Попробуйте ещё раз позже.");
        throw new Error(data.error || "Failed creating video order");
      }
      router.push(l(`/orders/${data.orderId}`));
    } catch (err) {
      setError(isUk ? "Не вдалося отримати відповідь. Перевірте на головній сторінці, чи з’явилося ваше замовлення." : err instanceof Error ? err.message : "Не удалось отправить запрос.");
      setSubmitting(false);
    }
  }

  const santa = template.slug === "santa-letter" ? santaCopy[videoLang] : null;
  const computedVars = buildTemplateVars({ lang: videoLang, fields });
  const enteredChildName = (fields.childName || fields.name || "").trim();

  // Dynamic step title & progress label
  const stepHeading = (() => {
    if (currentStep.id === "recipient") {
      return isUk ? "Для кого створюємо відео?" : "Для кого создаём видео?";
    }
    if (currentStep.id === "story") {
      const firstStoryField = currentStep.fields[0];
      return (
        firstStoryField?.label ||
        (isUk ? "За що похвалити у ролику?" : "За что похвалить в ролике?")
      );
    }
    const firstPhotoField = currentStep.fields[0];
    return (
      firstPhotoField?.label ||
      (isUk ? "Фото у «Книзі добрих справ»" : "Фото в «Книге добрых дел»")
    );
  })();

  const progressLabel = (() => {
    const base = isUk
      ? `Крок ${safeStepIdx + 1} з ${steps.length}`
      : `Шаг ${safeStepIdx + 1} из ${steps.length}`;
    if (safeStepIdx > 0 && enteredChildName) {
      return `${base} · ${enteredChildName}`;
    }
    return base;
  })();

  const inputClass =
    "h-12 w-full rounded-[14px] border bg-[var(--color-surface)] px-4 text-[15px] text-[var(--color-ink)] placeholder:text-[var(--color-muted)]/70 shadow-[0_2px_8px_-6px_rgba(36,29,24,0.16)] transition focus:outline-none focus-visible:outline-none";

  function renderTextField(field: PublicTextField) {
    const val = fields[field.fieldKey] || "";
    const vocKey = field.vocativeFieldKey || "childNameVocative";
    const vocVal = fields[vocKey] || "";
    const vocOpen = Boolean(showVocative[field.fieldKey] || vocVal);
    const hasErr = errorField === field.fieldKey;
    const sender = field.fieldKey === "sender" ? normalizeLetterSender(val) : "";
    const cleanLabel = field.label.replace(/\s*\(\d+[–-]\d+\s*симв\.?\)\s*/i, "").trim();

    return (
      <div key={field.fieldKey} className="space-y-2">
        <label htmlFor={field.fieldKey} className="block text-sm font-semibold text-[var(--color-ink)]">
          {cleanLabel || field.label}
          {field.required && (
            <span className="ml-0.5 text-[var(--color-accent)]">*</span>
          )}
        </label>
        <input
          id={field.fieldKey}
          maxLength={field.maxLength}
          value={val}
          onChange={(e) => setFieldValue(field.fieldKey, e.target.value)}
          placeholder={field.placeholder || (field.fieldKey === "mischief" && santa ? santa.mischief : "")}
          className={`${inputClass} ${
            hasErr
              ? "border-rose-400 bg-rose-50/70 ring-2 ring-rose-200"
              : "border-[var(--color-rule)] focus:border-[var(--color-sky-ink)] focus:ring-2 focus:ring-[var(--color-sky-ink)]/15"
          }`}
        />
        {santa && field.fieldKey === "sender" && (sender || enteredChildName) && (
          <div className="space-y-2 rounded-2xl bg-[var(--color-sky-bg)] p-4 text-sm leading-relaxed">
            {sender && <p>«{interpolateVideoText(santa.elf, { ...computedVars, sender })}»</p>}
            {enteredChildName && <p>«{interpolateVideoText(santa.greeting, computedVars)}»</p>}
          </div>
        )}
        {field.enableVocative && !vocOpen && (
          <button
            type="button"
            onClick={() =>
              setShowVocative((prev) => ({ ...prev, [field.fieldKey]: true }))
            }
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-sky-ink)] transition hover:underline"
          >
            <ChevronDown className="h-3.5 w-3.5" />
            {videoLang === "uk"
              ? "Уточнити кличний відмінок"
              : "Уточнить обращение в речи"}
          </button>
        )}
        {field.enableVocative && vocOpen && (
          <div className="space-y-1.5 pt-1">
            <label className="block text-xs font-semibold text-[var(--color-ink-2)]">
              {field.vocativeLabel ||
                (videoLang === "uk" ? "Кличний відмінок" : "Обращение в речи (опц.)")}
            </label>
            <input
              maxLength={field.vocativeMaxLength || 17}
              value={vocVal}
              onChange={(e) => setFieldValue(vocKey, e.target.value)}
              placeholder={field.vocativePlaceholder || ""}
              className={`${inputClass} h-11 border-[var(--color-rule)] text-sm focus:border-[var(--color-sky-ink)] focus:ring-2 focus:ring-[var(--color-sky-ink)]/15`}
            />
          </div>
        )}
      </div>
    );
  }

  function renderAgeField(field: PublicAgeStepperField) {
    const num = ageNums[field.fieldKey] ?? field.defaultAge;
    const omit = Boolean(omitAges[field.fieldKey]);

    return (
      <div key={field.fieldKey} className="space-y-2">
        <label className="block text-sm font-semibold text-[var(--color-ink)]">
          {field.label}
        </label>

        <div
          className={`flex h-12 items-center justify-between rounded-[14px] border bg-[var(--color-surface)] px-1.5 shadow-[0_2px_8px_-6px_rgba(36,29,24,0.16)] transition ${
            omit
              ? "border-[var(--color-rule-2)] opacity-55"
              : "border-[var(--color-rule)]"
          }`}
        >
          <button
            type="button"
            disabled={omit || num <= field.minAge}
            onClick={() =>
              setAgeNums((prev) => ({
                ...prev,
                [field.fieldKey]: Math.max(field.minAge, num - 1),
              }))
            }
            aria-label={isUk ? "Зменшити вік" : "Уменьшить возраст"}
            className="flex h-9 w-9 items-center justify-center rounded-[10px] text-[var(--color-sky-ink)] transition hover:bg-[var(--color-sky-bg)] disabled:opacity-30"
          >
            <Minus className="h-4 w-4" />
          </button>

          <div className="flex items-baseline gap-1">
            {!omit && (
              <input
                type="number"
                min={field.minAge}
                max={field.maxAge}
                disabled={omit}
                value={num}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (!Number.isNaN(v)) {
                    setAgeNums((prev) => ({
                      ...prev,
                      [field.fieldKey]: Math.min(field.maxAge, Math.max(field.minAge, v)),
                    }));
                  }
                }}
                className="w-8 bg-transparent text-center font-display text-lg font-extrabold tabular-nums text-[var(--color-ink)] focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
            )}
            <span className="text-sm font-semibold text-[var(--color-ink-2)]">
              {omit
                ? isUk
                  ? "без віку"
                  : "без возраста"
                : formatAgeWithUnit(num, videoLang).replace(/^\d+\s*/, "")}
            </span>
          </div>

          <button
            type="button"
            disabled={omit || num >= field.maxAge}
            onClick={() =>
              setAgeNums((prev) => ({
                ...prev,
                [field.fieldKey]: Math.min(field.maxAge, num + 1),
              }))
            }
            aria-label={isUk ? "Збільшити вік" : "Увеличить возраст"}
            className="flex h-9 w-9 items-center justify-center rounded-[10px] text-[var(--color-sky-ink)] transition hover:bg-[var(--color-sky-bg)] disabled:opacity-30"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {field.allowOmit && (
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--color-muted)] transition hover:text-[var(--color-ink)]">
            <input
              type="checkbox"
              checked={omit}
              onChange={(e) =>
                setOmitAges((prev) => ({
                  ...prev,
                  [field.fieldKey]: e.target.checked,
                }))
              }
              className="h-3.5 w-3.5 rounded accent-[var(--color-sky-ink)]"
            />
            {field.omitLabel || (isUk ? "Не озвучувати вік" : "Не озвучивать возраст")}
          </label>
        )}
      </div>
    );
  }

  function renderRecipientStep(stepFields: PublicVideoFormField[]) {
    const gf = stepFields.find(
      (f): f is PublicGenderField => f.blockType === "genderField"
    );
    const otherFields = stepFields.filter((f) => f.blockType !== "genderField");

    const rows: React.ReactNode[] = [];
    for (let i = 0; i < otherFields.length; i++) {
      const f = otherFields[i];
      const next = otherFields[i + 1];

      if (f.blockType === "textField" && next?.blockType === "ageStepperField") {
        rows.push(
          <div
            key={`${f.fieldKey}_${next.fieldKey}`}
            className="grid items-start gap-3.5 sm:grid-cols-[1.35fr_0.65fr]"
          >
            {renderTextField(f)}
            {renderAgeField(next)}
          </div>
        );
        i += 1;
        continue;
      }

      if (f.blockType === "textField") rows.push(renderTextField(f));
      else if (f.blockType === "ageStepperField") rows.push(renderAgeField(f));
    }

    return (
      <div className="space-y-5">
        {/* Voice language — sleek pure text switcher, zero visuals */}
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-[var(--color-ink)]">
            {isUk ? "Мова озвучки" : "Язык озвучки"}
          </label>
          <div className="grid grid-cols-2 gap-1.5 rounded-[14px] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/75 p-1">
            {(["uk", "ru"] as const).map((code) => {
              const active = videoLang === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => onLangSwitch(code)}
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
        {gf && (
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-[var(--color-ink)]">
              {gf.label}
              {gf.required && (
                <span className="ml-0.5 text-[var(--color-accent)]">*</span>
              )}
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(["boy", "girl"] as const).map((g) => {
                const active = currentGender === g;
                const isGirl = g === "girl";
                const hasErr = errorField === gf.fieldKey;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setFieldValue(gf.fieldKey, g)}
                    aria-pressed={active}
                    className={`relative flex h-15 items-center justify-center gap-3 rounded-[16px] border px-4 transition duration-200 ${
                      active
                        ? isGirl
                          ? "border-[var(--color-accent)] bg-[var(--color-accent-soft)]/85 ring-1 ring-[var(--color-accent)]/20 shadow-xs"
                          : "border-[var(--color-sky-ink)] bg-[var(--color-sky-bg)] ring-1 ring-[var(--color-sky-ink)]/20 shadow-xs"
                        : hasErr
                        ? "border-rose-400 bg-rose-50/75"
                        : "border-[var(--color-rule)] bg-[var(--color-surface)] shadow-[0_2px_8px_-6px_rgba(36,29,24,0.16)] hover:-translate-y-0.5 hover:border-[var(--color-sky-border)]"
                    }`}
                  >
                    <GenderIconBadge gender={g} active={active} />
                    <span className="font-display text-base font-extrabold text-[var(--color-ink)]">
                      {g === "boy"
                        ? gf.boyLabel || (isUk ? "Хлопчик" : "Мальчик")
                        : gf.girlLabel || (isUk ? "Дівчинка" : "Девочка")}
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
        )}

        {/* Name + Age */}
        {rows}
      </div>
    );
  }

  function renderPraiseField(field: PublicPraisePresetsField) {
    const val = fields[field.fieldKey] || "";
    const choice = praiseChoices[field.fieldKey] || "";
    const isEditing = Boolean(editingPraise[field.fieldKey]) || choice === "custom";
    const len = val.trim().length;
    const optimal = len >= field.optimalMin && len <= field.optimalMax;
    const valid = len >= field.minLength && len <= field.maxLength;
    const hasErr = errorField === field.fieldKey;

    const rawSpokenPreview = interpolateVideoText(
      field.spokenPreviewTemplate || "{agePrefix} {achievement}…",
      {
        ...computedVars,
        [field.fieldKey]: val.trim() || "…",
        achievement: val.trim() || "…",
      }
    );
    const spokenPreview = rawSpokenPreview.replace(/…{2,}/g, "…");

    return (
      <div key={field.fieldKey} className="space-y-4">
        {/* Compact 3x2 visual tile grid (clean illustration + short title only) */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {field.presets.map((opt) => {
            const active = choice === opt.presetId;
            return (
              <button
                key={opt.presetId}
                type="button"
                onClick={() => {
                  setPraiseChoices((prev) => ({ ...prev, [field.fieldKey]: opt.presetId }));
                  setEditingPraise((prev) => ({ ...prev, [field.fieldKey]: false }));
                  setTouchedCustom((prev) => ({ ...prev, [field.fieldKey]: false }));
                  setFieldValue(
                    field.fieldKey,
                    currentGender === "girl" ? opt.phraseGirl : opt.phraseBoy
                  );
                }}
                aria-pressed={active}
                className={`relative flex flex-col items-center gap-2.5 rounded-[18px] border px-3 py-4 text-center transition duration-200 ${
                  active
                    ? "border-[var(--color-sky-ink)] bg-[var(--color-sky-bg)] ring-1 ring-[var(--color-sky-ink)]/20 shadow-[0_6px_18px_-12px_rgba(36,103,148,0.35)]"
                    : "border-[var(--color-rule)] bg-[var(--color-surface)] shadow-[0_2px_8px_-6px_rgba(36,29,24,0.14)] hover:-translate-y-0.5 hover:border-[var(--color-sky-border)]"
                }`}
              >
                <TactilePraiseVisual icon={opt.icon} className="h-11 w-11" />
                <span className="text-[13px] font-bold leading-snug text-[var(--color-ink)]">
                  {opt.title}
                </span>
                {active && (
                  <span className="absolute right-2.5 top-2.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[var(--color-sky-ink)] text-[var(--color-surface)]">
                    <Check className="h-3 w-3 stroke-[2.8]" />
                  </span>
                )}
              </button>
            );
          })}

          {field.allowCustom && (
            <button
              type="button"
              onClick={() => {
                setPraiseChoices((prev) => ({ ...prev, [field.fieldKey]: "custom" }));
                setEditingPraise((prev) => ({ ...prev, [field.fieldKey]: true }));
              }}
              aria-pressed={choice === "custom"}
              className={`relative flex flex-col items-center gap-2.5 rounded-[18px] border px-3 py-4 text-center transition duration-200 ${
                choice === "custom"
                  ? "border-[var(--color-sky-ink)] bg-[var(--color-sky-bg)] ring-1 ring-[var(--color-sky-ink)]/20 shadow-[0_6px_18px_-12px_rgba(36,103,148,0.35)]"
                  : "border-dashed border-[var(--color-rule)] bg-[var(--color-surface)]/80 hover:-translate-y-0.5 hover:border-[var(--color-sky-ink)]/60 hover:bg-[var(--color-surface)]"
              }`}
            >
              <TactilePraiseVisual icon="custom" className="h-11 w-11" />
              <span className="text-[13px] font-bold leading-snug text-[var(--color-ink)]">
                {isUk ? "Свій варіант" : "Свой вариант"}
              </span>
              {choice === "custom" && (
                <span className="absolute right-2.5 top-2.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[var(--color-sky-ink)] text-[var(--color-surface)]">
                  <Check className="h-3 w-3 stroke-[2.8]" />
                </span>
              )}
            </button>
          )}
        </div>

        {/* Custom / edit textarea — hidden until user chooses Custom or clicks Edit */}
        {isEditing && field.allowCustom && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--color-ink-2)]">
                {isUk
                  ? `Оптимум ${field.optimalMin}–${field.optimalMax} симв.`
                  : `Оптимум ${field.optimalMin}–${field.optimalMax} симв.`}
              </span>
              <span
                className={`font-mono font-bold tabular-nums ${
                  len === 0
                    ? "text-[var(--color-muted)]"
                    : optimal
                    ? "text-[var(--color-sage-ink)]"
                    : valid
                    ? "text-[var(--color-butter-ink)]"
                    : "text-rose-600"
                }`}
              >
                {len}/{field.maxLength}
              </span>
            </div>
            <textarea
              rows={santa ? 4 : 2}
              maxLength={field.maxLength}
              value={val}
              onChange={(e) => {
                setFieldValue(field.fieldKey, e.target.value);
                setTouchedCustom((prev) => ({ ...prev, [field.fieldKey]: true }));
              }}
              placeholder={
                isUk
                  ? "Наприклад: навчився кататися на велосипеді й допомагаєш мамі"
                  : "Например: научился кататься на велосипеде и помогаешь маме"
              }
              className={`w-full rounded-[14px] border bg-[var(--color-surface)] px-4 py-3 text-[15px] leading-relaxed text-[var(--color-ink)] placeholder:text-[var(--color-muted)]/70 shadow-[0_2px_8px_-6px_rgba(36,29,24,0.14)] transition focus:outline-none focus-visible:outline-none ${
                hasErr
                  ? "border-rose-400 bg-rose-50/70 ring-2 ring-rose-200"
                  : "border-[var(--color-rule)] focus:border-[var(--color-sky-ink)] focus:ring-2 focus:ring-[var(--color-sky-ink)]/15"
              }`}
            />
          </div>
        )}

        {/* Spoken voice preview — appears once a preset or text is present */}
        {field.showSpokenPreview && Boolean(val.trim()) && (
          <div className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--color-sky-border)] bg-[var(--color-sky-bg)]/70 px-4 py-3 text-sm">
            <div className="flex min-w-0 items-start gap-2.5">
              <Volume2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-sky-ink)]" />
              <p className="font-medium leading-relaxed text-[var(--color-ink)]">
                «{spokenPreview}»
              </p>
            </div>
            {field.allowCustom && !isEditing && (
              <button
                type="button"
                onClick={() =>
                  setEditingPraise((prev) => ({ ...prev, [field.fieldKey]: true }))
                }
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--color-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--color-sky-ink)] shadow-2xs transition hover:bg-[var(--color-paper)]"
              >
                <Pencil className="h-3 w-3" />
                {isUk ? "Змінити" : "Изменить"}
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  function renderSelectCardsField(field: PublicSelectCardsField) {
    const val = fields[field.fieldKey] || "";
    const hasErr = errorField === field.fieldKey;

    return (
      <div key={field.fieldKey} className="space-y-3">
        {currentStep.fields.length > 1 && (
          <label className="block text-sm font-semibold text-[var(--color-ink)]">
            {field.label}
            {field.required && (
              <span className="ml-0.5 text-[var(--color-accent)]">*</span>
            )}
          </label>
        )}
        <div
          className={`grid grid-cols-2 gap-3 sm:grid-cols-3 ${
            hasErr ? "rounded-2xl border border-rose-400 bg-rose-50/50 p-2" : ""
          }`}
        >
          {field.options.map((opt) => {
            const spokenVal =
              currentGender === "girl" && opt.spokenGirl
                ? opt.spokenGirl
                : opt.spokenBoy || opt.value;
            const active = val === spokenVal || val === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() =>
                  setFieldValue(field.fieldKey, active && !field.required ? "" : spokenVal)
                }
                className={`relative rounded-[16px] border p-3.5 text-left transition ${
                  active
                    ? "border-[var(--color-sky-ink)] bg-[var(--color-sky-bg)] ring-1 ring-[var(--color-sky-ink)]/15"
                    : "border-[var(--color-rule)] bg-[var(--color-surface)] hover:border-[var(--color-sky-border)]"
                }`}
              >
                <div className="pr-5 text-sm font-bold text-[var(--color-ink)]">
                  {opt.label}
                </div>
                {opt.desc && (
                  <div className="mt-0.5 text-xs text-[var(--color-ink-2)]">{opt.desc}</div>
                )}
                {active && (
                  <span className="absolute right-2.5 top-2.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[var(--color-sky-ink)] text-[var(--color-surface)]">
                    <Check className="h-3 w-3 stroke-[2.8]" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {field.allowCustom && (
          <input
            value={val}
            onChange={(e) => setFieldValue(field.fieldKey, e.target.value)}
            placeholder={isUk ? "Або впишіть свій варіант…" : "Или впишите свой вариант…"}
            className={`${inputClass} border-[var(--color-rule)] focus:border-[var(--color-sky-ink)]`}
          />
        )}
      </div>
    );
  }

  function renderInteractiveBookUploader(
    field: PublicPhotoUploadField,
    mockup: PublicOverlayMockup,
    preview: { url: string; name: string } | null,
    isUploading: boolean,
    isDragActive: boolean,
    hasPhotoErr: boolean
  ) {
    const captionVal =
      (mockup.captionFieldKey ? fields[mockup.captionFieldKey] : "") ||
      enteredChildName ||
      (isUk ? "Ім'я" : "Имя");

    return (
      <div className="space-y-3">
        <div
          onClick={() => fileInputRefs.current[field.fieldKey]?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragActiveKey(field.fieldKey);
          }}
          onDragLeave={() => setDragActiveKey(null)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActiveKey(null);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) void handlePhotoUpload(field.fieldKey, dropped);
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              fileInputRefs.current[field.fieldKey]?.click();
            }
          }}
          aria-label={isUk ? "Завантажити фото у книгу" : "Загрузить фото в книгу"}
          className={`group relative aspect-video w-full cursor-pointer overflow-hidden rounded-[22px] border-2 bg-[var(--color-paper-2)] shadow-[var(--shadow-card)] transition ${
            hasPhotoErr
              ? "border-rose-400 ring-2 ring-rose-200"
              : isDragActive
              ? "border-[var(--color-sky-ink)] ring-2 ring-[var(--color-sky-ink)]/25"
              : "border-[var(--color-rule)] hover:border-[var(--color-sky-ink)]/60"
          }`}
        >
          <img
            src={mockup.frameUrl}
            alt={isUk ? "Книга добрих справ" : "Книга добрых дел"}
            className="h-full w-full object-cover"
          />

          {/* Interactive Photo Frame right inside the Book */}
          <div
            className="absolute flex flex-col items-center justify-center"
            style={{
              left: `${((mockup.cx - mockup.width / 2) / 1280) * 100}%`,
              top: `${((mockup.cy - mockup.height / 2) / 720) * 100}%`,
              width: `${(mockup.width / 1280) * 100}%`,
              height: `${(mockup.height / 720) * 100}%`,
              transform: mockup.rotation ? `rotate(${mockup.rotation}deg)` : undefined,
            }}
          >
            <div
              className={`flex h-full w-full flex-col items-center justify-center overflow-hidden border-2 shadow-md transition ${
                preview
                  ? mockup.framePreset === "none" ? "border-none shadow-none" : "border-[#91662a]/80 bg-[#ebd4a8]"
                  : "border-dashed border-[#91662a] bg-[#f6e4c1]/95 group-hover:scale-[1.03] group-hover:bg-[#fff6e5]"
              }`}
              style={{
                borderRadius: `${Math.max(5, Math.round((mockup.borderRadius / 244) * 12))}px`,
              }}
            >
              {isUploading ? (
                <Loader2 className="h-6 w-6 animate-spin text-[#6b4423]" />
              ) : preview ? (
                <img
                  src={preview.url}
                  alt={preview.name}
                  className="h-full w-full object-cover object-[50%_35%]"
                />
              ) : (
                <div className="flex flex-col items-center justify-center gap-1 px-1.5 text-center">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-accent)] text-[var(--color-surface)] shadow-xs">
                    <Upload className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-[10px] font-bold leading-tight text-[#5a3b18] sm:text-[11px]">
                    {isUk ? "Додати фото" : "Добавить фото"}
                  </span>
                </div>
              )}
            </div>

            {mockup.captionFieldKey && (
              <div
                className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap font-display font-extrabold drop-shadow-[0_1px_0_rgba(255,255,255,0.5)]"
                style={{
                  top: `calc(100% + ${Math.max(2, Math.round((mockup.captionOffsetY / 720) * 100))}%)`,
                  color: mockup.captionColor || "#442610",
                  fontSize: "clamp(11px, 1.8vw, 16px)",
                }}
              >
                {captionVal}
              </div>
            )}
          </div>
        </div>

        {/* Compact controls bar under the interactive book */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {preview ? (
            <>
              <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-semibold text-[var(--color-sage-ink)]">
                <Check className="h-3.5 w-3.5 shrink-0" />
                <span className="max-w-[220px] truncate">{preview.name}</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRefs.current[field.fieldKey]?.click()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-rule)] bg-[var(--color-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-ink)] transition hover:border-[var(--color-ink-2)]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {isUk ? "Замінити" : "Заменить"}
                </button>
                <button
                  type="button"
                  onClick={() => void handleClearPhoto(field.fieldKey)}
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium text-[var(--color-muted)] transition hover:bg-rose-50 hover:text-rose-700"
                >
                  <X className="h-3.5 w-3.5" />
                  {isUk ? "Прибрати" : "Удалить"}
                </button>
              </div>
            </>
          ) : (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[var(--color-muted)]">
                {isUk
                  ? "Натисніть на рамку в книзі або перетягніть JPG / PNG"
                  : "Нажмите на рамку в книге или перетащите JPG / PNG"}
              </span>
              <button
                type="button"
                onClick={() => fileInputRefs.current[field.fieldKey]?.click()}
                className="btn-secondary px-4 py-2 text-xs"
              >
                <Upload className="h-3.5 w-3.5 text-[var(--color-sky-ink)]" />
                {isUk ? "Обрати файл" : "Выбрать файл"}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  function renderPhotoField(field: PublicPhotoUploadField) {
    const preview = uploadPreviews[field.fieldKey] || null;
    const isUploading = uploadingKey === field.fieldKey;
    const isDragActive = dragActiveKey === field.fieldKey;
    const mockup = field.showOverlayMockup
      ? template.overlayMockups[field.fieldKey]
      : undefined;
    const hasPhotoErr = errorField === field.fieldKey;
    const hasConsentErr = errorField === "consent";

    return (
      <div key={field.fieldKey} className="space-y-4">
        <input
          ref={(el) => {
            fileInputRefs.current[field.fieldKey] = el;
          }}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) =>
            void handlePhotoUpload(field.fieldKey, e.target.files?.[0])
          }
        />

        {mockup ? (
          renderInteractiveBookUploader(
            field,
            mockup,
            preview,
            isUploading,
            isDragActive,
            hasPhotoErr
          )
        ) : (
          <div
            onClick={() => fileInputRefs.current[field.fieldKey]?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragActiveKey(field.fieldKey);
            }}
            onDragLeave={() => setDragActiveKey(null)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActiveKey(null);
              const dropped = e.dataTransfer.files?.[0];
              if (dropped) void handlePhotoUpload(field.fieldKey, dropped);
            }}
            className={`flex cursor-pointer items-center gap-4 rounded-[20px] border-2 border-dashed bg-[var(--color-surface)] p-5 transition ${
              hasPhotoErr
                ? "border-rose-400 bg-rose-50/60"
                : isDragActive
                ? "border-[var(--color-sky-ink)] bg-[var(--color-sky-bg)]/60"
                : "border-[var(--color-sky-border)] hover:border-[var(--color-sky-ink)]"
            }`}
          >
            {preview ? (
              <img
                src={preview.url}
                alt={preview.name}
                className="h-16 w-16 rounded-xl object-cover object-top"
              />
            ) : (
              <TactilePhotoUploadVisual className="h-12 w-12" />
            )}
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-[var(--color-ink)]">
                {preview
                  ? preview.name
                  : isUk
                  ? "Завантажити фото дитини"
                  : "Загрузить фото ребёнка"}
              </div>
              <div className="text-xs text-[var(--color-muted)]">
                {isUk ? "JPG, PNG або WebP" : "JPG, PNG или WebP"}
              </div>
            </div>
          </div>
        )}

        {/* Compact single card for Consent + Privacy */}
        {(field.requireConsent || field.privacyNote) && (
          <div
            className={`space-y-2.5 rounded-[16px] border bg-[var(--color-surface)] p-3.5 transition ${
              hasConsentErr
                ? "border-rose-400 bg-rose-50/70 ring-2 ring-rose-200"
                : "border-[var(--color-rule)]"
            }`}
          >
            {field.requireConsent && (
              <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[var(--color-ink-2)]">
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
                  {field.consentText ||
                    (isUk
                      ? "Підтверджую згоду батьків на тимчасову обробку фото. EXIF видаляється, фото стирається одразу після рендеру."
                      : "Подтверждаю согласие родителей на временную обработку фото. EXIF удаляется, фото стирается сразу после рендера.")}
                </span>
              </label>
            )}

            {field.privacyNote && (
              <div className="flex items-center gap-2 border-t border-[var(--color-rule-2)] pt-2.5 text-[11.5px] text-[var(--color-muted)]">
                <IconPrivacyShield className="h-5 w-5 shrink-0" />
                <span>{field.privacyNote}</span>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => void handleFormSubmit(e)}
      className="mx-auto w-full max-w-[560px] space-y-6"
    >
      {/* Clean Centered Step Progress + Heading directly on warm cream canvas */}
      <header className="space-y-2.5 text-center">
        <WizardProgress
          currentIndex={safeStepIdx}
          total={steps.length}
          label={progressLabel}
          onSelectStep={(idx) => {
            setError(null);
            setErrorField(null);
            setStepIdx(idx);
          }}
        />
        <h1 className="font-display text-[1.75rem] font-extrabold leading-[1.15] tracking-[-0.02em] text-[var(--color-ink)] sm:text-[2.05rem]">
          {stepHeading}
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

      {/* Active Step Body (no heavy outer box!) */}
      <div>
        {currentStep.id === "recipient" && renderRecipientStep(currentStep.fields)}
        {currentStep.id === "story" && (
          <div className="space-y-5">
            {currentStep.fields.map((f) => {
              if (f.blockType === "textField") return renderTextField(f);
              if (f.blockType === "praisePresetsField") return renderPraiseField(f);
              if (f.blockType === "selectCardsField") return renderSelectCardsField(f);
              return null;
            })}
          </div>
        )}
        {currentStep.id === "photo" && (
          <div className="space-y-5">
            {currentStep.fields.map((f) => {
              if (f.blockType === "photoUploadField") return renderPhotoField(f);
              return null;
            })}
          </div>
        )}
      </div>

      {isLastStep && template.parentAdviceText && (
        <aside className="rounded-2xl bg-[var(--color-sky-bg)] p-4 text-sm">
          <strong>{template.parentAdviceTitle}</strong> {template.parentAdviceText}
        </aside>
      )}

      {/* Step Footer Navigation */}
      <div className="space-y-3 pt-1">
        <div
          className={`flex gap-3 ${
            isLastStep ? "flex-col-reverse sm:flex-row sm:items-center" : "items-center"
          }`}
        >
          {safeStepIdx > 0 && (
            <button
              type="button"
              onClick={handlePrevStep}
              disabled={submitting}
              className={`btn-secondary h-[52px] px-5 text-sm disabled:opacity-50 ${
                isLastStep ? "w-full sm:w-auto" : ""
              }`}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{isUk ? "Назад" : "Назад"}</span>
            </button>
          )}

          <button
            type="submit"
            disabled={submitting || Boolean(uploadingKey)}
            className="btn-primary h-[52px] w-full px-6 text-[15px] sm:flex-1 disabled:opacity-55"
          >
            {submitting ? (
              <Loader2 className="h-4.5 w-4.5 animate-spin" />
            ) : isLastStep ? (
              <Sparkles className="h-4.5 w-4.5" />
            ) : null}
            <span>
              {submitting
                ? isUk
                  ? "Створюємо відео…"
                  : "Создаём видео…"
                : isLastStep
                ? isUk
                  ? "Створити безкоштовне прев'ю"
                  : "Создать бесплатное превью"
                : isUk
                ? "Продовжити"
                : "Продолжить"}
            </span>
            {!submitting && <ArrowRight className="h-4.5 w-4.5" />}
          </button>
        </div>

        {isLastStep ? (
          <p className="text-center text-xs text-[var(--color-muted)]">
            {isUk
              ? `Прев'ю безкоштовне · після перегляду чисте HD-відео коштує ${videoPrice} ₴`
              : `Превью бесплатно · после просмотра чистое HD-видео стоит ${videoPrice} ₴`}
          </p>
        ) : (
          safeStepIdx === 0 && (
            <div className="flex justify-center pt-1">
              <Link
                href={backHref}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-muted)] transition hover:text-[var(--color-ink)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>
                  {isUk ? "Повернутися на сторінку послуги" : "Вернуться к странице услуги"}
                </span>
              </Link>
            </div>
          )
        )}
      </div>
    </form>
  );
}

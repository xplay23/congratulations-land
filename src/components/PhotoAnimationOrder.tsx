"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FolderHeart,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  Send,
  Sparkles,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { PriceTicket } from "@/components/PriceTicket";
import { ReceiptDownload } from "@/components/ReceiptDownload";
import {
  IconLivingPhoto,
  IconPrivacyShield,
  IconStepReceive,
} from "@/components/TactileIcons";
import {
  TactileMotionVisual,
  TactilePhotoUploadVisual,
  WizardProgress,
} from "@/components/FormTactileVisuals";
import type { Lang } from "@/lib/types";

const t = (lang: Lang, ru: string, uk: string) => (lang === "uk" ? uk : ru);

const errors = (lang: Lang): Record<string, string> => ({
  verify_email: t(lang, "Войдите по email, чтобы продолжить.", "Увійдіть за електронною поштою, щоб продовжити."),
  active_order: t(lang, "У вас уже есть активный заказ. Откройте его в разделе «Мои заказы».", "У вас уже є активне замовлення. Відкрийте його в розділі «Мої замовлення»."),
  prompt_english_required: t(lang, "Перевод сейчас недоступен. Введите описание на английском или оставьте поле пустым.", "Переклад зараз недоступний. Введіть опис англійською або залиште поле порожнім."),
  invalid_prompt: t(lang, "Измените описание движения.", "Змініть опис руху."),
  invalid_photo: t(lang, "Загрузите JPEG, PNG или WebP до 10 МБ.", "Завантажте JPEG, PNG або WebP до 10 МБ."),
  consent_required: t(lang, "Подтвердите согласие на обработку фото.", "Підтвердіть згоду на обробку фото."),
  limit_reached: t(lang, "Достигнут лимит отказов или истечений. Попробуйте позже.", "Досягнуто ліміту відмов або прострочених замовлень. Спробуйте пізніше."),
  provider_unavailable: t(lang, "Услуга сейчас недоступна.", "Послуга зараз недоступна."),
  invalid_action: t(lang, "Это действие сейчас недоступно.", "Ця дія зараз недоступна."),
  order_not_found: t(lang, "Заказ недоступен.", "Замовлення недоступне."),
  telegram_unavailable: t(lang, "Отправка в Telegram сейчас недоступна.", "Надсилання в Telegram зараз недоступне."),
});

type MotionPresetId = "auto" | "smile" | "hug" | "custom";

function getMotionPresets(lang: Lang): Array<{
  id: MotionPresetId;
  title: string;
  prompt: string;
}> {
  return [
    {
      id: "auto",
      title: t(lang, "Естественно (авто)", "Природно (авто)"),
      prompt: "",
    },
    {
      id: "smile",
      title: t(lang, "Лёгкая улыбка", "Легка усмішка"),
      prompt: t(
        lang,
        "Человек естественно моргает, слегка улыбается и мягко смотрит в камеру",
        "Людина природно кліпає, злегка усміхається і м'яко дивиться в камеру"
      ),
    },
    {
      id: "hug",
      title: t(lang, "Тёплые объятия", "Теплі обійми"),
      prompt: t(
        lang,
        "Люди на фото тепло улыбаются и нежно обнимают друг друга",
        "Люди на фото тепло усміхаються і ніжно обіймають одне одного"
      ),
    },
    {
      id: "custom",
      title: t(lang, "Свой вариант", "Свій варіант"),
      prompt: "",
    },
  ];
}

export function PhotoAnimationForm({
  email,
  price,
  enabled,
  retentionDays,
}: {
  email: string | null;
  price: number;
  enabled: boolean;
  retentionDays: number;
}) {
  const { lang, l, setAssistantContext } = useLanguage();
  const [stepIdx, setStepIdx] = useState<0 | 1>(0);

  const [photo, setPhoto] = useState<File>();
  const [image, setImage] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [motionPreset, setMotionPreset] = useState<MotionPresetId>("auto");
  const [customPrompt, setCustomPrompt] = useState("");
  const [consent, setConsent] = useState(false);

  const [verifiedEmail, setVerifiedEmail] = useState(email);
  const [address, setAddress] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [devCode, setDevCode] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const photoStage = verifiedEmail
    ? photo
      ? "payment"
      : "photo"
    : codeSent
    ? "code"
    : "email";

  useEffect(() => {
    setAssistantContext({ path: "/create/photo-animation", photoStage });
    return () => setAssistantContext(null);
  }, [photoStage, setAssistantContext]);

  useEffect(() => {
    if (!photo) {
      setImage("");
      return;
    }
    const url = URL.createObjectURL(photo);
    setImage(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const presets = getMotionPresets(lang);
  const activePresetObj = presets.find((p) => p.id === motionPreset) ?? presets[0];
  const effectivePrompt =
    motionPreset === "custom" ? customPrompt.trim() : activePresetObj.prompt;

  function handleSelectFile(file: File | undefined) {
    if (!file) return;
    setError("");
    if (file.size > 10 * 1024 * 1024) {
      setError("invalid_photo");
      return;
    }
    setPhoto(file);
  }

  function handleClearPhoto() {
    setPhoto(undefined);
    setImage("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleContinueToStep2() {
    setError("");
    if (!photo) {
      setError("invalid_photo");
      return;
    }
    setStepIdx(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function confirmEmail(verify: boolean) {
    setAuthError("");
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(address.trim()) ||
      (verify && !/^\d{6}$/.test(code.trim()))
    ) {
      setAuthError(
        verify
          ? t(lang, "Введите шестизначный код.", "Введіть шестизначний код.")
          : t(lang, "Введите корректный email.", "Введіть коректну адресу електронної пошти.")
      );
      return;
    }
    setAuthBusy(true);
    try {
      const response = await fetch(`/api/auth/email/${verify ? "verify" : "request"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          verify
            ? { email: address.trim(), code: code.trim() }
            : { email: address.trim(), lang }
        ),
      });
      const data = await response.json();
      if (!response.ok) {
        setAuthError(
          verify
            ? t(
                lang,
                "Код неверный или истёк. Проверьте код или запросите новый.",
                "Код неправильний або прострочений. Перевірте код або запросіть новий."
              )
            : t(
                lang,
                "Письмо не отправилось. Попробуйте ещё раз.",
                "Лист не надіслано. Спробуйте ще раз."
              )
        );
      } else if (verify) {
        setVerifiedEmail(data.email);
        setDevCode("");
      } else {
        setCodeSent(true);
        setDevCode(data.devPreview?.otpCode ?? "");
      }
    } catch {
      setAuthError(
        t(
          lang,
          "Не удалось связаться с сервером. Попробуйте ещё раз.",
          "Не вдалося зв’язатися із сервером. Спробуйте ще раз."
        )
      );
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (stepIdx === 0) {
      handleContinueToStep2();
      return;
    }
    setError("");
    if (!photo) {
      setStepIdx(0);
      setError("invalid_photo");
      return;
    }
    if (!verifiedEmail) {
      setAuthError(
        t(
          lang,
          "Подтвердите email, чтобы перейти к резервированию.",
          "Підтвердьте email, щоб перейти до резервування."
        )
      );
      return;
    }
    if (!consent) {
      setError("consent_required");
      return;
    }

    const data = new FormData();
    data.set("photo", photo);
    data.set("prompt", effectivePrompt);
    data.set("consent", "yes");
    data.set("lang", lang);

    setBusy(true);
    try {
      const response = await fetch("/api/photo-animation", { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "unavailable");
        return;
      }
      window.location.assign(result.paymentUrl ?? result.orderUrl);
    } catch {
      setError("unavailable");
    } finally {
      setBusy(false);
    }
  }

  if (!enabled) {
    return (
      <div className="mx-auto max-w-xl py-16">
        <div className="space-y-4 rounded-[28px] border border-[var(--color-rule)] bg-[var(--color-surface)] p-8 text-center shadow-[var(--shadow-card)]">
          <div className="mx-auto flex justify-center">
            <IconLivingPhoto className="h-14 w-14" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-[var(--color-ink)]">
            {t(lang, "Услуга временно недоступна", "Послуга тимчасово недоступна")}
          </h1>
          <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
            {t(
              lang,
              "Заказ оживления фото сейчас приостановлен. Загляните чуть позже.",
              "Замовлення оживлення фото зараз призупинено. Завітайте трохи згодом."
            )}
          </p>
          <div className="pt-2">
            <Link href={l("/")} className="btn-primary px-6 py-3 text-sm">
              {t(lang, "На главную", "На головну")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const resolvedError = error
    ? errors(lang)[error] ??
      t(lang, "Не удалось создать заказ. Попробуйте снова.", "Не вдалося створити замовлення. Спробуйте ще раз.")
    : "";

  const inputClass =
    "h-12 w-full rounded-[14px] border border-[var(--color-rule)] bg-[var(--color-surface)] px-4 text-[15px] text-[var(--color-ink)] placeholder:text-[var(--color-muted)]/70 shadow-[0_2px_8px_-6px_rgba(36,29,24,0.16)] transition focus:border-[var(--color-sage-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--color-sage-ink)]/15";

  return (
    <div className="mx-auto max-w-[680px] pb-12 pt-4 sm:pt-8">
      <form
        onSubmit={(e) => void handleFormSubmit(e)}
        className="mx-auto w-full max-w-[560px] space-y-6"
      >
        {/* Clean Centered Step Progress + Heading directly on warm cream canvas */}
        <header className="space-y-2.5 text-center">
          <WizardProgress
            currentIndex={stepIdx}
            total={2}
            label={
              stepIdx === 0
                ? t(lang, "Шаг 1 из 2", "Крок 1 з 2")
                : t(lang, "Шаг 2 из 2", "Крок 2 з 2")
            }
            accentClass="bg-[var(--color-sage-ink)]"
            onSelectStep={(idx) => {
              setError("");
              setStepIdx(idx as 0 | 1);
            }}
          />
          <h1 className="font-display text-[1.75rem] font-extrabold leading-[1.15] tracking-[-0.02em] text-[var(--color-ink)] sm:text-[2.05rem]">
            {stepIdx === 0
              ? t(lang, "Загрузите фото для оживления", "Завантажте фото для оживлення")
              : t(lang, "Подтверждение и запуск", "Підтвердження та запуск")}
          </h1>
        </header>

        {resolvedError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{resolvedError}</span>
          </div>
        )}

        {/* Hidden file input persisted across steps */}
        <input
          ref={fileInputRef}
          aria-label={t(lang, "Выбрать фото", "Вибрати фото")}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(event) => handleSelectFile(event.target.files?.[0])}
        />

        {/* ── STEP 1: PHOTO UPLOAD + VISUAL MOTION PRESETS ────────────────── */}
        {stepIdx === 0 && (
          <div className="space-y-6">
            {/* Clean Drag & Drop Photo Zone */}
            {image && photo ? (
              <div className="flex items-center gap-4 rounded-[22px] border border-[var(--color-sage-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-card)]">
                <img
                  src={image}
                  alt={t(lang, "Загруженное фото", "Завантажене фото")}
                  className="h-24 w-24 shrink-0 rounded-2xl border border-[var(--color-rule)] object-cover"
                />
                <div className="min-w-0 flex-1 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--color-sage-ink)]">
                    <Check className="h-4 w-4 shrink-0" />
                    <span className="truncate">{photo.name}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="btn-secondary h-9 px-3.5 text-xs"
                    >
                      <Upload className="h-3.5 w-3.5 text-[var(--color-sage-ink)]" />
                      {t(lang, "Заменить фото", "Замінити фото")}
                    </button>
                    <button
                      type="button"
                      onClick={handleClearPhoto}
                      className="inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-xs font-medium text-[var(--color-muted)] transition hover:bg-rose-50 hover:text-rose-700"
                    >
                      <X className="h-3.5 w-3.5" />
                      {t(lang, "Удалить", "Видалити")}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handleSelectFile(e.dataTransfer.files?.[0]);
                }}
                className={`flex cursor-pointer flex-col items-center justify-center gap-3.5 rounded-[22px] border-2 border-dashed bg-[var(--color-surface)] px-6 py-7 text-center shadow-[0_2px_10px_-6px_rgba(36,29,24,0.14)] transition sm:flex-row sm:text-left ${
                  error === "invalid_photo"
                    ? "border-rose-400 bg-rose-50/60"
                    : dragActive
                    ? "border-[var(--color-sage-ink)] bg-[var(--color-sage-bg)]/60"
                    : "border-[var(--color-sage-border)] hover:border-[var(--color-sage-ink)] hover:bg-[var(--color-sage-bg)]/30"
                }`}
              >
                <TactilePhotoUploadVisual variant="sage" className="h-14 w-14" />
                <div className="space-y-1">
                  <div className="font-display text-base font-extrabold text-[var(--color-ink)]">
                    {t(lang, "Выберите или перетащите фото", "Виберіть або перетягніть фото")}
                  </div>
                  <div className="text-xs text-[var(--color-ink-2)]">
                    {t(lang, "JPEG, PNG или WebP до 10 МБ", "JPEG, PNG або WebP до 10 МБ")}
                  </div>
                </div>
              </div>
            )}

            {/* Visual Motion Preset Selector */}
            <div className="space-y-2.5">
              <label className="block text-sm font-semibold text-[var(--color-ink)]">
                {t(lang, "Как оживить фото?", "Як оживити фото?")}
              </label>

              <div className="grid grid-cols-2 gap-3">
                {presets.map((preset) => {
                  const active = motionPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setMotionPreset(preset.id)}
                      aria-pressed={active}
                      className={`relative flex flex-col items-center gap-2.5 rounded-[18px] border px-3 py-4 text-center transition duration-200 ${
                        active
                          ? "border-[var(--color-sage-ink)] bg-[var(--color-sage-bg)] ring-1 ring-[var(--color-sage-ink)]/20 shadow-[0_6px_18px_-12px_rgba(35,107,75,0.35)]"
                          : preset.id === "custom"
                          ? "border-dashed border-[var(--color-rule)] bg-[var(--color-surface)]/80 hover:-translate-y-0.5 hover:border-[var(--color-sage-ink)]/55 hover:bg-[var(--color-surface)]"
                          : "border-[var(--color-rule)] bg-[var(--color-surface)] shadow-[0_2px_8px_-6px_rgba(36,29,24,0.14)] hover:-translate-y-0.5 hover:border-[var(--color-sage-border)]"
                      }`}
                    >
                      <TactileMotionVisual kind={preset.id} className="h-11 w-11" />
                      <span className="text-[13px] font-bold leading-snug text-[var(--color-ink)]">
                        {preset.title}
                      </span>
                      {active && (
                        <span className="absolute right-2.5 top-2.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[var(--color-sage-ink)] text-[var(--color-surface)]">
                          <Check className="h-3 w-3 stroke-[2.8]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {motionPreset === "custom" && (
                <div className="pt-1">
                  <textarea
                    rows={2}
                    maxLength={400}
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder={t(
                      lang,
                      "Например: человек моргает, слегка улыбается и кивает",
                      "Наприклад: людина кліпає, злегка усміхається й киває"
                    )}
                    className="w-full rounded-[14px] border border-[var(--color-rule)] bg-[var(--color-surface)] px-4 py-3 text-[15px] leading-relaxed text-[var(--color-ink)] placeholder:text-[var(--color-muted)]/70 shadow-[0_2px_8px_-6px_rgba(36,29,24,0.14)] transition focus:border-[var(--color-sage-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--color-sage-ink)]/15"
                  />
                </div>
              )}
            </div>

            <div className="space-y-3 pt-1">
              <button
                type="submit"
                className="btn-primary h-[52px] w-full px-6 text-[15px]"
              >
                <span>{t(lang, "Продолжить", "Продовжити")}</span>
                <ArrowRight className="h-4.5 w-4.5" />
              </button>

              <div className="flex justify-center pt-1">
                <Link
                  href={l("/ozhyvyty-foto")}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-muted)] transition hover:text-[var(--color-ink)]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>
                    {t(lang, "Вернуться к странице услуги", "Повернутися на сторінку послуги")}
                  </span>
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 2: EMAIL VERIFICATION + CONSENT + MONO HOLD ────────────── */}
        {stepIdx === 1 && (
          <div className="space-y-4">
            {/* Compact selected photo + motion summary */}
            {image && (
              <div className="flex items-center justify-between gap-3 rounded-[18px] border border-[var(--color-rule)] bg-[var(--color-surface)] p-3 shadow-2xs">
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={image}
                    alt={t(lang, "Выбранное фото", "Вибране фото")}
                    className="h-12 w-12 shrink-0 rounded-xl border border-[var(--color-rule)] object-cover"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-[var(--color-ink)]">
                      {photo?.name}
                    </div>
                    <div className="truncate text-xs text-[var(--color-ink-2)]">
                      {motionPreset === "custom" && customPrompt.trim()
                        ? customPrompt.trim()
                        : activePresetObj.title}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStepIdx(0)}
                  className="shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold text-[var(--color-sage-ink)] transition hover:bg-[var(--color-sage-bg)]"
                >
                  {t(lang, "Изменить", "Змінити")}
                </button>
              </div>
            )}

            {/* Email Verification Block */}
            <div className="space-y-3 rounded-[20px] border border-[var(--color-rule)] bg-[var(--color-surface)] p-4.5 shadow-[0_2px_10px_-6px_rgba(36,29,24,0.12)]">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-bold text-[var(--color-ink)]">
                  <Mail className="h-4 w-4 text-[var(--color-sage-ink)]" />
                  {t(lang, "Email для ссылки на ролик", "Email для посилання на ролик")}
                </span>
                {verifiedEmail && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-sage-bg)] px-2.5 py-0.5 text-xs font-bold text-[var(--color-sage-ink)]">
                    <Check className="h-3.5 w-3.5" />
                    {t(lang, "Подтверждён", "Підтверджено")}
                  </span>
                )}
              </div>

              {verifiedEmail ? (
                <p className="text-sm font-medium text-[var(--color-ink-2)]">
                  {verifiedEmail}
                </p>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs leading-relaxed text-[var(--color-ink-2)]">
                    {t(
                      lang,
                      "Подтвердите почту кодом из письма прямо здесь — загруженное фото сохранится.",
                      "Підтвердьте пошту кодом із листа прямо тут — завантажене фото збережеться."
                    )}
                  </p>

                  <input
                    aria-label="Email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@example.com"
                    value={address}
                    readOnly={codeSent}
                    onChange={(event) => setAddress(event.target.value)}
                    className={`${inputClass} ${codeSent ? "opacity-70" : ""}`}
                  />

                  {codeSent && (
                    <div className="space-y-2">
                      <input
                        aria-label={t(lang, "Код из письма", "Код із листа")}
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        placeholder={t(lang, "6-значный код", "6-значний код")}
                        value={code}
                        onChange={(event) => setCode(event.target.value)}
                        className={`${inputClass} text-center font-mono text-lg font-bold tracking-[0.3em]`}
                      />
                      {devCode && (
                        <p className="rounded-xl bg-[var(--color-sage-bg)] px-3 py-2 text-xs font-semibold text-[var(--color-sage-ink)]">
                          {t(lang, "Код для локального теста: ", "Код для локального тесту: ")}
                          <span className="font-mono text-sm">{devCode}</span>
                        </p>
                      )}
                    </div>
                  )}

                  {authError && (
                    <p role="alert" className="text-xs font-medium text-rose-700">
                      {authError}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void confirmEmail(codeSent)}
                      className="btn-secondary h-10 px-4 text-xs"
                    >
                      {authBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : codeSent ? (
                        <KeyRound className="h-3.5 w-3.5 text-[var(--color-sage-ink)]" />
                      ) : (
                        <Mail className="h-3.5 w-3.5 text-[var(--color-sage-ink)]" />
                      )}
                      {codeSent
                        ? t(lang, "Подтвердить код", "Підтвердити код")
                        : t(lang, "Получить код", "Отримати код")}
                    </button>

                    {codeSent && (
                      <button
                        type="button"
                        disabled={authBusy}
                        onClick={() => {
                          setCodeSent(false);
                          setCode("");
                          setAuthError("");
                          setDevCode("");
                        }}
                        className="rounded-full px-3 py-2 text-xs font-medium text-[var(--color-muted)] transition hover:text-[var(--color-ink)]"
                      >
                        {t(lang, "Изменить email", "Змінити email")}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Parental / Photo Rights Consent */}
            <div
              className={`space-y-2.5 rounded-[18px] border bg-[var(--color-surface)] p-4 transition ${
                error === "consent_required"
                  ? "border-rose-400 bg-rose-50/70 ring-2 ring-rose-200"
                  : "border-[var(--color-rule)]"
              }`}
            >
              <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[var(--color-ink-2)]">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => {
                    setConsent(e.target.checked);
                    if (error === "consent_required") setError("");
                  }}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[var(--color-accent)]"
                />
                <span>
                  {t(
                    lang,
                    "Я имею право использовать это фото и разрешаю передать его сервису генерации. Если на фото ребёнок — у меня есть согласие его законного представителя.",
                    "Я маю право використовувати це фото й дозволяю передати його сервісу генерації. Якщо на фото дитина — я маю згоду її законного представника."
                  )}
                </span>
              </label>

              <div className="flex items-center justify-between gap-2 border-t border-[var(--color-rule-2)] pt-2.5 text-[11.5px] text-[var(--color-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <IconPrivacyShield className="h-4.5 w-4.5 shrink-0" />
                  {t(lang, `Хранение после оплаты: ${retentionDays} дн.`, `Зберігання після оплати: ${retentionDays} дн.`)}
                </span>
                <Link
                  href={l("/konfidentsiynist")}
                  className="font-medium underline decoration-[var(--color-rule)] underline-offset-4 transition hover:text-[var(--color-ink)]"
                >
                  {t(lang, "Как обрабатываем фото", "Як обробляємо фото")}
                </Link>
              </div>
            </div>

            {/* Clear Hold Explanation + Sage PriceTicket */}
            <div className="space-y-3 rounded-[20px] border border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] p-4.5">
              <PriceTicket
                variant="sage"
                cutoutBgClass="bg-[var(--color-sage-bg)]"
                price={`${price} ₴`}
                details={
                  <div className="space-y-0.5">
                    <div className="font-semibold text-[var(--color-ink)]">
                      {t(lang, "Временный резерв", "Тимчасовий резерв")}
                    </div>
                    <div className="text-[var(--color-muted)]">
                      {t(lang, "1 бесплатный повтор", "1 безкоштовний повтор")}
                    </div>
                  </div>
                }
              />
              <p className="text-xs leading-relaxed text-[var(--color-ink-2)]">
                {t(
                  lang,
                  `Деньги не списываются сразу — банк временно зарезервирует ${price} ₴. Списание произойдёт только после того, как вы посмотрите превью и подтвердите ролик. При отказе резерв снимается автоматически.`,
                  `Гроші не списуються одразу — банк тимчасово зарезервує ${price} ₴. Списання відбудеться лише після того, як ви переглянете прев’ю та підтвердите ролик. У разі відмови резерв знімається автоматично.`
                )}
              </p>
            </div>

            {/* Step 2 Navigation */}
            <div className="space-y-3 pt-1">
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setError("");
                    setStepIdx(0);
                  }}
                  className="btn-secondary h-[52px] w-full px-5 text-sm sm:w-auto disabled:opacity-50"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>{t(lang, "Назад", "Назад")}</span>
                </button>

                <button
                  type="submit"
                  disabled={busy || !verifiedEmail}
                  className="btn-primary h-[52px] w-full px-6 text-[15px] sm:flex-1 disabled:opacity-55"
                >
                  {busy ? (
                    <Loader2 className="h-4.5 w-4.5 animate-spin" />
                  ) : (
                    <CreditCard className="h-4.5 w-4.5" />
                  )}
                  <span>
                    {busy
                      ? t(lang, "Открываем страницу mono…", "Відкриваємо сторінку mono…")
                      : t(lang, "Перейти к резерву на mono", "Перейти до резерву на mono")}
                  </span>
                  {!busy && <ArrowRight className="h-4.5 w-4.5" />}
                </button>
              </div>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}

interface Review {
  state: string;
  price: number;
  deadline?: number;
  retention?: number;
  resolution: "720p" | "1080p";
  generationStartedAt?: number;
  sandbox?: boolean;
  paymentUrl?: string;
  ready: number[];
  retries: number;
  selected?: number;
  purged?: boolean;
  reason?: string;
  error?: string;
  telegramDelivered?: boolean;
}
const statuses = (lang: Lang): Record<string, string> => ({
  checkout: t(lang, "Создаём счёт…", "Створюємо рахунок…"),
  hold: t(lang, "Подтвердите резервирование на странице mono. После подтверждения мы начнём готовить ролик.", "Підтвердьте резервування на сторінці mono. Після підтвердження ми почнемо готувати ролик."),
  queued: t(lang, "Ролик в очереди.", "Ролик у черзі."),
  submitting: t(lang, "Готовим фото. Скоро начнём создание ролика.", "Готуємо фото до створення ролика."),
  rendering: t(lang, "Генерируем ролик.", "Створюємо ролик."),
  preview: t(lang, "Выберите ролик, который хотите получить.", "Виберіть ролик, який хочете отримати."),
  capturing: t(lang, "Ждём подтверждения списания.", "Чекаємо на підтвердження списання."),
  cancelling: t(lang, "Отменяем заказ и проверяем снятие блокировки.", "Скасовуємо замовлення й перевіряємо зняття резерву."),
  paid: t(lang, "Ролик оплачен.", "Ролик оплачено."),
  closed: t(lang, "Заказ закрыт.", "Замовлення закрито."),
});

function closedMessage(order: Review, lang: Lang): { title: string; text: string } {
  switch (order.reason) {
    case "payment_verification": return { title: t(lang, "Подтверждение оплаты не завершено", "Підтвердження оплати не завершено"), text: t(lang, "Банк сообщил, что проверка 3‑D Secure не пройдена. Сумма не списана. Оформите заказ заново и подтвердите оплату в приложении банка или по коду из SMS.", "Банк повідомив, що перевірка 3‑D Secure не пройдена. Суму не списано. Оформіть нове замовлення й підтвердьте операцію в застосунку банку або кодом із SMS.") };
    case "payment_failed": return { title: t(lang, "Оплата не прошла", "Оплата не пройшла"), text: t(lang, "Банк не подтвердил оплату. Проверьте, разрешены ли интернет-платежи по карте и достаточно ли средств, или выберите другую карту. Затем оформите заказ заново.", "Банк не підтвердив оплату. Перевірте, чи дозволені онлайн-платежі та чи достатньо коштів, або виберіть іншу картку. Потім оформіть нове замовлення.") };
    case "payment_expired": return { title: t(lang, "Срок оплаты истёк", "Строк оплати сплив"), text: t(lang, "Банк не получил подтверждение вовремя. Оформите заказ заново и завершите оплату на странице mono.", "Банк не отримав підтвердження вчасно. Оформіть нове замовлення та підтвердьте операцію на сторінці mono.") };
    case "payment_reversed": return { title: t(lang, "Оплата отменена", "Оплату скасовано"), text: t(lang, "Банк отменил операцию. Если хотите получить ролик, оформите новый заказ и завершите оплату.", "Банк скасував операцію. Якщо хочете отримати ролик, оформіть нове замовлення.") };
    case "refused": return { title: t(lang, "Вы отказались от ролика", "Ви відмовилися від ролика"), text: t(lang, "Заказ отменён, резерв снят, ролики удалены. Если хотите попробовать с другим фото или описанием, оформите новый заказ.", "Замовлення скасовано, резерв знято, ролики видалено. Щоб спробувати з іншим фото чи описом, оформіть нове замовлення.") };
    case "expired": return { title: t(lang, "Время на выбор ролика истекло", "Час на вибір ролика сплив"), text: t(lang, "Резерв снят, неоплаченные ролики удалены. Чтобы получить новый ролик, оформите заказ заново.", "Резерв знято, неоплачені ролики видалено. Щоб отримати новий ролик, оформіть нове замовлення.") };
    case "cancelled": return { title: t(lang, "Заказ отменён", "Замовлення скасовано"), text: t(lang, "Мы отменили заказ. Если банк резервировал сумму, резерв снят. Вы можете оформить новый заказ.", "Ми скасували замовлення. Якщо банк резервував суму, резерв знято. Ви можете оформити нове замовлення.") };
    default:
      return order.error
        ? { title: t(lang, "Не удалось оживить фото", "Не вдалося оживити фото"), text: t(lang, "Генерация завершилась ошибкой, заказ отменён. Попробуйте ещё раз с простым описанием движения или другим фото.", "Під час створення ролика сталася помилка, замовлення скасовано. Спробуйте ще раз із простим описом руху або іншим фото.") }
        : { title: t(lang, "Заказ завершился с ошибкой", "Під час замовлення сталася помилка"), text: t(lang, "Завершить заказ не удалось. Попробуйте оформить его заново. Если ошибка повторится, обратитесь в поддержку.", "Не вдалося завершити замовлення. Спробуйте оформити його знову. Якщо помилка повториться, зверніться до підтримки.") };
  }
}

function kyivDeadline(at: number, lang: Lang) {
  return new Intl.DateTimeFormat(lang === "uk" ? "uk-UA" : "ru-RU", {
    dateStyle: "long", timeStyle: "short", timeZone: "Europe/Kyiv",
  }).format(at);
}

function GenerationProgress({ startedAt, repeat }: { startedAt?: number; repeat: boolean }) {
  const { lang } = useLanguage();
  const [clock, setClock] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, (clock - (startedAt ?? clock)) / 1000);
  const percent = Math.min(94, 5 + Math.round(seconds * 0.85));

  const checklist = [
    {
      label: t(lang, "Подготавливаем исходное фото", "Готуємо вихідне фото"),
      threshold: 25,
    },
    {
      label: repeat
        ? t(lang, "Генерируем новый вариант движения", "Створюємо новий варіант руху")
        : t(lang, "Оживляем портрет и движение", "Оживлюємо портрет і рух"),
      threshold: 78,
    },
    {
      label: t(lang, "Готовим превью для просмотра", "Готуємо прев’ю для перегляду"),
      threshold: 95,
    },
  ];
  const activeIdxRaw = checklist.findIndex((c) => percent < c.threshold);
  const activeIdx = activeIdxRaw === -1 ? checklist.length - 1 : activeIdxRaw;

  return (
    <div className="space-y-5 rounded-[26px] border border-[var(--color-rule)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-card)] sm:p-7">
      <div className="space-y-2.5" aria-live="polite">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="font-semibold text-[var(--color-ink)]">
            {seconds >= 120
              ? t(
                  lang,
                  "Генерация занимает чуть больше времени — ролик появится здесь автоматически.",
                  "Створення ролика триває трохи довше — він з’явиться тут автоматично."
                )
              : repeat
              ? t(lang, "Готовим новый вариант…", "Готуємо новий варіант…")
              : t(lang, "Оживляем ваше фото…", "Оживлюємо ваше фото…")}
          </span>
          <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-[var(--color-sage-ink)]">
            {percent}%
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-paper-2)]">
          <div
            className="h-full rounded-full bg-[var(--color-sage-ink)] transition-all duration-700 ease-out"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <ul className="space-y-3 border-t border-[var(--color-rule-2)] pt-4">
        {checklist.map((item, idx) => {
          const isDone = idx < activeIdx;
          const isCurrent = idx === activeIdx;
          return (
            <li key={idx} className="flex items-center gap-3 text-sm">
              {isDone ? (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-sage-bg)] text-[var(--color-sage-ink)]">
                  <Check className="h-3.5 w-3.5 stroke-[2.6]" />
                </span>
              ) : isCurrent ? (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-sage-bg)] text-[var(--color-sage-ink)]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                </span>
              ) : (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--color-rule)] bg-[var(--color-paper)]/60">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-rule)]" />
                </span>
              )}
              <span
                className={
                  isDone
                    ? "font-medium text-[var(--color-ink-2)]"
                    : isCurrent
                    ? "font-semibold text-[var(--color-ink)]"
                    : "text-[var(--color-muted)]"
                }
              >
                {item.label}
              </span>
            </li>
          );
        })}
      </ul>

      <p className="text-xs text-[var(--color-muted)]">
        {t(
          lang,
          "Прогресс оценивается по времени ожидания · страницу можно не обновлять.",
          "Прогрес оцінюється за часом очікування · сторінку можна не оновлювати."
        )}
      </p>
    </div>
  );
}

export function PhotoAnimationReview({ id }: { id: string }) {
  const { lang, l } = useLanguage();
  const [order, setOrder] = useState<Review>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [startingRetryAt, setStartingRetryAt] = useState<number>();
  const [prompt, setPrompt] = useState("");
  const [telegramUrl, setTelegramUrl] = useState("");
  const endpoint = `/api/photo-animation/${id}`;

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      let again = true;
      try {
        const response = await fetch(endpoint, { cache: "no-store", signal: controller.signal });
        const data = await response.json();
        if (response.ok) {
          setOrder(data);
          again = !["paid", "closed"].includes(data.state) || Boolean(telegramUrl && !data.telegramDelivered);
        } else {
          setError(data.error);
          again = response.status >= 500;
        }
      } catch {
        if (!controller.signal.aborted) setError("unavailable");
      }
      if (again && !controller.signal.aborted) timer = setTimeout(poll, 3500);
    }
    void poll();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [endpoint, telegramUrl]);

  async function act(action: string, index?: number) {
    if (action === "retry") setStartingRetryAt(Date.now());
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, index, prompt: action === "retry" && prompt.trim() ? prompt : undefined }),
      });
      const data = await response.json();
      if (!response.ok) { setError(data.error); return; }
      if (data.telegramUrl) setTelegramUrl(data.telegramUrl);
      else setOrder(data);
    } catch {
      setError("unavailable");
    } finally {
      if (action === "retry") setStartingRetryAt(undefined);
      setBusy(false);
    }
  }

  function confirmCancel() {
    if (
      window.confirm(
        t(
          lang,
          "Отменить заказ и разблокировать сумму?",
          "Скасувати замовлення та зняти резерв?"
        )
      )
    ) {
      void act("cancel");
    }
  }

  const resolvedError = error
    ? errors(lang)[error] ??
      t(lang, "Произошёл сбой. Попробуйте снова.", "Сталася помилка. Спробуйте ще раз.")
    : "";

  /* ── Loading ─────────────────────────────────────────────────────────── */
  if (!order && !error) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
        <Loader2 className="h-7 w-7 animate-spin text-[var(--color-sage-ink)]" />
        <span className="text-sm font-medium text-[var(--color-ink-2)]">
          {t(lang, "Загружаем заказ…", "Завантажуємо замовлення…")}
        </span>
      </div>
    );
  }

  /* ── Error without loaded order (e.g. verify_email / not found) ──────── */
  if (!order && error) {
    return (
      <div className="mx-auto max-w-[500px] py-14">
        <div className="space-y-4 rounded-[28px] border border-[var(--color-rule)] bg-[var(--color-surface)] p-7 text-center shadow-[var(--shadow-card)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-extrabold text-[var(--color-ink)]">
            {error === "verify_email"
              ? t(lang, "Нужно войти по email", "Потрібно увійти за email")
              : t(lang, "Не удалось открыть заказ", "Не вдалося відкрити замовлення")}
          </h1>
          <p className="text-sm text-[var(--color-ink-2)]">{resolvedError}</p>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            {error === "verify_email" ? (
              <Link className="btn-primary px-6 py-3 text-sm" href={l("/my-orders")}>
                {t(lang, "Войти по email", "Увійти за email")}
              </Link>
            ) : (
              <Link className="btn-primary px-6 py-3 text-sm" href={l("/my-orders")}>
                {t(lang, "Мои заказы", "Мої замовлення")}
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!order) return null;

  const generating = Boolean(
    startingRetryAt || ["queued", "submitting", "rendering"].includes(order.state)
  );
  const reviewing = order.state === "preview" && !generating;
  const allowDecision = reviewing && Date.now() < (order.deadline ?? 0);
  const closed = order.state === "closed" ? closedMessage(order, lang) : null;
  const paid = order.state === "paid";
  const downloadable =
    paid &&
    !order.purged &&
    Boolean(order.selected && order.retention && Date.now() < order.retention);
  const canCancel = ["hold", "queued", "rendering", "submitting", "preview"].includes(
    order.state
  );
  const priceUah = Math.round(order.price / 100);
  const shortId = id.length > 22 ? `${id.slice(0, 14)}…` : id;

  /* ── STATE: CLOSED / CANCELLED / FAILED ─────────────────────────────── */
  if (closed) {
    return (
      <div className="mx-auto max-w-[540px] space-y-5 pb-16 pt-8">
        <div className="space-y-5 rounded-[28px] border border-[var(--color-rule)] bg-[var(--color-surface)] p-7 shadow-[var(--shadow-card)] sm:p-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-paper-2)] text-[var(--color-ink-2)]">
            <XCircle className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-extrabold text-[var(--color-ink)]">
              {closed.title}
            </h1>
            <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
              {closed.text}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              className="btn-primary h-12 px-6 text-sm"
              href={l("/create/photo-animation")}
            >
              <RefreshCw className="h-4 w-4" />
              {t(lang, "Оформить новый заказ", "Оформити нове замовлення")}
            </Link>
            <Link className="btn-secondary h-12 px-5 text-sm" href={l("/my-orders")}>
              <FolderHeart className="h-4 w-4 text-[var(--color-sage-ink)]" />
              {t(lang, "Мои заказы", "Мої замовлення")}
            </Link>
          </div>
        </div>
        <p className="text-center font-mono text-[11px] text-[var(--color-muted)]">
          #{shortId}
        </p>
      </div>
    );
  }

  /* ── STATE: GENERATING ──────────────────────────────────────────────── */
  if (generating) {
    return (
      <div className="mx-auto max-w-[540px] space-y-6 pb-16 pt-6 sm:pt-10">
        <header className="space-y-3 text-center">
          <div className="relative mx-auto inline-flex items-center justify-center">
            <span
              aria-hidden="true"
              className="absolute -inset-2.5 animate-pulse rounded-[26px] bg-[var(--color-sage-bg)]"
            />
            <span className="relative">
              <IconLivingPhoto className="h-14 w-14" />
            </span>
          </div>
          <h1 className="font-display text-2xl font-extrabold leading-tight text-[var(--color-ink)] sm:text-[1.95rem]">
            {order.ready.length > 0
              ? t(lang, "Готовим новый вариант", "Готуємо новий варіант")
              : t(lang, "Оживляем ваше фото", "Оживлюємо ваше фото")}
          </h1>
        </header>

        {resolvedError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{resolvedError}</span>
          </div>
        )}

        <GenerationProgress
          startedAt={startingRetryAt ?? order.generationStartedAt}
          repeat={order.ready.length > 0}
        />

        <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-[var(--color-muted)]">
          {canCancel && (
            <button
              type="button"
              disabled={busy}
              onClick={confirmCancel}
              className="font-medium underline decoration-[var(--color-rule)] underline-offset-4 transition hover:text-rose-700"
            >
              {t(lang, "Отменить заказ", "Скасувати замовлення")}
            </button>
          )}
          <Link
            href={l("/my-orders")}
            className="font-medium underline decoration-[var(--color-rule)] underline-offset-4 transition hover:text-[var(--color-ink)]"
          >
            {t(lang, "Мои заказы", "Мої замовлення")}
          </Link>
        </div>
      </div>
    );
  }

  /* ── STATE: CHECKOUT / HOLD / CAPTURING / CANCELLING ────────────────── */
  if (!reviewing && !paid) {
    return (
      <div className="mx-auto max-w-[540px] space-y-6 pb-16 pt-6 sm:pt-10">
        <header className="space-y-3 text-center">
          <div className="mx-auto flex justify-center">
            <IconLivingPhoto className="h-14 w-14" />
          </div>
          <h1 className="font-display text-2xl font-extrabold leading-tight text-[var(--color-ink)] sm:text-[1.95rem]">
            {order.state === "hold"
              ? t(lang, "Подтвердите резервирование", "Підтвердіть резервування")
              : order.state === "capturing"
              ? t(lang, "Подтверждаем оплату", "Підтверджуємо оплату")
              : order.state === "cancelling"
              ? t(lang, "Отменяем заказ", "Скасовуємо замовлення")
              : t(lang, "Оживление фото", "Оживлення фото")}
          </h1>
        </header>

        {resolvedError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{resolvedError}</span>
          </div>
        )}

        <div className="space-y-5 rounded-[26px] border border-[var(--color-rule)] bg-[var(--color-surface)] p-6 text-center shadow-[var(--shadow-card)] sm:p-7">
          {order.state !== "hold" && (
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-[var(--color-sage-ink)]" />
          )}
          <p className="text-sm leading-relaxed text-[var(--color-ink-2)]" aria-live="polite">
            {statuses(lang)[order.state]}
          </p>

          {order.state === "hold" && (
            <div className="flex flex-col items-center gap-3 pt-1">
              {order.sandbox ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void act("sandbox")}
                  className="btn-primary h-[50px] w-full px-6 text-[15px] disabled:opacity-55"
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  {t(lang, "Подтвердить тестовую оплату", "Підтвердити тестову оплату")}
                </button>
              ) : (
                order.paymentUrl && (
                  <a
                    href={order.paymentUrl}
                    className="btn-primary h-[50px] w-full px-6 text-[15px]"
                  >
                    <CreditCard className="h-4.5 w-4.5" />
                    <span>{t(lang, "Перейти на страницу mono", "Перейти на сторінку mono")}</span>
                    <ArrowRight className="h-4 w-4" />
                  </a>
                )
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-4 border-t border-[var(--color-rule-2)] pt-4 text-xs text-[var(--color-muted)]">
            {canCancel && (
              <button
                type="button"
                disabled={busy}
                onClick={confirmCancel}
                className="font-medium underline decoration-[var(--color-rule)] underline-offset-4 transition hover:text-rose-700"
              >
                {t(lang, "Отменить заказ", "Скасувати замовлення")}
              </button>
            )}
            <Link
              href={l("/my-orders")}
              className="font-medium underline decoration-[var(--color-rule)] underline-offset-4 transition hover:text-[var(--color-ink)]"
            >
              {t(lang, "Мои заказы", "Мої замовлення")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  /* ── STATE: PREVIEW & DECISION ──────────────────────────────────────── */
  if (reviewing) {
    const multipleVariants = order.ready.length > 1;
    return (
      <div className="mx-auto max-w-[1040px] space-y-6 pb-16 pt-2 sm:pt-5">
        <header className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-sage-bg)] px-3 py-1 text-xs font-bold text-[var(--color-sage-ink)]">
              <Sparkles className="h-3.5 w-3.5" />
              {t(lang, "Превью готово", "Прев’ю готове")}
            </span>
            {order.deadline && (
              <span className="inline-flex items-center gap-1 text-xs text-[var(--color-muted)]">
                <Clock className="h-3.5 w-3.5" />
                {t(lang, "Выбор до ", "Вибір до ")}
                {kyivDeadline(order.deadline, lang)}
              </span>
            )}
          </div>
          <h1 className="font-display text-2xl font-extrabold leading-tight tracking-[-0.02em] text-[var(--color-ink)] sm:text-[2.1rem]">
            {multipleVariants
              ? t(lang, "Выберите лучший вариант", "Виберіть найкращий варіант")
              : t(lang, "Посмотрите ожившее фото", "Подивіться оживлене фото")}
          </h1>
        </header>

        {resolvedError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{resolvedError}</span>
          </div>
        )}

        {order.error && (
          <div
            role="status"
            className="rounded-2xl border border-[var(--color-butter-border)] bg-[var(--color-butter-bg)] px-4 py-3 text-sm text-[var(--color-ink)]"
          >
            {t(
              lang,
              "Новый вариант создать не удалось. Предыдущий ролик по-прежнему доступен.",
              "Не вдалося створити новий варіант. Попередній ролик доступний."
            )}
          </div>
        )}

        <div className="grid items-start gap-7 lg:grid-cols-[1.45fr_1fr]">
          {/* Left: Video Preview(s) */}
          <div className="min-w-0 space-y-4">
            <div className={multipleVariants ? "grid gap-4 sm:grid-cols-2" : "space-y-3"}>
              {order.ready.map((version) => (
                <section
                  key={version}
                  className={
                    multipleVariants
                      ? "space-y-3 rounded-[22px] border border-[var(--color-rule)] bg-[var(--color-surface)] p-3.5 shadow-[var(--shadow-card)]"
                      : "space-y-3"
                  }
                >
                  {multipleVariants && (
                    <div className="flex items-center justify-between px-1">
                      <h2 className="font-display text-sm font-extrabold text-[var(--color-ink)]">
                        {t(lang, "Вариант ", "Варіант ")}
                        {version}
                      </h2>
                    </div>
                  )}

                  <div className="overflow-hidden rounded-[20px] border border-[var(--color-rule)] bg-[#14110f] shadow-[var(--shadow-card)]">
                    <video
                      className="mx-auto max-h-[460px] w-full object-contain"
                      src={`${endpoint}/asset?version=${version}`}
                      controls
                      controlsList="nodownload"
                      disablePictureInPicture
                      playsInline
                      preload="metadata"
                    />
                  </div>

                  {allowDecision && multipleVariants && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void act("accept", version)}
                      className="btn-primary h-11 w-full px-4 text-sm disabled:opacity-55"
                    >
                      {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>
                        {t(lang, "Выбрать вариант ", "Вибрати варіант ")}
                        {version}
                      </span>
                    </button>
                  )}
                </section>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs text-[var(--color-ink-2)]">
              <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--color-sage-ink)]" />
              <span>
                {t(
                  lang,
                  `Превью 480p с водяным знаком. После подтверждения сразу откроется чистое видео в ${order.resolution}.`,
                  `Прев’ю 480p із водяним знаком. Після підтвердження одразу відкриється чисте відео у ${order.resolution}.`
                )}
              </span>
            </div>
          </div>

          {/* Right: Sticky Confirm & Free Retry Card */}
          <aside className="space-y-4 lg:sticky lg:top-24">
            <div className="space-y-5 rounded-[26px] border border-[var(--color-rule)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-card)]">
              <div className="space-y-3">
                <h2 className="font-display text-lg font-extrabold text-[var(--color-ink)]">
                  {t(lang, "Получить чистое видео", "Отримати чисте відео")}
                </h2>
                <PriceTicket
                  variant="sage"
                  cutoutBgClass="bg-[var(--color-surface)]"
                  price={`${priceUah} ₴`}
                  details={
                    <div className="space-y-0.5">
                      <div className="font-semibold text-[var(--color-ink)]">
                        {t(lang, "Спишется из резерва", "Спишеться з резерву")}
                      </div>
                      <div className="text-[var(--color-muted)]">
                        {t(lang, `Чистое ${order.resolution} MP4`, `Чисте ${order.resolution} MP4`)}
                      </div>
                    </div>
                  }
                />
              </div>

              {allowDecision && !multipleVariants && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void act("accept", order.ready[0])}
                  className="btn-primary h-[52px] w-full px-6 text-[15px] disabled:opacity-55"
                >
                  {busy ? (
                    <Loader2 className="h-4.5 w-4.5 animate-spin" />
                  ) : (
                    <Check className="h-4.5 w-4.5" />
                  )}
                  <span>{t(lang, "Подтвердить и получить", "Підтвердити й отримати")}</span>
                  {!busy && <ArrowRight className="h-4.5 w-4.5" />}
                </button>
              )}

              {allowDecision && multipleVariants && (
                <p className="text-xs leading-relaxed text-[var(--color-ink-2)]">
                  {t(
                    lang,
                    `Нажмите «Выбрать вариант» под понравившимся роликом — спишется ${priceUah} ₴ и сразу откроется версия без водяного знака.`,
                    `Натисніть «Вибрати варіант» під роликом, який сподобався, — спишеться ${priceUah} ₴ і одразу відкриється версія без водяного знака.`
                  )}
                </p>
              )}

              {/* Free retry inside right panel */}
              {allowDecision && order.retries > 0 && (
                <div className="space-y-3 border-t border-[var(--color-rule-2)] pt-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[var(--color-ink)]">
                      {t(lang, "Бесплатный повтор", "Безкоштовний повтор")}
                    </h3>
                    <span className="rounded-full bg-[var(--color-sage-bg)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--color-sage-ink)]">
                      {t(lang, `Осталось: ${order.retries}`, `Залишилось: ${order.retries}`)}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--color-ink-2)]">
                    {t(
                      lang,
                      "Если движение не понравилось, создайте новый вариант бесплатно — прежний ролик тоже сохранится.",
                      "Якщо рух не сподобався, створіть новий варіант безкоштовно — попередній ролик теж збережеться."
                    )}
                  </p>
                  <textarea
                    rows={2}
                    maxLength={400}
                    value={prompt}
                    onChange={(event) => setPrompt(event.target.value)}
                    placeholder={t(
                      lang,
                      "Уточните движение (опц.), напр.: «Лёгкая улыбка, без поворота головы»",
                      "Уточніть рух (опц.), напр.: «Легка усмішка, без повороту голови»"
                    )}
                    className="w-full rounded-[14px] border border-[var(--color-rule)] bg-[var(--color-paper)]/45 px-3.5 py-2.5 text-xs leading-relaxed text-[var(--color-ink)] placeholder:text-[var(--color-muted)]/75 focus:border-[var(--color-sage-ink)] focus:bg-[var(--color-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--color-sage-ink)]/15"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void act("retry")}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] px-4 text-xs font-semibold text-[var(--color-sage-ink)] transition hover:-translate-y-[1.5px] hover:border-[var(--color-sage-ink)] hover:bg-[#D8EDE0] active:translate-y-0 disabled:opacity-55"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>{t(lang, "Создать новый вариант", "Створити новий варіант")}</span>
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-rule-2)] pt-3.5 text-xs">
                {canCancel && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={confirmCancel}
                    className="font-medium text-[var(--color-muted)] underline decoration-[var(--color-rule)] underline-offset-4 transition hover:text-rose-700"
                  >
                    {t(lang, "Отменить и снять резерв", "Скасувати і зняти резерв")}
                  </button>
                )}
                <Link
                  href={l("/my-orders")}
                  className="font-medium text-[var(--color-ink-2)] underline decoration-[var(--color-rule)] underline-offset-4 transition hover:text-[var(--color-ink)]"
                >
                  {t(lang, "Мои заказы", "Мої замовлення")}
                </Link>
              </div>
            </div>

            <p className="text-center font-mono text-[11px] text-[var(--color-muted)]/70">
              #{shortId}
            </p>
          </aside>
        </div>

        {/* Full-width deadline note below both columns */}
        {order.deadline && (
          <div className="flex items-start gap-3 rounded-[18px] border border-[var(--color-rule)] bg-[var(--color-surface)] px-4.5 py-3.5 text-xs leading-relaxed text-[var(--color-ink-2)]">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-sage-ink)]" />
            <span>
              {t(lang, "Храним неоплаченные ролики до ", "Зберігаємо неоплачені ролики до ")}
              <strong className="font-semibold text-[var(--color-ink)]">
                {kyivDeadline(order.deadline, lang)}
                {t(lang, " по Киеву", " за Києвом")}
              </strong>
              {t(
                lang,
                ". После этого ролики удаляются, а мы автоматически отправляем запрос на снятие резерва.",
                ". Після цього ролики видаляються, а ми автоматично надсилаємо запит на зняття резерву."
              )}
            </span>
          </div>
        )}
      </div>
    );
  }

  /* ── STATE: PAID & READY ────────────────────────────────────────────── */
  const fullVideoInlineUrl = downloadable
    ? `${endpoint}/asset?version=${order.selected}&full=1&inline=1`
    : null;
  const fullVideoDownloadUrl = downloadable
    ? `${endpoint}/asset?version=${order.selected}&full=1`
    : null;

  return (
    <div className="mx-auto max-w-[1040px] space-y-6 pb-16 pt-2 sm:pt-5">
      {/* Open Editorial Header */}
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-sage-bg)] px-3 py-1 text-xs font-bold text-[var(--color-sage-ink)]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {t(lang, "Оплачено", "Оплачено")}
          </span>
          {downloadable && order.retention && (
            <span className="inline-flex items-center gap-1 text-xs text-[var(--color-muted)]">
              <Clock className="h-3.5 w-3.5" />
              {t(lang, "До ", "До ")}
              {kyivDeadline(order.retention, lang)}
            </span>
          )}
        </div>
        <h1 className="font-display text-2xl font-extrabold leading-tight tracking-[-0.02em] text-[var(--color-ink)] sm:text-[2.1rem]">
          {downloadable
            ? t(lang, "Ожившее фото готово!", "Оживлене фото готове!")
            : t(lang, "Спасибо за покупку!", "Дякуємо за покупку!")}
        </h1>
      </header>

      {resolvedError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{resolvedError}</span>
        </div>
      )}

      {/* Balanced 2-column layout: Left = Clean Full-Quality Video, Right = Sticky Delivery Card */}
      <div className="grid items-start gap-7 lg:grid-cols-[1.45fr_1fr]">
        <div className="min-w-0 space-y-3">
          {fullVideoInlineUrl ? (
            <>
              <div className="overflow-hidden rounded-[22px] border border-[var(--color-rule)] bg-[#14110f] shadow-[var(--shadow-card)]">
                <video
                  key={fullVideoInlineUrl}
                  src={fullVideoInlineUrl}
                  controls
                  playsInline
                  preload="metadata"
                  className="mx-auto max-h-[520px] w-full object-contain"
                />
              </div>
              <div className="flex items-center gap-2 text-xs text-[var(--color-ink-2)]">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-sage-ink)]" />
                <span>
                  {t(
                    lang,
                    `Полная версия ${order.resolution} без водяных знаков — можно смотреть здесь или скачать.`,
                    `Повна версія ${order.resolution} без водяних знаків — можна переглядати тут або завантажити.`
                  )}
                </span>
              </div>
            </>
          ) : (
            <div className="space-y-3 rounded-[24px] border border-[var(--color-rule)] bg-[var(--color-surface)] p-7 shadow-[var(--shadow-card)]">
              <IconLivingPhoto className="h-12 w-12" />
              <h2 className="font-display text-lg font-extrabold text-[var(--color-ink)]">
                {t(lang, "Срок хранения файла истёк", "Строк зберігання файлу сплив")}
              </h2>
              <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                {t(
                  lang,
                  "Информация о покупке осталась в разделе «Мои заказы», а видео было автоматически удалено по истечении срока хранения.",
                  "Інформація про покупку залишилася в розділі «Мої замовлення», а відео було автоматично видалено після завершення строку зберігання."
                )}
              </p>
              <div className="pt-1">
                <Link
                  href={l("/create/photo-animation")}
                  className="btn-primary px-5 py-3 text-sm"
                >
                  <Sparkles className="h-4 w-4" />
                  {t(lang, "Оживить новое фото", "Оживити нове фото")}
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Right: Clean Sage-Bordered Gift Delivery Card */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="space-y-5 rounded-[26px] border border-[var(--color-sage-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-3.5">
              <IconStepReceive className="h-12 w-12 shrink-0" />
              <div className="min-w-0">
                <h2 className="font-display text-lg font-extrabold leading-snug text-[var(--color-ink)]">
                  {t(lang, "Подарок готов", "Подарунок готовий")}
                </h2>
                <p className="text-xs text-[var(--color-ink-2)]">
                  {downloadable && order.retention
                    ? t(lang, `Видео ${order.resolution} MP4`, `Відео ${order.resolution} MP4`)
                    : t(lang, "Оплата подтверждена", "Оплату підтверджено")}
                </p>
              </div>
            </div>

            {downloadable && fullVideoDownloadUrl && (
              <div className="space-y-2.5">
                <a
                  href={fullVideoDownloadUrl}
                  className="btn-primary h-[52px] w-full px-5 text-[15px]"
                >
                  <Download className="h-4.5 w-4.5" />
                  <span>
                    {t(
                      lang,
                      `Скачать видео (${order.resolution})`,
                      `Завантажити відео (${order.resolution})`
                    )}
                  </span>
                </a>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void act("telegram")}
                  className="inline-flex h-[48px] w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-[#B6D5EC] bg-[#E3F1FB] px-5 text-sm font-semibold text-[#1D5A85] transition hover:-translate-y-[1.5px] hover:border-[#246794] hover:bg-[#D5E9F8] active:translate-y-0 disabled:opacity-55"
                >
                  {busy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span>{t(lang, "Отправить в Telegram", "Надіслати в Telegram")}</span>
                </button>
              </div>
            )}

            {telegramUrl && (
              <div
                className="space-y-2 rounded-xl border border-[var(--color-sky-border)] bg-[var(--color-sky-bg)]/75 px-3.5 py-3 text-xs leading-relaxed text-[var(--color-ink)]"
                aria-live="polite"
              >
                {order.telegramDelivered ? (
                  <p className="font-semibold text-[var(--color-sage-ink)]">
                    {t(lang, "Ролик отправлен в Telegram!", "Ролик надіслано в Telegram!")}
                  </p>
                ) : (
                  <>
                    <p>
                      {t(
                        lang,
                        "Откройте бота и нажмите «Запустить» — ролик сразу придёт в чат.",
                        "Відкрийте бота й натисніть «Запустити» — ролик одразу надійде в чат."
                      )}
                    </p>
                    <a
                      className="inline-flex items-center gap-1.5 font-bold text-[#1D5A85] underline underline-offset-4"
                      href={telegramUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {t(lang, "Открыть Telegram", "Відкрити Telegram")}
                    </a>
                  </>
                )}
              </div>
            )}

            <div className="space-y-2 border-t border-[var(--color-rule-2)] pt-4 text-xs">
              {!order.sandbox && (
                <ReceiptDownload
                  href={"/api/orders/" + id + "/receipt?product=photo-animation"}
                  className="font-semibold text-[var(--color-ink-2)] underline decoration-[var(--color-rule)] underline-offset-4 transition hover:text-[var(--color-ink)] disabled:opacity-50"
                />
              )}
              <div>
                <Link
                  href={l("/my-orders")}
                  className="font-semibold text-[var(--color-ink-2)] underline decoration-[var(--color-rule)] underline-offset-4 transition hover:text-[var(--color-ink)]"
                >
                  {t(lang, "Все мои заказы", "Усі мої замовлення")}
                </Link>
              </div>
            </div>
          </div>

          <p className="text-center font-mono text-[11px] text-[var(--color-muted)]/70">
            #{shortId}
          </p>
        </aside>
      </div>

      {/* Full-width bottom storage info card spanning both columns */}
      {downloadable && order.retention && (
        <div className="flex items-start gap-3.5 rounded-[20px] border border-[var(--color-sage-border)] bg-[var(--color-sage-bg)]/65 p-4.5 text-[13.5px] leading-relaxed text-[var(--color-ink)]">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--color-surface)] text-[var(--color-sage-ink)] shadow-2xs">
            <FolderHeart className="h-4 w-4" />
          </span>
          <div>
            <strong className="font-bold text-[var(--color-ink)]">
              {t(lang, "Где найти ролик позже:", "Де знайти ролик пізніше:")}
            </strong>{" "}
            <span className="text-[var(--color-ink-2)]">
              {t(
                lang,
                "он всегда доступен в разделе «Мои заказы» при входе с тем же email. Храним видео до ",
                "він завжди доступний у розділі «Мої замовлення» після входу з тим самим email. Зберігаємо відео до "
              )}
              <strong className="font-semibold text-[var(--color-ink)]">
                {kyivDeadline(order.retention, lang)}
                {t(lang, " по Киеву", " за Києвом")}
              </strong>
              {t(
                lang,
                " — сохраните копию заранее.",
                " — збережіть копію заздалегідь."
              )}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

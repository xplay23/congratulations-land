"use client";

import { albumCopy } from "@/lib/photo-album/copy";
import { useState, type FormEvent } from "react";
import { useLanguage } from "@/components/LanguageContext";

export function PhotoAlbumEmail({
  onVerified,
}: {
  onVerified: (email: string) => void;
}) {
  const { lang } = useLanguage();
  const t = albumCopy(lang);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [devCode, setDevCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(
        `/api/auth/email/${sent ? "verify" : "request"}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            sent
              ? { email: email.trim(), code }
              : { email: email.trim(), lang },
          ),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          sent
            ? t("Проверьте код или запросите новый.")
            : t("Не удалось отправить письмо. Попробуйте ещё раз."),
        );
      }
      if (sent) {
        onVerified(data.email);
      } else {
        setSent(true);
        setDevCode(data.devPreview?.otpCode || "");
      }
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("Не удалось подтвердить почту."),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="tactile-card space-y-4 p-5 sm:p-7">
      <h2 className="font-display text-xl font-bold">
        {t("Подтвердите почту")}
      </h2>
      <p className="text-sm text-[var(--color-ink-2)]">
        {t(
          "По этой почте вы сможете вернуться к альбому с другого устройства.",
        )}
      </p>
      <label className="block max-w-sm space-y-1 text-sm font-semibold">
        <span>
          {sent ? t("Код из письма на {0}", email) : t("Электронная почта")}
        </span>
        {sent ? (
          <input
            key="otp"
            autoFocus
            required
            autoComplete="one-time-code"
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            className="block w-full rounded-xl border border-[var(--color-rule)] p-3"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          />
        ) : (
          <input
            key="email"
            required
            type="email"
            autoComplete="email"
            maxLength={254}
            className="block w-full rounded-xl border border-[var(--color-rule)] p-3"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        )}
      </label>
      {devCode && (
        <p className="text-sm">
          {t("Тестовый код:")} {devCode}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button disabled={busy} className="btn-primary px-5 py-2.5">
          {sent ? t("Подтвердить код") : t("Получить код")}
        </button>
        {sent && (
          <button
            type="button"
            disabled={busy}
            className="btn-secondary px-5 py-2.5"
            onClick={() => {
              setSent(false);
              setCode("");
              setDevCode("");
              setError("");
            }}
          >
            {t("Указать почту заново")}
          </button>
        )}
      </div>
    </form>
  );
}

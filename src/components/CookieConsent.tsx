"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/components/LanguageContext";
import { IconPrivacyShield } from "@/components/TactileIcons";

export const COOKIE_CONSENT_EVENT = "videovitannya:open-cookies";
export const COOKIE_CONSENT_CHANGED_EVENT = "videovitannya:consent-changed";
export const COOKIE_CONSENT_STORAGE_KEY = "videovitannya-consent";

export function openCookieSettings() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_EVENT));
  }
}

export function CookieConsent() {
  const { lang, l } = useLanguage();
  const isUk = lang === "uk";
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      setVisible(!window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY));
    } catch {
      setVisible(true);
    }
    const onOpen = () => setVisible(true);
    window.addEventListener(COOKIE_CONSENT_EVENT, onOpen);
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, onOpen);
  }, []);

  const choose = (mode: "necessary" | "all") => {
    try {
      window.localStorage.setItem(
        COOKIE_CONSENT_STORAGE_KEY,
        JSON.stringify({
          necessary: true,
          analytics: mode === "all",
          marketing: mode === "all",
          version: 1,
        })
      );
    } catch {
      // Consent remains valid in memory if storage is unavailable
    }
    window.dispatchEvent(
      new CustomEvent(COOKIE_CONSENT_CHANGED_EVENT, {
        detail: { analytics: mode === "all" },
      })
    );
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside
      data-cookie-consent-banner
      aria-label={isUk ? "Налаштування cookies" : "Настройки cookies"}
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-4xl rounded-3xl border border-[var(--color-rule)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-card-hover)] sm:p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <IconPrivacyShield className="mt-0.5 h-9 w-9 shrink-0" />
          <div className="space-y-1 text-xs">
            <strong className="font-display block text-sm font-extrabold text-[var(--color-ink)]">
              {isUk
                ? "Налаштування cookies"
                : "Настройки cookies"}
            </strong>
            <p className="leading-relaxed text-[var(--color-ink-2)]">
              {isUk
                ? "Необхідні cookies зберігають мову та ваші замовлення. Аналітику ви вмикаєте за бажанням. Докладніше — у "
                : "Необходимые cookies сохраняют язык и ваши заказы. Аналитику вы включаете по желанию. Подробнее — в "}
              <Link
                href={l("/konfidentsiynist")}
                className="font-semibold text-[var(--color-accent)] underline underline-offset-4 hover:text-[var(--color-accent-hover)]"
              >
                {isUk ? "політиці конфіденційності" : "политике конфиденциальности"}
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => choose("necessary")}
            className="btn-secondary px-4 py-2 text-xs"
          >
            {isUk ? "Лише необхідні" : "Только необходимые"}
          </button>
          <button
            type="button"
            onClick={() => choose("all")}
            className="btn-primary px-4 py-2 text-xs"
          >
            {isUk ? "Дозволити всі" : "Разрешить все"}
          </button>
        </div>
      </div>
    </aside>
  );
}

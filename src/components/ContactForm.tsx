"use client";

import Link from "next/link";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLanguage } from "@/components/LanguageContext";

type Turnstile = {
  render: (element: HTMLElement, options: {
    sitekey: string;
    action: string;
    language: string;
    size: "normal" | "compact";
    appearance: "interaction-only";
    callback: (token: string) => void;
    "expired-callback": () => void;
    "error-callback": () => void;
  }) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

const inputClass =
  "w-full rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] px-3.5 py-2.5 text-[var(--color-ink)] focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]";

export function ContactForm({ heading, subtitle }: { heading?: string; subtitle?: string }) {
  const { lang, l } = useLanguage();
  const pathname = usePathname();
  const isUk = lang === "uk";
  const captcha = useRef<HTMLDivElement>(null);
  const widget = useRef<{ api: Turnstile; id: string } | null>(null);
  const sending = useRef(false);
  const [config, setConfig] = useState<{ siteKey: string; action: string }>();
  const [scriptReady, setScriptReady] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [token, setToken] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "success">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/contact", { signal: controller.signal })
      .then(async (response) => {
        const result = response.ok ? await response.json() : null;
        if (!result?.siteKey) setLoadFailed(true);
        else setConfig(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadFailed(true);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!config || !scriptReady || !captcha.current) return;
    const api = (window as Window & { turnstile?: Turnstile }).turnstile;
    if (!api) {
      setLoadFailed(true);
      return;
    }
    try {
      const id = api.render(captcha.current, {
        sitekey: config.siteKey,
        action: config.action,
        language: lang,
        size: captcha.current.clientWidth < 300 ? "compact" : "normal",
        appearance: "interaction-only",
        callback: setToken,
        "expired-callback": () => setToken(""),
        "error-callback": () => {
          setToken("");
          setError(isUk ? "Не вдалося виконати перевірку. Спробуйте ще раз." : "Не удалось пройти проверку. Попробуйте ещё раз.");
        },
      });
      widget.current = { api, id };
      return () => {
        api.remove(id);
        widget.current = null;
      };
    } catch {
      setLoadFailed(true);
    }
  }, [config, scriptReady, lang, isUk]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || sending.current) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    sending.current = true;
    setState("sending");
    setError("");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: fields.get("name"),
          email: fields.get("email"),
          message: fields.get("message"),
          source: pathname,
          token,
        }),
      });
      if (response.status === 201) {
        form.reset();
        setState("success");
        return;
      }
      const result = await response.json();
      if (result.error === "captcha") {
        setError(isUk ? "Перевірка спливла або не пройшла. Спробуйте ще раз." : "Проверка истекла или не прошла. Попробуйте ещё раз.");
      } else {
        throw new Error("Contact submission failed");
      }
    } catch {
      setError(isUk ? "Не вдалося надіслати повідомлення. Спробуйте ще раз." : "Не удалось отправить сообщение. Попробуйте ещё раз.");
    } finally {
      sending.current = false;
      setState((current) => current === "success" ? current : "idle");
      setToken("");
      if (widget.current) widget.current.api.reset(widget.current.id);
    }
  }

  return (
    <section className="tactile-card w-full space-y-5 p-5 sm:p-8">
      <div className="space-y-2">
        <h3 className="font-display text-2xl font-extrabold text-[var(--color-ink)]">
          {heading || (isUk ? "Напишіть нам" : "Напишите нам")}
        </h3>
        {subtitle && (
          <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--color-ink-2)]">{subtitle}</p>
        )}
      </div>
      {config && (
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
          onLoad={() => setScriptReady(true)}
          onReady={() => setScriptReady(true)}
          onError={() => setLoadFailed(true)}
        />
      )}
      {state === "success" && (
        <p role="status" className="rounded-xl bg-[var(--color-sage-bg)] p-4 text-[var(--color-sage-ink)]">
          {isUk ? "Повідомлення надіслано. Відповімо на вказану пошту." : "Сообщение отправлено. Ответим на указанную почту."}
        </p>
      )}
      <form onSubmit={submit} hidden={state === "success"} className="space-y-4">
        <fieldset disabled={state === "sending"} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 text-sm font-semibold">
              <span>{isUk ? "Ім’я" : "Имя"}</span>
              <input className={inputClass} name="name" autoComplete="name" required maxLength={100} />
            </label>
            <label className="block space-y-1.5 text-sm font-semibold">
              <span>Email</span>
              <input className={inputClass} name="email" type="email" autoComplete="email" required maxLength={254} />
            </label>
          </div>
          <label className="block space-y-1.5 text-sm font-semibold">
            <span>{isUk ? "Повідомлення" : "Сообщение"}</span>
            <textarea className={inputClass} name="message" rows={5} required maxLength={3000} />
          </label>
        </fieldset>
        <p className="text-xs text-[var(--color-ink-2)]">
          <Link className="underline" href={l("/konfidentsiynist")}>
            {isUk ? "Політика конфіденційності" : "Политика конфиденциальности"}
          </Link>
        </p>
        <div ref={captcha} />
        {(loadFailed || error) && (
          <p role="alert" className="text-sm text-[var(--color-accent)]">
            {loadFailed
              ? (isUk ? "Перевірка зараз недоступна. Спробуйте пізніше." : "Проверка сейчас недоступна. Попробуйте позже.")
              : error}
          </p>
        )}
        <button className="btn-primary px-5 py-2.5 disabled:opacity-50" type="submit" disabled={!token || state === "sending" || loadFailed}>
          {state === "sending"
            ? (isUk ? "Надсилаємо…" : "Отправляем…")
            : (isUk ? "Надіслати повідомлення" : "Отправить сообщение")}
        </button>
      </form>
    </section>
  );
}

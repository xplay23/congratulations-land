"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Send, X } from "lucide-react";
import { stripLocalePrefix } from "@/lib/locale";
import { AssistantMarkdown } from "./AssistantMarkdown";
import { useLanguage } from "./LanguageContext";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const teaserKey = "videovitannya_assistant_invitation";
const avatar = "/assets/assistant-ekaterina.webp";

export function AiAssistantDrawer({ greeting, supportUrl }: { greeting: string; supportUrl: string }) {
  const { lang, l, assistantContext } = useLanguage();
  const path = stripLocalePrefix(usePathname() ?? "/").replace(/\/$/, "") || "/";
  const orderPath = /^\/(?:photo-)?orders\//.test(path) ? path : null;
  const previousOrderPath = useRef(orderPath);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [showTeaser, setShowTeaser] = useState(false);
  const visited = useRef(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [partial, setPartial] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<number | null>(null);
  const request = useRef<AbortController | null>(null);
  const thread = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const ru = lang === "ru";
  const name = ru ? "Екатерина" : "Катерина";
  const role = ru ? "ИИ-помощник" : "ШІ-помічник";
  const title = `${name} · ${role}`;
  const disclaimer = ru
    ? "Вы общаетесь с ИИ. Ответы справочные. Проверяйте цену и условия на странице услуги или при оформлении заказа."
    : "Ви спілкуєтеся з ШІ. Відповіді довідкові. Перевіряйте ціну й умови на сторінці послуги або під час оформлення замовлення.";
  const introduction = ru
    ? "Здравствуйте! Я Екатерина, ИИ-помощник VideoVitannya."
    : "Вітаю! Я Катерина, ШІ-помічник VideoVitannya.";
  const greetingText = greeting.trim() || (ru
    ? "Помогу выбрать персональный подарок, покажу готовые примеры и подскажу, что делать на текущем этапе заказа."
    : "Допоможу вибрати персональний подарунок, покажу готові приклади й підкажу, що робити на поточному етапі замовлення.");
  const invite = ru ? "Помочь выбрать подарок?" : "Допомогти вибрати подарунок?";
  const teaserAllowed = !assistantOpen && !messages.length && !orderPath && path !== "/my-orders" && !path.startsWith("/create/");
  const supportHref = /^\/(?!\/)[a-z0-9/-]*$/i.test(supportUrl) || /^https:\/\/[^\s\\]+$/i.test(supportUrl)
    ? l(supportUrl) : l("/kontakty");

  const suggestions = path === "/create/video"
    ? (ru ? ["Что делать дальше?", "Помоги придумать фразу для видео"] : ["Що робити далі?", "Допоможи придумати фразу для відео"])
    : path === "/create/storybook"
    ? (ru ? ["Что делать дальше?", "Помоги придумать сюжет"] : ["Що робити далі?", "Допоможи придумати сюжет"])
    : path.startsWith("/create/") || orderPath
    ? (ru ? ["Что делать дальше?"] : ["Що робити далі?"])
    : (ru ? ["Какие подарки доступны?", "Сколько стоит сказка?", "Где посмотреть примеры?"] : ["Які подарунки доступні?", "Скільки коштує казка?", "Де переглянути приклади?"]);

  function markVisited() {
    visited.current = true;
    try {
      window.sessionStorage.setItem(teaserKey, "1");
    } catch {
      // The current page still remembers the invitation in memory.
    }
  }

  useEffect(() => {
    if (!teaserAllowed || visited.current) return;
    try {
      if (window.sessionStorage.getItem(teaserKey)) return;
    } catch {
      // Storage is optional.
    }
    let timer: ReturnType<typeof setTimeout>;
    function showWhenReady() {
      if (document.hidden || document.querySelector("[data-cookie-consent-banner]")) {
        timer = setTimeout(showWhenReady, 1500);
        return;
      }
      markVisited();
      setShowTeaser(true);
      timer = setTimeout(() => setShowTeaser(false), 15_000);
    }
    timer = setTimeout(showWhenReady, 8_000);
    return () => {
      clearTimeout(timer);
      setShowTeaser(false);
    };
  }, [teaserAllowed]);

  useEffect(() => {
    if (assistantOpen && window.matchMedia("(pointer: fine)").matches) {
      field.current?.focus({ preventScroll: true });
    }
  }, [assistantOpen]);

  useEffect(() => {
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
  }, [messages, partial, assistantOpen]);

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    if (previousOrderPath.current && previousOrderPath.current !== orderPath) {
      request.current?.abort();
      setMessages([]);
      setError(null);
      setPartial("");
    }
    previousOrderPath.current = orderPath;
  }, [orderPath]);

  function close() {
    setAssistantOpen(false);
    launcher.current?.focus();
  }

  function open() {
    markVisited();
    setShowTeaser(false);
    setAssistantOpen(true);
  }

  async function send(value: string) {
    const content = value.trim();
    if (!content || request.current) return;
    const history = [...messages.slice(-10), { role: "user" as const, content }];
    const controller = new AbortController();
    request.current = controller;
    setInput("");
    setMessages(history);
    setLoading(true);
    setError(null);
    setPartial("");
    try {
      const form = assistantContext?.path === path ? assistantContext : null;
      const token = /^\/orders\//.test(path)
        ? new URLSearchParams(window.location.search).get("token")?.slice(0, 256)
        : undefined;
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, path: /^[a-z0-9_/-]{1,240}$/i.test(path) ? path : "/", token, lang, messages: history }),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        setError(response.status);
        return;
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let reply = "";
      for (;;) {
        const { done, value: chunk } = await reader.read();
        if (done) break;
        reply += decoder.decode(chunk, { stream: true });
        setPartial(reply);
      }
      reply = (reply + decoder.decode()).trim();
      if (!reply) throw new Error("Empty assistant response");
      if (!controller.signal.aborted) {
        setMessages([...history, { role: "assistant", content: reply.slice(0, 2400) }]);
      }
    } catch {
      if (!controller.signal.aborted) setError(503);
    } finally {
      request.current = null;
      setPartial("");
      setLoading(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send(input);
  }

  function reset() {
    setMessages([]);
    setInput("");
    setError(null);
  }

  return (
    <div className="album-assistant fixed right-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 sm:right-6">
      {assistantOpen && (
        <section
          aria-label={title}
          onKeyDown={(event) => { if (event.key === "Escape") close(); }}
          className="absolute right-0 bottom-full mb-3 flex h-[min(38rem,calc(100dvh-6rem))] w-[min(27rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-3xl border border-[var(--color-rule)] bg-[var(--color-surface)] text-[var(--color-ink)] shadow-[var(--shadow-card-hover)]"
        >
          <header className="flex shrink-0 items-center justify-between border-b border-[var(--color-rule)] bg-[var(--color-paper)] px-4 py-3">
            <div className="flex items-center gap-3">
              <Image src={avatar} alt="" width={40} height={40} className="rounded-full ring-2 ring-[var(--color-rule)]" />
              <div>
                <h2 className="font-display text-base font-extrabold text-[var(--color-ink)]">{name}</h2>
                <p className="text-xs text-[var(--color-muted)]">{role}</p>
              </div>
            </div>
            <button type="button" onClick={close} aria-label={ru ? "Закрыть чат" : "Закрити чат"} className="rounded-full p-2 text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-ink)]">
              <X size={18} aria-hidden />
            </button>
          </header>
          <p className="shrink-0 border-b border-[var(--color-rule-2)] bg-[var(--color-butter-bg)]/60 px-4 py-2.5 text-xs leading-relaxed text-[var(--color-ink-2)]">{disclaimer}</p>
          <div ref={thread} className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-[var(--color-surface)] p-4 text-sm">
            <div className="mr-3 space-y-2 rounded-2xl bg-[var(--color-paper)] p-3.5 leading-relaxed text-[var(--color-ink)] sm:mr-6">
              <p className="font-medium">{introduction}</p>
              <p className="whitespace-pre-line text-[var(--color-ink-2)]">{greetingText}</p>
              <p>{ru ? "Чем могу помочь?" : "Чим можу допомогти?"}</p>
            </div>
            {messages.map(({ role, content }, index) => (
              <div key={index} className={`break-words rounded-2xl p-3.5 ${role === "user" ? "ml-6 whitespace-pre-wrap bg-[var(--color-accent)] text-[var(--color-accent-ink)]" : "mr-3 bg-[var(--color-paper)] text-[var(--color-ink)]"}`}>
                {role === "assistant" ? <AssistantMarkdown content={content} /> : content}
              </div>
            ))}
            {partial && <div className="mr-3 rounded-2xl bg-[var(--color-paper)] p-3.5 text-[var(--color-ink)]"><AssistantMarkdown content={partial} /></div>}
            {loading && !partial && <p role="status" className="text-xs text-[var(--color-muted)]">{ru ? "Готовлю ответ…" : "Готую відповідь…"}</p>}
            {error && <p role="status" className="rounded-xl bg-[var(--color-accent-soft)] p-3 text-xs text-[var(--color-accent)]">{error === 429
              ? (ru ? "Слишком много запросов. Повторите через минуту." : "Забагато запитів. Спробуйте ще раз за хвилину.")
              : (ru ? "Чат временно недоступен. Повторите запрос или напишите в поддержку." : "Чат тимчасово недоступний. Спробуйте ще раз або напишіть у підтримку.")}</p>}
          </div>
          {!messages.length && (
            <div className="flex shrink-0 flex-wrap gap-2 bg-[var(--color-surface)] px-3.5 pb-3">
              {suggestions.map((question) => (
                <button key={question} type="button" onClick={() => void send(question)} className="rounded-full border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 py-1.5 text-left text-xs font-medium text-[var(--color-ink)] transition hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-soft)] hover:text-[var(--color-accent)]">
                  {question}
                </button>
              ))}
            </div>
          )}
          <form onSubmit={submit} className="shrink-0 border-t border-[var(--color-rule)] bg-[var(--color-paper)] p-3">
            <div className="flex gap-2">
              <input ref={field} aria-label={ru ? "Сообщение" : "Повідомлення"} value={input} onChange={(event) => setInput(event.target.value)} maxLength={2400}
                placeholder={ru ? "Напишите вопрос" : "Напишіть запитання"}
                className="min-w-0 flex-1 rounded-full border border-[var(--color-rule)] bg-[var(--color-surface)] px-4 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-muted)]" />
              <button type="submit" aria-label={ru ? "Отправить" : "Надіслати"} disabled={loading || !input.trim()} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent)] text-[var(--color-accent-ink)] transition hover:bg-[var(--color-accent-hover)] disabled:opacity-45">
                <Send size={17} aria-hidden />
              </button>
            </div>
            <div className="mt-2 flex justify-between gap-3 px-1 text-xs text-[var(--color-ink-2)]">
              <a href={supportHref} className="underline underline-offset-2 hover:text-[var(--color-accent)]">{ru ? "Поддержка" : "Підтримка"}</a>
              {messages.length > 0 && (
                <button type="button" disabled={loading} onClick={reset} className="underline underline-offset-2 hover:text-[var(--color-accent)] disabled:opacity-50">
                  {ru ? "Начать заново" : "Почати спочатку"}
                </button>
              )}
            </div>
          </form>
        </section>
      )}
      {showTeaser && teaserAllowed && (
        <div className="absolute right-0 bottom-full mb-3 flex w-64 max-w-[calc(100vw-1.5rem)] items-start rounded-2xl border border-[var(--color-rule)] bg-[var(--color-surface)] text-[var(--color-ink)] shadow-[var(--shadow-card-hover)]">
          <button type="button" onClick={open} className="flex-1 rounded-2xl px-4 py-3 text-left text-sm">
            <span className="font-display block font-extrabold text-[var(--color-ink)]">{title}</span>
            <span className="mt-1 block text-xs text-[var(--color-ink-2)]">{invite}</span>
          </button>
          <button type="button" onClick={() => setShowTeaser(false)} aria-label={ru ? "Скрыть приглашение" : "Приховати запрошення"} className="p-2.5 text-[var(--color-muted)] hover:text-[var(--color-ink)]">
            <X size={16} aria-hidden />
          </button>
        </div>
      )}
      <button ref={launcher} type="button" aria-label={title} aria-expanded={assistantOpen}
        onClick={() => assistantOpen ? close() : open()}
        className="ml-auto flex h-14 items-center justify-center gap-2.5 rounded-full border-2 border-[var(--color-accent)]/55 bg-[var(--color-surface)] text-[var(--color-ink)] shadow-[0_10px_28px_-8px_oklch(59.5%_0.172_28/0.38),0_2px_8px_-2px_oklch(25%_0.02_52/0.12)] transition hover:-translate-y-0.5 hover:border-[var(--color-accent)] hover:shadow-[0_14px_32px_-8px_oklch(59.5%_0.172_28/0.48)] aria-expanded:w-14">
        {assistantOpen ? <X size={22} aria-hidden /> : (
          <>
            <Image src={avatar} alt="" width={44} height={44} className="ml-1 rounded-full ring-2 ring-[var(--color-accent-soft)]" />
            <span className="pr-4 text-sm font-semibold">{role}</span>
          </>
        )}
      </button>
    </div>
  );
}

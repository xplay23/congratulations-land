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
    <div className="fixed right-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 sm:right-6">
      {assistantOpen && (
        <section
          aria-label={title}
          onKeyDown={(event) => { if (event.key === "Escape") close(); }}
          className="absolute right-0 bottom-full mb-3 flex h-[min(38rem,calc(100dvh-6rem))] w-[min(27rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-amber-200/25 bg-slate-950 text-slate-100 shadow-2xl"
        >
          <header className="flex shrink-0 items-center justify-between border-b border-white/10 bg-slate-900 px-4 py-3">
            <div className="flex items-center gap-3">
              <Image src={avatar} alt="" width={40} height={40} className="rounded-full" />
              <div>
                <h2 className="font-semibold text-amber-100">{name}</h2>
                <p className="text-xs text-slate-300">{role}</p>
              </div>
            </div>
            <button type="button" onClick={close} aria-label={ru ? "Закрыть чат" : "Закрити чат"} className="rounded-lg p-2 hover:bg-white/10">
              <X size={18} aria-hidden />
            </button>
          </header>
          <p className="shrink-0 border-b border-white/10 bg-amber-300/5 px-4 py-2.5 text-xs leading-relaxed text-slate-300">{disclaimer}</p>
          <div ref={thread} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            <div className="mr-3 space-y-2 rounded-xl bg-white/10 p-3 leading-relaxed sm:mr-6">
              <p>{introduction}</p>
              <p className="whitespace-pre-line text-slate-200">{greetingText}</p>
              <p>{ru ? "Чем могу помочь?" : "Чим можу допомогти?"}</p>
            </div>
            {messages.map(({ role, content }, index) => (
              <div key={index} className={`break-words rounded-xl p-3 ${role === "user" ? "ml-6 whitespace-pre-wrap bg-amber-400/15 text-amber-50" : "mr-3 bg-white/10"}`}>
                {role === "assistant" ? <AssistantMarkdown content={content} /> : content}
              </div>
            ))}
            {partial && <div className="mr-3 rounded-xl bg-white/10 p-3"><AssistantMarkdown content={partial} /></div>}
            {loading && !partial && <p role="status">{ru ? "Готовлю ответ…" : "Готую відповідь…"}</p>}
            {error && <p role="status">{error === 429
              ? (ru ? "Слишком много запросов. Повторите через минуту." : "Забагато запитів. Спробуйте ще раз за хвилину.")
              : (ru ? "Чат временно недоступен. Повторите запрос или напишите в поддержку." : "Чат тимчасово недоступний. Спробуйте ще раз або напишіть у підтримку.")}</p>}
          </div>
          {!messages.length && (
            <div className="flex shrink-0 flex-wrap gap-2 px-3 pb-3">
              {suggestions.map((question) => (
                <button key={question} type="button" onClick={() => void send(question)} className="rounded-full border border-amber-200/25 px-3 py-1.5 text-left text-xs text-amber-100 hover:bg-amber-300/10">
                  {question}
                </button>
              ))}
            </div>
          )}
          <form onSubmit={submit} className="shrink-0 border-t border-white/10 bg-slate-900 p-3">
            <div className="flex gap-2">
              <input ref={field} aria-label={ru ? "Сообщение" : "Повідомлення"} value={input} onChange={(event) => setInput(event.target.value)} maxLength={2400}
                placeholder={ru ? "Напишите вопрос" : "Напишіть запитання"}
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-base" />
              <button type="submit" aria-label={ru ? "Отправить" : "Надіслати"} disabled={loading || !input.trim()} className="rounded-xl bg-amber-300 px-3 text-slate-950 disabled:opacity-50">
                <Send size={18} aria-hidden />
              </button>
            </div>
            <div className="mt-2 flex justify-between gap-3 text-xs text-amber-100">
              <a href={supportHref} className="underline">{ru ? "Поддержка" : "Підтримка"}</a>
              {messages.length > 0 && (
                <button type="button" disabled={loading} onClick={reset} className="underline disabled:opacity-50">
                  {ru ? "Начать заново" : "Почати спочатку"}
                </button>
              )}
            </div>
          </form>
        </section>
      )}
      {showTeaser && teaserAllowed && (
        <div className="absolute right-0 bottom-full mb-3 flex w-64 max-w-[calc(100vw-1.5rem)] items-start rounded-2xl border border-amber-200/40 bg-slate-950 text-amber-100 shadow-xl">
          <button type="button" onClick={open} className="flex-1 rounded-2xl px-4 py-3 text-left text-sm">
            <span className="block font-semibold">{title}</span>
            <span className="mt-1 block text-slate-200">{invite}</span>
          </button>
          <button type="button" onClick={() => setShowTeaser(false)} aria-label={ru ? "Скрыть приглашение" : "Приховати запрошення"} className="p-2.5">
            <X size={16} aria-hidden />
          </button>
        </div>
      )}
      <button ref={launcher} type="button" aria-label={title} aria-expanded={assistantOpen}
        onClick={() => assistantOpen ? close() : open()}
        className="ml-auto flex h-14 items-center justify-center gap-2.5 rounded-full border-2 border-amber-300 bg-slate-950 text-amber-100 shadow-lg transition hover:border-amber-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300 aria-expanded:w-14">
        {assistantOpen ? <X size={23} aria-hidden /> : (
          <>
            <Image src={avatar} alt="" width={48} height={48} className="ml-0.5 rounded-full" />
            <span className="pr-3 text-sm font-semibold">{role}</span>
          </>
        )}
      </button>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useLanguage } from "@/components/LanguageContext";

type Status = {
  state: "ready" | "delayed" | "offline";
  email: boolean;
  orders: { id: string; status: string; subscribed: boolean }[];
};

export function useVideoStatus(enabled: boolean, poll = true) {
  const [data, setData] = useState<Status>();
  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function check() {
      let retry = poll;
      try {
        const res = await fetch("/api/orders/video/status", { cache: "no-store", signal: AbortSignal.timeout(8000) });
        if (!res.ok) throw Error();
        const next = await res.json();
        if (!stopped) setData(next);
      } catch {
        retry = true;
        if (!stopped) setData({ state: "offline", email: false, orders: [] });
      }
      if (!stopped && retry) timer = setTimeout(check, 15000);
    }
    void check();
    return () => { stopped = true; clearTimeout(timer); };
  }, [enabled, poll]);
  return enabled ? data : undefined;
}

export function RecentVideos() {
  const path = usePathname();
  const { l, lang } = useLanguage();
  const ru = lang === "ru";
  const home = /^\/(ru\/?|uk\/?)?$/.test(path);
  const data = useVideoStatus(home, false);
  if (!data?.orders.length) return null;
  return <aside className="mb-4 rounded-2xl bg-[var(--color-paper-2)] p-4 text-sm">
    <strong>{ru ? "Ваши видео" : "Ваші відео"}</strong>
    {data.orders.map((o, i) => <Link key={o.id} href={l("/orders/" + o.id)}
      className="ml-4 inline-block py-2 font-semibold underline underline-offset-4">
      {o.status === "preview_ready" ? (ru ? "Смотреть превью" : "Переглянути відео") : (ru ? "Проверить готовность" : "Перевірити готовність")}
      {data.orders.length > 1 && " · " + (i + 1)}
    </Link>)}
  </aside>;
}

export function VideoNotice({ id }: { id: string }) {
  const ru = useLanguage().lang === "ru";
  const data = useVideoStatus(true);
  const order = data?.orders.find(o => o.id === id);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  if (!data) return null;
  return <div className="space-y-2 text-sm" aria-live="polite">
    {data.state !== "ready" && <p>{ru ? "Возможна задержка. Ваш заказ сохранён, создавать новый не нужно." : "Можлива затримка. Ми зберегли ваше замовлення, тож оформлювати його повторно не потрібно."}</p>}
    {order && data.email && (status === "saved" || order.subscribed
      ? <p>{ru ? "Пришлём ссылку на почту, когда видео будет готово." : "Коли відео буде готове, надішлемо посилання на вашу електронну пошту."}</p>
      : <form className="space-y-2 rounded-2xl bg-[var(--color-paper-2)] p-4" onSubmit={async event => {
        event.preventDefault();
        const email = new FormData(event.currentTarget).get("email");
        setStatus("saving");
        try {
          const res = await fetch("/api/orders/video/notify", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id, email }), signal: AbortSignal.timeout(10000),
          });
          setStatus(res.ok ? "saved" : "error");
        } catch { setStatus("error"); }
      }}>
        <label className="block font-semibold" htmlFor="video-notice">
          {ru ? "Не хотите ждать? Пришлём ссылку на превью по готовности." : "Не хочете чекати? Залиште електронну адресу, і ми надішлемо посилання для перегляду."}
        </label>
        <div className="flex flex-wrap gap-2">
          <input id="video-notice" className="min-w-0 flex-1 basis-44 rounded-xl border bg-white px-3 py-2" placeholder={ru ? "Электронная почта" : "Електронна пошта"} autoComplete="email" type="email" name="email" maxLength={254} required />
          <button className="btn-primary px-4 py-2" disabled={status === "saving"}>{ru ? "Уведомить меня" : "Повідомити мене"}</button>
        </div>
        {status === "error" && <p role="alert">{ru ? "Не удалось сохранить адрес. Попробуйте ещё раз." : "Не вдалося зберегти адресу. Спробуйте ще раз."}</p>}
      </form>)}
  </div>;
}

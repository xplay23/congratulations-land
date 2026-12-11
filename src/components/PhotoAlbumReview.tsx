"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, Film, Loader2 } from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { PhotoAlbumEmail } from "@/components/PhotoAlbumEmail";
import { PhotoAlbumStoryboard, type AlbumStoryboard } from "@/components/PhotoAlbumStoryboard";

type State =
  | "draft"
  | "previewing"
  | "preview"
  | "checkout"
  | "generating"
  | "assembling"
  | "paid"
  | "failed"
  | "closed";
type AlbumOrder = {
  id: string;
  state: State;
  priceKopiykas: number;
  sceneCount: number;
  readyScenes: number;
  previewUrl?: string;
  downloadUrl?: string;
  paymentUrl?: string;
  receiptUrl?: string;
  sandbox?: boolean;
  expiresAt: string;
  error?: string;
} & Partial<AlbumStoryboard>;

const titles: Record<State, string> = {
  draft: "Черновик альбома",
  previewing: "Оживляем первое фото",
  preview: "Посмотрите первое фото в движении",
  checkout: "Подтвердите оплату альбома",
  generating: "Оживляем фотографии",
  assembling: "Собираем фильм",
  paid: "Ваш фотоальбом готов",
  failed: "Заказ не завершён",
  closed: "Заказ закрыт",
};

export function PhotoAlbumReview({ id, email }: { id: string; email: string | null }) {
  const { l, lang } = useLanguage();
  const [verified, setVerified] = useState(email);
  const [order, setOrder] = useState<AlbumOrder | null>(null);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const endpoint = `/api/photo-albums/${encodeURIComponent(id)}`;

  useEffect(() => {
    if (!verified || busy) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function update() {
      try {
        const response = await fetch(endpoint, { cache: "no-store", signal: controller.signal });
        if (response.status === 401) {
          setVerified(null);
          return;
        }
        if (response.status === 404 || response.status === 403 || response.status === 410) {
          setLoadError(
            "Альбом недоступен. Проверьте ссылку и откройте заказ с почтой, которую использовали при загрузке.",
          );
          return;
        }
        if (!response.ok) throw new Error();
        const data: AlbumOrder = await response.json();
        if (controller.signal.aborted) return;
        setOrder(data);
        setLoadError("");
        if (["previewing", "checkout", "generating", "assembling"].includes(data.state)) {
          timer = setTimeout(update, 4000);
        }
      } catch {
        if (controller.signal.aborted) return;
        setLoadError("Не удалось обновить статус. Проверим ещё раз.");
        timer = setTimeout(update, 8000);
      }
    }
    void update();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [endpoint, verified, reload, busy]);

  async function act(action: "checkout" | "sandbox" | "cancel") {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!response.ok) throw new Error();
      const result: AlbumOrder = await response.json();
      setOrder(result);
      setConfirmCancel(false);
      if (action === "checkout" && result.paymentUrl && !result.sandbox)
        window.location.assign(result.paymentUrl);
    } catch {
      setError("Не удалось выполнить действие. Проверьте статус и попробуйте ещё раз.");
    } finally {
      setBusy(false);
      setReload((value) => value + 1);
    }
  }

  const canCancel = order && ["draft", "previewing", "preview", "checkout"].includes(order.state);
  const working = order && ["previewing", "generating", "assembling"].includes(order.state);
  const price = order ? (order.priceKopiykas / 100).toLocaleString(lang === "uk" ? "uk-UA" : "ru-RU") : "";
  const final = order?.downloadUrl;
  const inline = final ? final + (final.includes("?") ? "&" : "?") + "inline=1" : undefined;
  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-14 pt-4">
      <Link href={l("/my-orders")} className="text-sm underline">
        Мои заказы
      </Link>
      <h1 className="font-display text-3xl font-extrabold sm:text-4xl">
        {verified && order ? titles[order.state] : "Ваш фотоальбом"}
      </h1>
      {!verified ? (
        <PhotoAlbumEmail onVerified={setVerified} />
      ) : (
        <>
          {loadError && (
            <p role="alert">
              {loadError}{" "}
              <button className="underline" onClick={() => setReload((n) => n + 1)}>
                Обновить
              </button>
            </p>
          )}
          {!order && !loadError && <p role="status">Загружаем заказ…</p>}
          {order && (
            <section className="tactile-card space-y-5 p-5 sm:p-7">
              {order.sceneCount > 0 && (
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <Film aria-hidden="true" size={18} />
                  {order.sceneCount} фото · {price} грн
                </p>
              )}
              {working && (
                <div role="status" className="flex items-start gap-2">
                  <Loader2
                    aria-hidden="true"
                    className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-[var(--color-sage-ink)]"
                  />
                  <span>
                    {order.state === "previewing"
                      ? "Готовим бесплатное превью первого снимка."
                      : order.state === "generating"
                        ? `Готово кадров: ${order.readyScenes} из ${order.sceneCount}.`
                        : "Добавляем музыку, подписи и переходы."}{" "}
                    Вы можете вернуться сюда через «Мои заказы».
                  </span>
                </div>
              )}
              {order.previewUrl &&
                (order.scenes?.length ? (
                  <PhotoAlbumStoryboard
                    album={{ ...order, scenes: order.scenes }}
                    previewUrl={order.previewUrl}
                  />
                ) : (
                  <video
                    key={order.previewUrl}
                    aria-label="Превью первого оживлённого кадра"
                    controls
                    playsInline
                    preload="metadata"
                    src={order.previewUrl}
                    className="max-h-[68vh] w-full rounded-2xl bg-[var(--color-ink)]"
                  />
                ))}
              {order.state === "preview" && (
                <>
                  <p>
                    Если первый кадр вам нравится, подтвердите оплату всего фильма. Банк зарезервирует сумму,
                    а мы спишем её, когда фильм будет готов. Этот кадр войдёт в альбом.
                  </p>
                  <button
                    className="btn-primary px-6 py-3"
                    disabled={busy}
                    onClick={() => void act("checkout")}
                  >
                    Перейти к оплате · {price} грн
                  </button>
                </>
              )}
              {order.state === "checkout" && (
                <div className="space-y-3">
                  <p>
                    После подтверждения оплаты мы подготовим остальные кадры. Если вы уже подтвердили платёж,
                    статус обновится автоматически.
                  </p>
                  {order.sandbox ? (
                    <button
                      className="btn-primary px-5 py-3"
                      disabled={busy}
                      onClick={() => void act("sandbox")}
                    >
                      Подтвердить тестовую оплату
                    </button>
                  ) : (
                    order.paymentUrl && (
                      <a href={order.paymentUrl} className="btn-primary px-5 py-3">
                        Открыть страницу оплаты
                      </a>
                    )
                  )}
                </div>
              )}
              {order.state === "paid" && final && (
                <>
                  <video
                    aria-label="Готовый фотоальбом"
                    src={inline}
                    controls
                    playsInline
                    preload="metadata"
                    className="max-h-[68vh] w-full rounded-2xl bg-[var(--color-ink)]"
                  />
                  <a href={final} download className="btn-primary px-6 py-3">
                    <Download size={17} /> Скачать фильм
                  </a>
                  {order.receiptUrl && (
                    <div>
                      <a href={order.receiptUrl} className="text-sm underline">
                        Скачать чек или квитанцию
                      </a>
                    </div>
                  )}
                  <p className="text-sm">
                    Ссылка для скачивания действует до{" "}
                    {new Date(order.expiresAt).toLocaleDateString(lang === "uk" ? "uk-UA" : "ru-RU")}.
                  </p>
                </>
              )}
              {order.state === "paid" && !final && <p>Срок хранения фильма истёк.</p>}
              {order.state === "draft" && (
                <p>
                  Снимки ещё не отправлены на оживление. Если форма открыта в другой вкладке, вернитесь к ней
                  и завершите загрузку.
                </p>
              )}
              {order.state === "failed" && (
                <p>
                  Не удалось завершить заказ. Для уточнения укажите номер {id} на{" "}
                  <Link className="underline" href={l("/kontakty")}>
                    странице контактов
                  </Link>
                  .
                </p>
              )}
              {["draft", "failed", "closed"].includes(order.state) && (
                <Link className="btn-secondary px-4 py-2" href={l("/create/photo-album")}>
                  Создать новый альбом
                </Link>
              )}
              {canCancel && (
                <div className="border-t border-[var(--color-rule)] pt-4">
                  {confirmCancel ? (
                    <div className="flex flex-wrap items-center gap-3 text-sm">
                      <span>Отменить этот заказ?</span>
                      <button
                        disabled={busy}
                        onClick={() => void act("cancel")}
                        className="btn-secondary px-4 py-2"
                      >
                        Да, отменить
                      </button>
                      <button disabled={busy} className="underline" onClick={() => setConfirmCancel(false)}>
                        Сохранить заказ
                      </button>
                    </div>
                  ) : (
                    <button
                      disabled={busy}
                      className="text-sm underline"
                      onClick={() => setConfirmCancel(true)}
                    >
                      Отменить заказ
                    </button>
                  )}
                </div>
              )}
              {error && (
                <p role="alert" className="text-sm font-semibold">
                  {error}
                </p>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}

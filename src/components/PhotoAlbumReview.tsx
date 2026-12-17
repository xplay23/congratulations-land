"use client";

import { albumCopy } from "@/lib/photo-album/copy";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AlbumTiming } from "./AlbumTiming";
import { OrderFeedbackCard } from "./OrderFeedbackCard";
import type { OrderFeedback } from "@/lib/order-feedback";
import { Download, Film, Loader2, Send } from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { PhotoAlbumEmail } from "@/components/PhotoAlbumEmail";
import {
  PhotoAlbumStoryboard,
  type AlbumStoryboard,
} from "@/components/PhotoAlbumStoryboard";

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

export function PhotoAlbumReview({
  id,
  email,
  feedback,
}: {
  feedback: OrderFeedback;
  id: string;
  email: string | null;
}) {
  const { l, lang } = useLanguage();
  const t = albumCopy(lang);
  const [verified, setVerified] = useState(email);
  const [order, setOrder] = useState<AlbumOrder | null>(null);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [reload, setReload] = useState(0);
  const [telegramUrl, setTelegramUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const endpoint = `/api/photo-albums/${encodeURIComponent(id)}`;

  useEffect(() => {
    if (!verified || busy) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function update() {
      try {
        const response = await fetch(endpoint, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (response.status === 401) {
          setVerified(null);
          return;
        }
        if (
          response.status === 404 ||
          response.status === 403 ||
          response.status === 410
        ) {
          setLoadError(
            t(
              "Альбом недоступен. Проверьте ссылку и откройте заказ с почтой, которую использовали при загрузке.",
            ),
          );
          return;
        }
        if (!response.ok) throw new Error();
        const data: AlbumOrder = await response.json();
        if (controller.signal.aborted) return;
        setOrder(data);
        setLoadError("");
        if (
          ["previewing", "checkout", "generating", "assembling"].includes(
            data.state,
          )
        ) {
          timer = setTimeout(update, 4000);
        }
      } catch {
        if (controller.signal.aborted) return;
        setLoadError(t("Не удалось обновить статус. Проверим ещё раз."));
        timer = setTimeout(update, 8000);
      }
    }
    void update();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [endpoint, verified, reload, busy, t]);

  async function act(action: "checkout" | "sandbox" | "cancel" | "telegram") {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!response.ok) throw new Error();
      if (action === "telegram") {
        const { telegramUrl } = await response.json();
        if (!telegramUrl) throw new Error();
        setTelegramUrl(telegramUrl);
        return;
      }
      const result: AlbumOrder = await response.json();
      setOrder(result);
      setConfirmCancel(false);
      if (action === "checkout" && result.paymentUrl && !result.sandbox)
        window.location.assign(result.paymentUrl);
    } catch {
      setError(
        action === "telegram"
          ? t("Не удалось подготовить ссылку для Telegram. Попробуйте ещё раз.")
          : t(
              "Не удалось выполнить действие. Проверьте статус и попробуйте ещё раз.",
            ),
      );
    } finally {
      setBusy(false);
      setReload((value) => value + 1);
    }
  }

  const canCancel =
    order &&
    ["draft", "previewing", "preview", "checkout"].includes(order.state);
  const working =
    order && ["previewing", "generating", "assembling"].includes(order.state);
  const price = order
    ? (order.priceKopiykas / 100).toLocaleString(
        lang === "uk" ? "uk-UA" : "ru-RU",
      )
    : "";
  const final = order?.downloadUrl;
  const inline = final
    ? final + (final.includes("?") ? "&" : "?") + "inline=1"
    : undefined;
  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-14 pt-4">
      <Link href={l("/my-orders")} className="text-sm underline">
        {t("Мои заказы")}
      </Link>
      <h1 className="font-display text-3xl font-extrabold sm:text-4xl">
        {verified && order ? t(titles[order.state]) : t("Ваш фотоальбом")}
      </h1>
      {!verified ? (
        <PhotoAlbumEmail onVerified={setVerified} />
      ) : (
        <>
          {loadError && (
            <p role="alert">
              {loadError}{" "}
              <button
                className="underline"
                onClick={() => setReload((n) => n + 1)}
              >
                {t("Обновить")}
              </button>
            </p>
          )}
          {!order && !loadError && <p role="status">{t("Загружаем заказ…")}</p>}
          {order && (
            <section className="tactile-card space-y-5 p-5 sm:p-7">
              {order.sceneCount > 0 && (
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <Film aria-hidden="true" size={18} />
                  {order.sceneCount} {t("фото ·")} {price} {t("грн")}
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
                      ? t("Готовим бесплатное превью первого снимка.")
                      : order.state === "generating"
                        ? t(
                            "Готово кадров: {0} из {1}.",
                            order.readyScenes,
                            order.sceneCount,
                          )
                        : t("Добавляем музыку, подписи и переходы.")}{" "}
                    {t("Вы можете вернуться сюда через «Мои заказы».")}
                  </span>
                </div>
              )}
              {order.state === "previewing" && (
                <p>{t("Первый кадр обычно готов за 1–3 минуты.")}</p>
              )}
              {(order.state === "generating" ||
                order.state === "assembling") && (
                <AlbumTiming
                  lang={lang}
                  count={order.sceneCount - order.readyScenes}
                  mode={order.state === "generating" ? "working" : "assembling"}
                />
              )}
              {(order.state === "preview" || order.state === "checkout") && (
                <AlbumTiming lang={lang} count={order.sceneCount} />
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
                    aria-label={t("Превью первого оживлённого кадра")}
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
                    {t(
                      "Если первый кадр вам нравится, подтвердите оплату всего фильма. Банк зарезервирует сумму, а мы спишем её, когда фильм будет готов. Этот кадр войдёт в альбом.",
                    )}
                  </p>
                  <button
                    className="btn-primary px-6 py-3"
                    disabled={busy}
                    onClick={() => void act("checkout")}
                  >
                    {t("Перейти к оплате ·")} {price} {t("грн")}
                  </button>
                </>
              )}
              {order.state === "checkout" && (
                <div className="space-y-3">
                  <p>
                    {t(
                      "После подтверждения оплаты мы подготовим остальные кадры. Если вы уже подтвердили платёж, статус обновится автоматически.",
                    )}
                  </p>
                  {order.sandbox ? (
                    <button
                      className="btn-primary px-5 py-3"
                      disabled={busy}
                      onClick={() => void act("sandbox")}
                    >
                      {t("Подтвердить тестовую оплату")}
                    </button>
                  ) : (
                    order.paymentUrl && (
                      <a
                        href={order.paymentUrl}
                        className="btn-primary px-5 py-3"
                      >
                        {t("Открыть страницу оплаты")}
                      </a>
                    )
                  )}
                </div>
              )}
              {order.state === "paid" && final && (
                <>
                  <video
                    aria-label={t("Готовый фотоальбом")}
                    src={inline}
                    controls
                    playsInline
                    preload="metadata"
                    className="max-h-[68vh] w-full rounded-2xl bg-[var(--color-ink)]"
                  />
                  <div className="flex flex-wrap gap-3">
                    <a href={final} download className="btn-primary px-6 py-3">
                      <Download size={17} /> {t("Скачать фильм")}
                    </a>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void act("telegram")}
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#126e9f] px-6 py-3 font-bold text-white hover:bg-[#105e88] disabled:opacity-60"
                    >
                      <Send size={17} aria-hidden="true" />{" "}
                      {t("Отправить в Telegram")}
                    </button>
                  </div>
                  {telegramUrl && (
                    <div
                      role="status"
                      className="space-y-2 rounded-2xl bg-[#edf7fc] p-4 text-sm"
                    >
                      <p>
                        {t(
                          "Нажмите «Старт» в боте, чтобы получить фильм. Ссылка действует 30 минут.",
                        )}
                      </p>
                      <a
                        href={telegramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold underline"
                      >
                        {t("Открыть Telegram")}
                      </a>
                    </div>
                  )}
                  {order.receiptUrl && (
                    <div>
                      <a href={order.receiptUrl} className="text-sm underline">
                        {t("Скачать чек или квитанцию")}
                      </a>
                    </div>
                  )}
                  <p className="text-sm">
                    {t("Ссылка для скачивания действует до")}{" "}
                    {new Date(order.expiresAt).toLocaleDateString(
                      lang === "uk" ? "uk-UA" : "ru-RU",
                    )}
                    .
                  </p>
                </>
              )}
              {order.state === "paid" && !final && (
                <p>{t("Срок хранения фильма истёк.")}</p>
              )}
              {order.state === "draft" && (
                <p>
                  {t(
                    "Снимки ещё не отправлены на оживление. Если форма открыта в другой вкладке, вернитесь к ней и завершите загрузку.",
                  )}
                </p>
              )}
              {order.state === "failed" && (
                <p>
                  {t("Не удалось завершить заказ. Для уточнения укажите номер")}{" "}
                  {id} {t("на")}{" "}
                  <Link className="underline" href={l("/kontakty")}>
                    {t("странице контактов")}
                  </Link>
                  .
                </p>
              )}
              {["draft", "failed", "closed"].includes(order.state) && (
                <Link
                  className="btn-secondary px-4 py-2"
                  href={l("/create/photo-album")}
                >
                  {t("Создать новый альбом")}
                </Link>
              )}
              {canCancel && (
                <div className="border-t border-[var(--color-rule)] pt-4">
                  {confirmCancel ? (
                    <div className="flex flex-wrap items-center gap-3 text-sm">
                      <span>{t("Отменить этот заказ?")}</span>
                      <button
                        disabled={busy}
                        onClick={() => void act("cancel")}
                        className="btn-secondary px-4 py-2"
                      >
                        {t("Да, отменить")}
                      </button>
                      <button
                        disabled={busy}
                        className="underline"
                        onClick={() => setConfirmCancel(false)}
                      >
                        {t("Сохранить заказ")}
                      </button>
                    </div>
                  ) : (
                    <button
                      disabled={busy}
                      className="text-sm underline"
                      onClick={() => setConfirmCancel(true)}
                    >
                      {t("Отменить заказ")}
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
          {order?.state === "paid" && (
            <OrderFeedbackCard
              {...feedback}
              review={final ? feedback.review : null}
            />
          )}
        </>
      )}
    </div>
  );
}

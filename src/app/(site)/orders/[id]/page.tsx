"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { VideoNotice } from "@/components/VideoContinuity";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  Download,
  Edit3,
  FileText,
  Gift,
  Image as ImageIcon,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Wand2,
} from "lucide-react";
import { ReceiptDownload } from "@/components/ReceiptDownload";
import { OrderFeedbackCard } from "@/components/OrderFeedbackCard";
import { useLanguage } from "@/components/LanguageContext";
import { PriceTicket } from "@/components/PriceTicket";
import {
  IconStepReceive,
  IconStorybook,
  IconVideoGift,
} from "@/components/TactileIcons";
import type { Lang, OrderStatus, ProductType } from "@/lib/types";
import type { OrderFeedback } from "@/lib/order-feedback";

interface SafeStoryPage {
  pageNumber: number;
  heading: string;
  text: string;
  textZone?: "left" | "right";
  imageRevision: number;
  previewImageUrl: string | null;
}

interface OrderView {
  id: string;
  productType: ProductType;
  lang: Lang;
  status: OrderStatus;
  progressStep: string;
  progressLabel: string;
  progressPercent: number;
  payload: Record<string, unknown>;
  result: {
    generationStage?: "preview_partial" | "finalizing" | "complete";
    title?: string;
    subtitle?: string;
    dedication?: string;
    modeUsed?: string;
    writerNotes?: string[];
    coverPreviewUrl?: string;
    previewPdfUrl?: string;
    pages?: SafeStoryPage[];
    scriptLines?: Record<string, string>;
    previewVideoUrl?: string;
    parentAdviceTitle?: string;
    parentAdviceText?: string;
  } | null;
  aiEditsUsed: number;
  aiEditsLimit: number;
  priceKopiykas: number;
  monoStatus?: string | null;
  receiptUrl?: string | null;
  customerEmail?: string | null;
  expiresAt?: string;
  retentionDays?: number;
  isExpired?: boolean;
  isSandboxPayment: boolean;
  telegramBotEnabled: boolean;
  downloadUrl: string | null;
  orderFeedback?: OrderFeedback;
}

function extractChildName(payload: Record<string, unknown> | undefined): string {
  if (!payload) return "";
  if (typeof payload.childName === "string" && payload.childName.trim()) {
    return payload.childName.trim();
  }
  const nested = payload.fields;
  if (nested && typeof nested === "object") {
    const rec = nested as Record<string, unknown>;
    if (typeof rec.childName === "string" && rec.childName.trim()) {
      return rec.childName.trim();
    }
    if (typeof rec.name === "string" && rec.name.trim()) {
      return rec.name.trim();
    }
  }
  return "";
}

export default function OrderPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const orderId = params.id;
  const accessToken = searchParams.get("token") || "";
  const { lang, l } = useLanguage();
  const isUk = lang === "uk";

  const [order, setOrder] = useState<OrderView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editingPage, setEditingPage] = useState<number | null>(null);
  const [draftHeading, setDraftHeading] = useState("");
  const [draftText, setDraftText] = useState("");
  const [aiTextPrompt, setAiTextPrompt] = useState("");
  const [aiImagePrompt, setAiImagePrompt] = useState("");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [sandboxInvoiceId, setSandboxInvoiceId] = useState<string | null>(null);
  const [checkoutEmail, setCheckoutEmail] = useState<string>("");
  const [telegramInfo, setTelegramInfo] = useState<string | null>(null);

  const request = useRef<AbortController | null>(null);
  const [retry, setRetry] = useState(0);
  const fetchOrder = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const timeout = setTimeout(() => controller.abort(), 25000);
    try {
      const qs = new URLSearchParams({ locale: lang });
      if (accessToken) qs.set("token", accessToken);
      const res = await fetch(`/api/orders/${orderId}?${qs}`, { cache: "no-store", signal: controller.signal });
      const data = await res.json();
      if (request.current !== controller) return;
      if (res.status === 403 || res.status === 404) {
        setRetry(0);
        setOrder(null);
        setLoadError(res.status === 403
          ? (lang === "ru" ? "Нет доступа к заказу." : "Немає доступу до замовлення.")
          : (lang === "ru" ? "Заказ не найден." : "Замовлення не знайдено."));
        return;
      }
      if (!res.ok) throw new Error(data.error || "Order not found");
      setLoadError(null);
      setRetry(0);
      setOrder(data);
      if (data.customerEmail) setCheckoutEmail(prev => prev || data.customerEmail);
    } catch {
      if (request.current !== controller) return;
      setRetry(n => n + 1);
      setLoadError(lang === "ru" ? "Нет связи с сервером. Повторяем запрос автоматически." : "Зв’язок із сервером перервано. Автоматично повторюємо запит.");
    } finally {
      clearTimeout(timeout);
      if (request.current === controller) request.current = null;
    }
  }, [orderId, accessToken, lang]);

  useEffect(() => {
    setOrder(null);
    setCheckoutEmail("");
    setRetry(0);
    setLoadError(null);
    void fetchOrder();
    return () => {
      request.current?.abort();
      request.current = null;
    };
  }, [fetchOrder]);

  useEffect(() => {
    const pendingPayment = order?.status === "preview_ready" &&
      !order.isSandboxPayment && ["created", "processing", "hold"].includes(order.monoStatus || "");
    if (!retry && !pendingPayment && order?.status !== "generating") return;
    const refresh = () => { if (!request.current) void fetchOrder(); };
    const timer = setTimeout(refresh, retry ? Math.min(15000, 2000 * retry) : pendingPayment ? 15000 : 2000);
    window.addEventListener("online", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [order, fetchOrder, retry]);

  const startEditPage = (p: SafeStoryPage) => {
    setEditingPage(p.pageNumber);
    setDraftHeading(p.heading);
    setDraftText(p.text);
    setAiTextPrompt("");
    setAiImagePrompt("");
    setActionError(null);
  };

  const runEditAction = async (
    action: "manual_text" | "ai_rewrite_text" | "ai_regenerate_image",
    pageNumber: number
  ) => {
    setBusyAction(`${action}_${pageNumber}`);
    setActionError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}/edit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          pageNumber,
          heading: draftHeading,
          text: draftText,
          instruction: action === "ai_rewrite_text" ? aiTextPrompt : aiImagePrompt,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Edit failed");
      await fetchOrder();
      setEditingPage(null);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Edit error");
    } finally {
      setBusyAction(null);
    }
  };

  const handleCheckout = async () => {
    setActionError(null);
    const trimmedEmail = checkoutEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      setActionError(
        isUk
          ? "Введіть коректний email, щоб отримати посилання на замовлення."
          : "Введите корректный email, чтобы получить ссылку на заказ."
      );
      return;
    }

    setBusyAction("checkout");
    try {
      const res = await fetch(`/api/orders/${orderId}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail, locale: lang }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Checkout error");

      if (data.alreadyPaid) {
        await fetchOrder();
        return;
      }

      if (data.sandbox) {
        setSandboxInvoiceId(data.invoiceId);
      } else if (data.pageUrl) {
        window.location.href = data.pageUrl;
      }
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Payment error");
    } finally {
      setBusyAction(null);
    }
  };

  const handleSandboxConfirm = async () => {
    setBusyAction("sandbox_pay");
    setActionError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}/sandbox-pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: checkoutEmail.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sandbox pay failed");
      setSandboxInvoiceId(null);
      await fetchOrder();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Sandbox pay failed");
    } finally {
      setBusyAction(null);
    }
  };

  const handleResumeFinalization = async () => {
    setBusyAction("resume_final");
    setActionError(null);
    try {
      const qs = accessToken ? `?token=${encodeURIComponent(accessToken)}` : "";
      const res = await fetch(`/api/orders/${orderId}/resume${qs}`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Resume failed");
      await fetchOrder();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Resume failed");
    } finally {
      setBusyAction(null);
    }
  };

  const handleCancelHeldPayment = async () => {
    setBusyAction("cancel_payment");
    setActionError(null);
    try {
      const qs = accessToken ? `?token=${encodeURIComponent(accessToken)}` : "";
      const res = await fetch(`/api/orders/${orderId}/cancel-payment${qs}`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Cancel failed");
      await fetchOrder();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Cancel failed");
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendToTelegram = async () => {
    setBusyAction("telegram");
    setTelegramInfo(null);
    setActionError(null);
    try {
      const qs = accessToken ? `?token=${encodeURIComponent(accessToken)}` : "";
      const res = await fetch(`/api/orders/${orderId}/telegram-link${qs}`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Telegram error");

      if (data.configured && data.url) {
        window.open(data.url, "_blank", "noopener,noreferrer");
        setTelegramInfo(
          isUk
            ? "Відкрито Telegram-бот. Натисніть Start у боті — ми надішлемо файл у ваш чат."
            : "Открыт Telegram-бот. Нажмите Start в боте — мы отправим файл в ваш чат."
        );
        let cancelled = false;
        const pollSequential = async (attempt: number) => {
          if (cancelled || attempt > 15) return;
          try {
            const syncRes = await fetch("/api/telegram/sync", { method: "POST" });
            const syncData = (await syncRes.json()) as {
              mode?: string;
              deliveredOrderIds?: string[];
            };
            if (syncData.mode === "webhook") {
              cancelled = true;
              return;
            }
            if (syncData.deliveredOrderIds?.includes(orderId)) {
              cancelled = true;
              setTelegramInfo(
                isUk
                  ? "Готово! Подарунок уже надіслано у ваш чат Telegram."
                  : "Готово! Подарок уже отправлен в ваш чат Telegram."
              );
              return;
            }
          } catch {
            // Ignore transient poll errors
          }
          if (!cancelled && attempt < 15) {
            setTimeout(() => void pollSequential(attempt + 1), 2000);
          }
        };
        setTimeout(() => void pollSequential(1), 1500);
      } else {
        setTelegramInfo(
          isUk
            ? "Доставка через Telegram зараз недоступна. Ви можете завантажити файл кнопкою вище."
            : "Доставка через Telegram сейчас недоступна. Вы можете скачать файл кнопкой выше."
        );
      }
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Telegram error");
    } finally {
      setBusyAction(null);
    }
  };

  /* ── Load Error ──────────────────────────────────────────────────────── */
  if (loadError && !order) {
    return (
      <div className="mx-auto max-w-[520px] py-14">
        <div className="space-y-4 rounded-[28px] border border-rose-200 bg-[var(--color-surface)] p-7 text-center shadow-[var(--shadow-card)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-extrabold text-[var(--color-ink)]">
            {isUk ? "Не вдалося відкрити замовлення" : "Не удалось открыть заказ"}
          </h1>
          <p className="text-sm text-[var(--color-ink-2)]">{loadError}</p>
          <button type="button" className="underline" onClick={() => void fetchOrder()}>
            {isUk ? "Спробувати ще раз" : "Повторить"}
          </button>
          <div className="pt-1">
            <Link href={l("/")} className="btn-primary px-6 py-3 text-sm">
              {isUk ? "На головну" : "На главную"}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  /* ── Initial Loading ─────────────────────────────────────────────────── */
  if (!order) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
        <Loader2 className="h-7 w-7 animate-spin text-[var(--color-sky-ink)]" />
        <span className="text-sm font-medium text-[var(--color-ink-2)]">
          {isUk ? "Завантажуємо замовлення…" : "Загружаем заказ…"}
        </span>
      </div>
    );
  }

  const isStorybook = order.productType === "storybook";
  const childName = extractChildName(order.payload);
  const priceUah = Math.round(order.priceKopiykas / 100);
  const requiresReserve =
    isStorybook && order.result?.generationStage !== "complete";
  const aiEditsRemaining = Math.max(0, order.aiEditsLimit - order.aiEditsUsed);
  const expiresLabel = order.expiresAt
    ? new Date(order.expiresAt).toLocaleDateString(isUk ? "uk-UA" : "ru-RU")
    : null;
  const createHref = l(isStorybook ? "/create/storybook" : "/create/video");
  const isPaid = order.status === "paid";

  /* ── STATE 1: GENERATING ─────────────────────────────────────────────── */
  if (order.status === "generating") {
    const pct = Math.max(1, Math.min(99, order.progressPercent || 10));
    const isFinalizingBook =
      isStorybook && order.result?.generationStage === "finalizing";

    const stages = isStorybook
      ? isFinalizingBook
        ? [
            {
              label: isUk ? "Перевіряємо збережені сторінки" : "Проверяем сохранённые страницы",
              threshold: 25,
            },
            {
              label: isUk ? "Домальовуємо решту ілюстрацій" : "Дорисовываем оставшиеся иллюстрации",
              threshold: 75,
            },
            {
              label: isUk ? "Збираємо фінальний PDF для друку" : "Собираем финальный PDF для печати",
              threshold: 95,
            },
          ]
        : [
            {
              label: isUk ? "Пишемо персональну історію" : "Пишем персональную историю",
              threshold: 35,
            },
            {
              label: isUk ? "Малюємо обкладинку та перші сторінки" : "Рисуем обложку и первые страницы",
              threshold: 80,
            },
            {
              label: isUk ? "Готуємо прев'ю казки" : "Готовим превью сказки",
              threshold: 95,
            },
          ]
      : [
          {
            label: isUk ? "Озвучуємо ім'я та похвалу" : "Озвучиваем имя и похвалу",
            threshold: 35,
          },
          {
            label: isUk ? "Вписуємо фото у Книгу добрих справ" : "Вписываем фото в Книгу добрых дел",
            threshold: 75,
          },
          {
            label: isUk ? "Збираємо прев'ю ролика" : "Собираем превью ролика",
            threshold: 95,
          },
        ];

    const activeStageIdx = stages.findIndex((s) => pct < s.threshold);
    const resolvedActiveIdx = activeStageIdx === -1 ? stages.length - 1 : activeStageIdx;

    return (
      <div className="mx-auto max-w-[540px] space-y-6 pb-16 pt-6 sm:pt-10">
        <header className="space-y-3 text-center">
          <div className="relative mx-auto inline-flex items-center justify-center">
            <span
              aria-hidden="true"
              className={`absolute -inset-2.5 animate-pulse rounded-[26px] ${
                isStorybook
                  ? "bg-[var(--color-butter-bg)]"
                  : "bg-[var(--color-sky-bg)]"
              }`}
            />
            <span className="relative">
              {isStorybook ? (
                <IconStorybook className="h-14 w-14" />
              ) : (
                <IconVideoGift className="h-14 w-14" />
              )}
            </span>
          </div>

          {childName && (
            <div className="pt-1">
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${
                  isStorybook
                    ? "bg-[var(--color-butter-bg)] text-[var(--color-butter-ink)]"
                    : "bg-[var(--color-sky-bg)] text-[var(--color-sky-ink)]"
                }`}
              >
                {childName}
              </span>
            </div>
          )}

          <h1 className="font-display text-2xl font-extrabold leading-tight text-[var(--color-ink)] sm:text-[1.95rem]">
            {isStorybook
              ? isFinalizingBook
                ? isUk
                  ? "Домальовуємо вашу казку"
                  : "Дорисовываем вашу сказку"
                : isUk
                ? "Створюємо іменну казку"
                : "Создаём именную сказку"
              : order.payload.templateSlug === "santa-letter"
              ? (isUk ? "Санта готує привітання" : "Санта готовит поздравление")
              : isUk
              ? "Святий Миколай готує привітання"
              : "Святой Николай готовит поздравление"}
          </h1>
        </header>

        <div className="space-y-5 rounded-[26px] border border-[var(--color-rule)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-card)] sm:p-7">
          {/* Live progress bar */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="font-semibold text-[var(--color-ink)]">
                {order.progressLabel ||
                  (isUk ? "Працюємо над подарунком…" : "Работаем над подарком…")}
              </span>
              <span
                className={`shrink-0 font-mono text-xs font-bold tabular-nums ${
                  isStorybook
                    ? "text-[var(--color-butter-ink)]"
                    : "text-[var(--color-sky-ink)]"
                }`}
              >
                {pct}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-paper-2)]">
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${
                  isStorybook
                    ? "bg-[var(--color-accent)]"
                    : "bg-[var(--color-sky-ink)]"
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {loadError && <p role="status" className="text-sm">{loadError}</p>}
          {!isStorybook && <VideoNotice key={orderId} id={orderId} />}
          {/* Human 3-step checklist */}
          <ul className="space-y-3 border-t border-[var(--color-rule-2)] pt-4">
            {stages.map((st, idx) => {
              const isDone = idx < resolvedActiveIdx;
              const isCurrent = idx === resolvedActiveIdx;
              return (
                <li key={idx} className="flex items-center gap-3 text-sm">
                  {isDone ? (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-sage-bg)] text-[var(--color-sage-ink)]">
                      <Check className="h-3.5 w-3.5 stroke-[2.6]" />
                    </span>
                  ) : isCurrent ? (
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                        isStorybook
                          ? "bg-[var(--color-butter-bg)] text-[var(--color-butter-ink)]"
                          : "bg-[var(--color-sky-bg)] text-[var(--color-sky-ink)]"
                      }`}
                    >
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
                    {st.label}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="space-y-1 text-center text-xs text-[var(--color-muted)]">
          <p>
            {isStorybook
              ? isUk
                ? "Зазвичай це займає 1–2 хвилини · сторінка оновиться автоматично"
                : "Обычно это занимает 1–2 минуты · страница обновится автоматически"
              : isUk
              ? "Зазвичай це займає ~40 секунд · сторінка оновиться автоматично"
              : "Обычно это занимает ~40 секунд · страница обновится автоматически"}
          </p>
          <p className="font-mono text-[11px] opacity-65">#{order.id}</p>
        </div>
      </div>
    );
  }

  /* ── STATE 2: FAILED / RECOVERY ──────────────────────────────────────── */
  if (order.status === "failed") {
    const isReversed = order.monoStatus === "reversed";
    const isHeldOrPaid =
      order.monoStatus === "hold" || order.monoStatus === "success";

    return (
      <div className="mx-auto max-w-[540px] space-y-5 pb-16 pt-8">
        {actionError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{actionError}</span>
          </div>
        )}

        <div className="space-y-5 rounded-[28px] border border-[var(--color-rule)] bg-[var(--color-surface)] p-7 shadow-[var(--shadow-card)] sm:p-8">
          {isReversed ? (
            <>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-sage-bg)] text-[var(--color-sage-ink)]">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div className="space-y-2">
                <h1 className="font-display text-2xl font-extrabold text-[var(--color-ink)]">
                  {isUk
                    ? "Замовлення скасовано, кошти розблоковано"
                    : "Заказ отменён, средства разблокированы"}
                </h1>
                <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                  {isUk
                    ? "Холд/оплату за цим замовленням скасовано — кошти повернуться на вашу картку автоматично. Ви можете створити новий подарунок будь-коли."
                    : "Холд/оплата по этому заказу отменены — средства автоматически вернутся на вашу карту. Вы можете создать новый подарок в любой момент."}
                </p>
              </div>
              <Link href={createHref} className="btn-primary h-12 px-6 text-sm">
                <RefreshCw className="h-4 w-4" />
                {isUk ? "Створити нове замовлення" : "Создать новый заказ"}
              </Link>
            </>
          ) : isHeldOrPaid ? (
            <>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-butter-bg)] text-[var(--color-butter-ink)]">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div className="space-y-2">
                <h1 className="font-display text-2xl font-extrabold text-[var(--color-ink)]">
                  {isUk
                    ? "Ваші кошти у безпеці — можна завершити в один клік"
                    : "Ваши средства в безопасности — можно завершить в один клик"}
                </h1>
                <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                  {order.monoStatus === "hold"
                    ? isUk
                      ? "Під час домальовування решти сторінок сервіс тимчасово не відповів. Кошти НЕ списані (лише зарезервовані на картці), а вже готові сторінки збережено."
                      : "Во время дорисовывания оставшихся страниц сервис временно не ответил. Средства НЕ списаны (лишь зарезервированы на карте), а уже готовые страницы сохранены."
                    : isUk
                    ? "Ми бачимо вашу оплату, але частина сторінок ще не завершилася через тимчасовий збій. Вже готові сторінки збережено — можна продовжити або повернути кошти."
                    : "Мы видим вашу оплату, но часть страниц не завершилась из-за временного сбоя. Уже готовые страницы сохранены — можно продолжить или вернуть средства."}
                </p>
              </div>

              <div className="flex flex-col gap-3 pt-1 sm:flex-row">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => void handleResumeFinalization()}
                  className="btn-primary h-12 px-6 text-sm disabled:opacity-55"
                >
                  {busyAction === "resume_final" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4" />
                  )}
                  {isUk
                    ? "Догенерувати решту сторінок"
                    : "Догенерировать оставшиеся страницы"}
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => void handleCancelHeldPayment()}
                  className="btn-secondary h-12 px-5 text-xs disabled:opacity-55"
                >
                  {busyAction === "cancel_payment" && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  {isUk
                    ? "Скасувати і розблокувати кошти"
                    : "Отменить и вернуть средства"}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
                <AlertCircle className="h-6 w-6" />
              </div>
              <div className="space-y-2">
                <h1 className="font-display text-2xl font-extrabold text-[var(--color-ink)]">
                  {isUk
                    ? "Тимчасова технічна помилка"
                    : "Временная техническая ошибка"}
                </h1>
                <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                  {isStorybook
                    ? isUk
                      ? "Під час створення казки сервіс тимчасово не відповів. Спробуйте створити казку ще раз — зазвичай повторна спроба проходить успішно."
                      : "Во время создания сказки сервис временно не ответил. Попробуйте создать сказку ещё раз — обычно повторная попытка проходит успешно."
                    : isUk
                    ? "Під час створення відеопривітання сталася тимчасова помилка. Спробуйте оформити замовлення ще раз."
                    : "Во время создания видеопоздравления произошла временная ошибка. Попробуйте оформить заказ ещё раз."}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href={createHref} className="btn-primary h-12 px-6 text-sm">
                  <RefreshCw className="h-4 w-4" />
                  {isUk ? "Спробувати ще раз" : "Попробовать ещё раз"}
                </Link>
                <Link href={l("/")} className="btn-secondary h-12 px-5 text-sm">
                  {isUk ? "На головну" : "На главную"}
                </Link>
              </div>
            </>
          )}

        </div>

        <p className="text-center font-mono text-[11px] text-[var(--color-muted)]">
          #{order.id}
        </p>
      </div>
    );
  }

  /* ── STATE 3 & 4: PREVIEW READY OR PAID ──────────────────────────────── */
  const isPaidVideo = !isStorybook && isPaid && Boolean(order.downloadUrl);
  const videoSrc = isPaidVideo
    ? `${order.downloadUrl}&inline=1`
    : order.result?.previewVideoUrl;

  const rawLines = order.result?.scriptLines || {};
  const displayLines = (() => {
    if (
      rawLines.line_01 &&
      (rawLines.line_03 || rawLines.line_04b || rawLines.line_07_1)
    ) {
      return [rawLines.line_03, rawLines.line_04b, rawLines.line_07_1].filter(
        (v): v is string => typeof v === "string" && v.trim().length > 0
      );
    }
    return Object.values(rawLines).filter(
      (v): v is string => typeof v === "string" && v.trim().length > 0
    );
  })();

  const pageHeading = (() => {
    if (isStorybook) {
      return (
        order.result?.title ||
        (isPaid
          ? isUk
            ? "Ваша іменна казка готова!"
            : "Ваша именная сказка готова!"
          : isUk
          ? "Прев'ю вашої казки"
          : "Превью вашей сказки")
      );
    }
    if (isPaid) {
      return isUk ? "Відеопривітання готове!" : "Видеопоздравление готово!";
    }
    return isUk
      ? "Подивіться прев'ю привітання"
      : "Посмотрите превью поздравления";
  })();

  const retentionDays = order.retentionDays || 30;

  return (
    <div className="mx-auto max-w-[1040px] space-y-6 pb-16 pt-2 sm:pt-5">
      {/* Open Editorial Header directly on warm cream canvas */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {isPaid ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-sage-bg)] px-3 py-1 text-xs font-bold text-[var(--color-sage-ink)]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {isUk ? "Оплачено" : "Оплачено"}
              </span>
            ) : (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                  isStorybook
                    ? "bg-[var(--color-butter-bg)] text-[var(--color-butter-ink)]"
                    : "bg-[var(--color-sky-bg)] text-[var(--color-sky-ink)]"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {isUk ? "Безкоштовне прев'ю готове" : "Бесплатное превью готово"}
              </span>
            )}

            {childName && (
              <span className="rounded-full border border-[var(--color-rule)] bg-[var(--color-surface)] px-3 py-1 text-xs font-semibold text-[var(--color-ink-2)]">
                {childName}
              </span>
            )}

            {expiresLabel && (
              <span className="inline-flex items-center gap-1 text-xs text-[var(--color-muted)]">
                <Clock className="h-3.5 w-3.5" />
                {isUk ? `До ${expiresLabel}` : `До ${expiresLabel}`}
              </span>
            )}
          </div>

          <h1 className="font-display text-2xl font-extrabold leading-tight tracking-[-0.02em] text-[var(--color-ink)] sm:text-[2.1rem]">
            {pageHeading}
          </h1>
        </div>

        {order.status === "preview_ready" && isStorybook && (
          <button
            type="button"
            onClick={() => setEditMode((v) => !v)}
            className={`btn-secondary px-4 py-2.5 text-xs ${
              editMode
                ? "!border-[var(--color-butter-ink)] !bg-[var(--color-butter-bg)] !text-[var(--color-ink)]"
                : ""
            }`}
          >
            <Edit3 className="h-3.5 w-3.5 text-[var(--color-butter-ink)]" />
            {editMode
              ? isUk
                ? "Завершити редагування"
                : "Завершить редактирование"
              : isUk
              ? "Редагувати текст або малюнки"
              : "Редактировать текст или рисунки"}
          </button>
        )}
      </header>

      {/* Main 2-column Studio Layout: Left = Gift Preview / Player, Right = Sticky Action Card */}
      <div className="grid items-start gap-7 lg:grid-cols-[1.52fr_1fr]">
        {/* ── LEFT COLUMN: PREVIEW / RESULT ───────────────────────────── */}
        <div className="min-w-0 space-y-5">
          {/* VIDEO PREVIEW OR PAID HD VIDEO */}
          {!isStorybook && order.result && (
            <>
              <div className="space-y-3">
                {videoSrc && (
                  <div className="overflow-hidden rounded-[22px] border border-[var(--color-rule)] bg-[#14110f] shadow-[var(--shadow-card)]">
                    <video
                      key={videoSrc}
                      controls
                      controlsList={isPaidVideo ? undefined : "nodownload"}
                      onContextMenu={isPaidVideo ? undefined : (event) => event.preventDefault()}
                      playsInline
                      preload="metadata"
                      src={videoSrc}
                      className="aspect-video w-full object-contain"
                    />
                  </div>
                )}

                <div className="flex items-center gap-2 text-xs text-[var(--color-ink-2)]">
                  {isPaidVideo ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-sage-ink)]" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--color-sky-ink)]" />
                  )}
                  <span>
                    {isPaidVideo
                      ? isUk
                        ? "Повна HD-версія без водяних знаків — можна переглядати тут або завантажити."
                        : "Полная HD-версия без водяных знаков — можно смотреть здесь или скачать."
                      : isUk
                        ? <>Це прев’ю в низькій якості та з водяним знаком. Після оплати одразу відкриється чисте <strong>HD-відео</strong>.</>
                        : <>Это превью в низком качестве и с водяным знаком. После оплаты сразу откроется чистое <strong>HD-видео</strong>.</>}
                  </span>
                </div>
              </div>
            </>
          )}

          {/* STORYBOOK PREVIEW & EDITOR */}
          {isStorybook && order.result && (
            <div className="space-y-5">
              {/* Info & Preview PDF strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[var(--color-butter-border)] bg-[var(--color-butter-bg)]/70 px-4 py-3 text-xs text-[var(--color-ink-2)]">
                <div className="flex items-center gap-2">
                  {isPaid ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-sage-ink)]" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--color-butter-ink)]" />
                  )}
                  <span>
                    {isPaid
                      ? isUk
                        ? "Замовлення оплачено — чистий PDF готовий до завантаження."
                        : "Заказ оплачен — чистый PDF готов к скачиванию."
                      : order.result.generationStage === "preview_partial"
                      ? isUk
                        ? `У прев'ю відкрито обкладинку, 2 перші ілюстрації та весь текст. Решта домалюється після резерву. ІІ-правок: ${aiEditsRemaining}/${order.aiEditsLimit}.`
                        : `В превью открыты обложка, 2 первые иллюстрации и весь текст. Остальные дорисовываются после резерва. ИИ-правок: ${aiEditsRemaining}/${order.aiEditsLimit}.`
                      : isUk
                      ? `Прев'ю з водяним знаком. ІІ-правок: ${aiEditsRemaining}/${order.aiEditsLimit}.`
                      : `Превью с водяным знаком. ИИ-правок: ${aiEditsRemaining}/${order.aiEditsLimit}.`}
                  </span>
                </div>

                {order.result.previewPdfUrl && !isPaid && (
                  <a
                    href={order.result.previewPdfUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-butter-border)] bg-[var(--color-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-ink)] transition hover:border-[var(--color-butter-ink)]"
                  >
                    <FileText className="h-3.5 w-3.5 text-[var(--color-butter-ink)]" />
                    {isUk ? "Прев'ю PDF" : "Превью PDF"}
                  </a>
                )}
              </div>

              {/* Cover Card */}
              {order.result.coverPreviewUrl && (
                <div className="grid items-center gap-5 rounded-[22px] border border-[var(--color-rule)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)] sm:grid-cols-[200px_1fr]">
                  <img
                    src={order.result.coverPreviewUrl}
                    alt="Cover preview"
                    className="w-full rounded-2xl border border-[var(--color-rule)] object-cover shadow-sm"
                  />
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.07em] text-[var(--color-butter-ink)]">
                      {isUk ? "Обкладинка" : "Обложка"}
                    </span>
                    <h2 className="font-display text-xl font-extrabold text-[var(--color-ink)] sm:text-2xl">
                      {order.result.title}
                    </h2>
                    {order.result.subtitle && (
                      <p className="text-sm text-[var(--color-ink-2)]">
                        {order.result.subtitle}
                      </p>
                    )}
                    {order.result.dedication && (
                      <p className="pt-1 text-xs italic text-[var(--color-butter-ink)]">
                        «{order.result.dedication}»
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Pages */}
              <div className="space-y-4">
                {order.result.pages?.map((p) => {
                  const isEditingThis = editingPage === p.pageNumber;
                  return (
                    <div
                      key={p.pageNumber}
                      className="book-page-texture space-y-4 rounded-[22px] border border-[var(--color-butter-border)] p-5 shadow-[var(--shadow-card)]"
                    >
                      <div className="grid items-center gap-5 sm:grid-cols-2">
                        {p.previewImageUrl ? (
                          <img
                            src={`${p.previewImageUrl}&r=${p.imageRevision}`}
                            alt={`Page ${p.pageNumber}`}
                            className="w-full rounded-2xl border border-[var(--color-rule)] object-cover shadow-xs"
                          />
                        ) : (
                          <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--color-butter-border)] bg-[var(--color-surface)]/75 p-5 text-center">
                            <Lock className="h-5 w-5 text-[var(--color-butter-ink)]" />
                            <div className="text-sm font-bold text-[var(--color-ink)]">
                              {isUk
                                ? `Ілюстрація сторінки ${p.pageNumber}`
                                : `Иллюстрация страницы ${p.pageNumber}`}
                            </div>
                            <p className="max-w-[24ch] text-xs text-[var(--color-muted)]">
                              {isUk
                                ? "Домалюється одразу після резерву — текст можна читати й правити вже зараз"
                                : "Дорисуется сразу после резерва — текст можно читать и править уже сейчас"}
                            </p>
                          </div>
                        )}

                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-bold text-[var(--color-butter-ink)]">
                              {isUk
                                ? `Сторінка ${p.pageNumber}`
                                : `Страница ${p.pageNumber}`}
                            </span>
                            {editMode && order.status === "preview_ready" && (
                              <button
                                type="button"
                                onClick={() =>
                                  isEditingThis ? setEditingPage(null) : startEditPage(p)
                                }
                                className="inline-flex items-center gap-1 rounded-full border border-[var(--color-butter-border)] bg-[var(--color-surface)] px-3 py-1 text-xs font-semibold text-[var(--color-ink)] transition hover:border-[var(--color-butter-ink)]"
                              >
                                <Edit3 className="h-3 w-3 text-[var(--color-butter-ink)]" />
                                {isEditingThis
                                  ? isUk
                                    ? "Закрити"
                                    : "Закрыть"
                                  : isUk
                                  ? "Змінити"
                                  : "Изменить"}
                              </button>
                            )}
                          </div>
                          <h3 className="font-display text-lg font-extrabold text-[var(--color-ink)]">
                            {p.heading}
                          </h3>
                          <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                            {p.text}
                          </p>
                        </div>
                      </div>

                      {isEditingThis && order.status === "preview_ready" && (
                        <div className="grid gap-4 border-t border-[var(--color-butter-border)] pt-4 md:grid-cols-2">
                          <div className="space-y-2.5 rounded-2xl border border-[var(--color-rule)] bg-[var(--color-surface)] p-4">
                            <div className="text-xs font-bold text-[var(--color-ink)]">
                              {isUk
                                ? "Ручне редагування тексту (безкоштовно)"
                                : "Ручное редактирование текста (бесплатно)"}
                            </div>
                            <input
                              value={draftHeading}
                              onChange={(e) => setDraftHeading(e.target.value)}
                              className="w-full rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)]/50 px-3 py-2 text-xs text-[var(--color-ink)] focus:border-[var(--color-butter-ink)] focus:outline-none"
                            />
                            <textarea
                              rows={4}
                              value={draftText}
                              onChange={(e) => setDraftText(e.target.value)}
                              className="w-full rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)]/50 px-3 py-2 text-xs leading-relaxed text-[var(--color-ink)] focus:border-[var(--color-butter-ink)] focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={busyAction !== null}
                              onClick={() => void runEditAction("manual_text", p.pageNumber)}
                              className="btn-secondary px-4 py-2 text-xs"
                            >
                              {busyAction === `manual_text_${p.pageNumber}`
                                ? "…"
                                : isUk
                                ? "Зберегти текст"
                                : "Сохранить текст"}
                            </button>
                          </div>

                          <div className="space-y-3 rounded-2xl border border-[var(--color-butter-border)] bg-[var(--color-surface)] p-4">
                            <div className="text-xs font-bold text-[var(--color-butter-ink)]">
                              {isUk
                                ? `ІІ-правки (залишилось ${aiEditsRemaining}/${order.aiEditsLimit})`
                                : `ИИ-правки (осталось ${aiEditsRemaining}/${order.aiEditsLimit})`}
                            </div>

                            <div className="space-y-2">
                              <input
                                value={aiTextPrompt}
                                onChange={(e) => setAiTextPrompt(e.target.value)}
                                placeholder={
                                  isUk
                                    ? "Що змінити в тексті? (напр. зроби смішніше)"
                                    : "Что изменить в тексте? (напр. сделай смешнее)"
                                }
                                className="w-full rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)]/50 px-3 py-2 text-xs text-[var(--color-ink)] focus:border-[var(--color-butter-ink)] focus:outline-none"
                              />
                              <button
                                type="button"
                                disabled={aiEditsRemaining <= 0 || busyAction !== null}
                                onClick={() =>
                                  void runEditAction("ai_rewrite_text", p.pageNumber)
                                }
                                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-butter-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--color-butter-ink)] transition hover:brightness-95 disabled:opacity-45"
                              >
                                <Wand2 className="h-3.5 w-3.5" />
                                {busyAction === `ai_rewrite_text_${p.pageNumber}`
                                  ? "…"
                                  : isUk
                                  ? "Переписати через ІІ"
                                  : "Переписать через ИИ"}
                              </button>
                            </div>

                            {p.previewImageUrl ? (
                              <div className="space-y-2 border-t border-[var(--color-rule-2)] pt-3">
                                <input
                                  value={aiImagePrompt}
                                  onChange={(e) => setAiImagePrompt(e.target.value)}
                                  placeholder={
                                    isUk
                                      ? "Що поправити на малюнку?"
                                      : "Что поправить на рисунке?"
                                  }
                                  className="w-full rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)]/50 px-3 py-2 text-xs text-[var(--color-ink)] focus:border-[var(--color-butter-ink)] focus:outline-none"
                                />
                                <button
                                  type="button"
                                  disabled={aiEditsRemaining <= 0 || busyAction !== null}
                                  onClick={() =>
                                    void runEditAction("ai_regenerate_image", p.pageNumber)
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-butter-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--color-butter-ink)] transition hover:brightness-95 disabled:opacity-45"
                                >
                                  <ImageIcon className="h-3.5 w-3.5" />
                                  {busyAction === `ai_regenerate_image_${p.pageNumber}` ? (
                                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                                  ) : isUk ? (
                                    "Перегенерувати малюнок"
                                  ) : (
                                    "Перегенерировать рисунок"
                                  )}
                                </button>
                              </div>
                            ) : (
                              <p className="border-t border-[var(--color-rule-2)] pt-2.5 text-[11px] text-[var(--color-muted)]">
                                {isUk
                                  ? "Малюнок цієї сторінки згенерується після резерву; зараз можна правити текст."
                                  : "Рисунок этой страницы сгенерируется после резерва; сейчас можно править текст."}
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ── RIGHT COLUMN (STICKY): CHECKOUT OR GIFT DELIVERY ────────── */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          {order.status === "preview_ready" && (
            <>
              <div className="space-y-5 rounded-[26px] border border-[var(--color-rule)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-card)]">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-lg font-extrabold leading-snug text-[var(--color-ink)]">
                      {isStorybook
                        ? isUk
                          ? "Отримати повний PDF"
                          : "Получить полный PDF"
                        : isUk
                        ? "Отримати чисте HD-відео"
                        : "Получить чистое HD-видео"}
                    </h2>
                  </div>

                  <PriceTicket
                    variant={isStorybook ? "butter" : "sky"}
                    cutoutBgClass="bg-[var(--color-surface)]"
                    price={`${priceUah} ₴`}
                    details={
                      <div className="space-y-0.5">
                        <div className="font-semibold text-[var(--color-ink)]">
                          {isUk ? "Разова оплата" : "Разовая оплата"}
                        </div>
                        <div className="text-[var(--color-muted)]">
                          {isUk
                            ? `Зберігання ${retentionDays} дн.`
                            : `Хранение ${retentionDays} дн.`}
                        </div>
                      </div>
                    }
                  />
                </div>

                {/* Clear value points */}
                <ul className="space-y-2 text-[13px] text-[var(--color-ink-2)]">
                  {(isStorybook
                    ? [
                        isUk
                          ? "Усі ілюстрації без водяного знака"
                          : "Все иллюстрации без водяного знака",
                        isUk
                          ? "PDF високої якості для друку та екрана"
                          : "PDF высокого качества для печати и экрана",
                        isUk
                          ? "Доставка на email та у Telegram"
                          : "Доставка на email и в Telegram",
                      ]
                    : [
                        isUk
                          ? <>Чисте відео у форматі <strong>HD 720p</strong> без водяного знака</>
                          : <>Чистое видео в формате <strong>HD 720p</strong> без водяного знака</>,
                        isUk
                          ? "Скачування MP4 та доставка в Telegram"
                          : "Скачивание MP4 и доставка в Telegram",
                        isUk
                          ? `Доступ за посиланням ${retentionDays} днів`
                          : `Доступ по ссылке ${retentionDays} дней`,
                      ]
                  ).map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-sage-ink)]" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>

                {/* Email input */}
                <div className="space-y-1.5 border-t border-[var(--color-rule-2)] pt-4">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-ink)]">
                    <Mail className="h-3.5 w-3.5 text-[var(--color-muted)]" />
                    {isUk
                      ? "Email для посилання та чека"
                      : "Email для ссылки и чека"}
                    <span className="text-[var(--color-accent)]">*</span>
                  </label>
                  <input
                    type="email"
                    value={checkoutEmail}
                    onChange={(e) => {
                      setCheckoutEmail(e.target.value);
                      if (actionError) setActionError(null);
                    }}
                    placeholder="name@example.com"
                    className="h-11.5 w-full rounded-[14px] border border-[var(--color-rule)] bg-[var(--color-paper)]/45 px-3.5 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-muted)]/70 transition focus:border-[var(--color-sky-ink)] focus:bg-[var(--color-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--color-sky-ink)]/15"
                  />
                </div>

                {actionError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <span>{actionError}</span>
                  </div>
                )}

                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled={busyAction === "checkout"}
                    onClick={() => void handleCheckout()}
                    className="btn-primary h-[52px] w-full px-6 text-[15px] disabled:opacity-55"
                  >
                    {busyAction === "checkout" ? (
                      <Loader2 className="h-4.5 w-4.5 animate-spin" />
                    ) : (
                      <CreditCard className="h-4.5 w-4.5" />
                    )}
                    <span>
                      {requiresReserve
                        ? isUk
                          ? `Підтвердити резерв ${priceUah} ₴`
                          : `Подтвердить резерв ${priceUah} ₴`
                        : isUk
                        ? `Оплатити ${priceUah} ₴`
                        : `Оплатить ${priceUah} ₴`}
                    </span>
                    {busyAction !== "checkout" && <ArrowRight className="h-4.5 w-4.5" />}
                  </button>

                  <p className="text-center text-[11.5px] leading-snug text-[var(--color-muted)]">
                    {requiresReserve
                      ? isUk
                        ? "Банк спише кошти лише після готовності повного PDF · Plata by mono"
                        : "Банк спишет деньги только после готовности полного PDF · Plata by mono"
                      : isUk
                      ? "Карткою, Apple Pay або Google Pay · Plata by mono"
                      : "Картой, Apple Pay или Google Pay · Plata by mono"}
                  </p>
                </div>

                {/* Sandbox Checkout Confirmation (light mode) */}
                {sandboxInvoiceId && (
                  <div className="space-y-3 rounded-2xl border border-[var(--color-butter-border)] bg-[var(--color-butter-bg)] p-4">
                    <div className="text-xs font-bold text-[var(--color-butter-ink)]">
                      Plata by mono — Sandbox ({sandboxInvoiceId})
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--color-ink-2)]">
                      {isUk
                        ? `Тестовий режим. Підтвердіть оплату ${priceUah} ₴, щоб розблокувати чистий файл.`
                        : `Тестовый режим. Подтвердите оплату ${priceUah} ₴, чтобы разблокировать чистый файл.`}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyAction === "sandbox_pay"}
                        onClick={() => void handleSandboxConfirm()}
                        className="btn-primary h-10 flex-1 px-4 text-xs"
                      >
                        {busyAction === "sandbox_pay" && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        {isUk ? "Підтвердити тест-оплату" : "Подтвердить тест-оплату"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSandboxInvoiceId(null)}
                        className="btn-secondary h-10 px-3.5 text-xs"
                      >
                        {isUk ? "Скасувати" : "Отмена"}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col items-center gap-1.5 text-center">
                <Link
                  href={createHref}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-muted)] transition hover:text-[var(--color-ink)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {isUk
                    ? "Помітили помилку? Створити заново"
                    : "Заметили опечатку? Создать заново"}
                </Link>
                <span className="font-mono text-[11px] text-[var(--color-muted)]/70">
                  #{order.id}
                </span>
              </div>
            </>
          )}

          {/* PAID GIFT DELIVERY CARD */}
          {isPaid && (
            <>
              <div className="space-y-5 rounded-[26px] border border-[var(--color-sage-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-card)]">
                <div className="flex items-center gap-3.5">
                  <IconStepReceive className="h-12 w-12 shrink-0" />
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-extrabold leading-snug text-[var(--color-ink)]">
                      {isUk ? "Подарунок готовий" : "Подарок готов"}
                    </h2>
                    <p className="text-xs text-[var(--color-ink-2)]">
                      {expiresLabel
                        ? isUk
                          ? `Зберігається до ${expiresLabel}`
                          : `Хранится до ${expiresLabel}`
                        : isUk
                        ? "Можна завантажити прямо зараз"
                        : "Можно скачать прямо сейчас"}
                    </p>
                  </div>
                </div>

                {actionError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <span>{actionError}</span>
                  </div>
                )}

                <div className="space-y-2.5">
                  {order.downloadUrl && (
                    <a
                      href={order.downloadUrl}
                      className="btn-primary h-[52px] w-full px-5 text-[15px]"
                    >
                      <Download className="h-4.5 w-4.5" />
                      <span>
                        {isStorybook
                          ? isUk
                            ? "Завантажити чистий PDF"
                            : "Скачать чистый PDF"
                          : isUk
                          ? "Завантажити HD-відео (MP4)"
                          : "Скачать HD-видео (MP4)"}
                      </span>
                    </a>
                  )}

                  {order.telegramBotEnabled && order.downloadUrl && (
                    <button
                      type="button"
                      disabled={busyAction === "telegram"}
                      onClick={() => void handleSendToTelegram()}
                      className="inline-flex h-[48px] w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-[#B6D5EC] bg-[#E3F1FB] px-5 text-sm font-semibold text-[#1D5A85] transition hover:-translate-y-[1.5px] hover:border-[#246794] hover:bg-[#D5E9F8] active:translate-y-0 disabled:opacity-55"
                    >
                      {busyAction === "telegram" ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      <span>
                        {isUk ? "Надіслати в Telegram" : "Отправить в Telegram"}
                      </span>
                    </button>
                  )}
                </div>

                {telegramInfo && (
                  <div className="rounded-xl border border-[var(--color-sky-border)] bg-[var(--color-sky-bg)]/70 px-3.5 py-2.5 text-xs leading-relaxed text-[var(--color-ink)]">
                    {telegramInfo}
                  </div>
                )}

                <div className="space-y-2 border-t border-[var(--color-rule-2)] pt-4 text-xs">
                  {!order.isSandboxPayment && (
                    <ReceiptDownload
                      href={`/api/orders/${orderId}/receipt${
                        accessToken ? `?token=${encodeURIComponent(accessToken)}` : ""
                      }`}
                      className="font-semibold text-[var(--color-ink-2)] underline decoration-[var(--color-rule)] underline-offset-4 transition hover:text-[var(--color-ink)] disabled:opacity-50"
                    />
                  )}
                  <div>
                    <Link
                      href={l("/my-orders")}
                      className="font-semibold text-[var(--color-ink-2)] underline decoration-[var(--color-rule)] underline-offset-4 transition hover:text-[var(--color-ink)]"
                    >
                      {isUk ? "Усі мої замовлення" : "Все мои заказы"}
                    </Link>
                  </div>
                </div>
              </div>

              <p className="text-center font-mono text-[11px] text-[var(--color-muted)]/70">
                #{order.id}
              </p>
            </>
          )}
        </aside>
      </div>

      {isPaid && !isStorybook && order.orderFeedback && <OrderFeedbackCard {...order.orderFeedback} />}

      {/* Full-width bottom blocks under both columns (for video orders) */}
      {!isStorybook && order.result && (
        <div className="space-y-4">
          <div className="flex items-start gap-3.5 rounded-[20px] border border-[var(--color-butter-border)] bg-[var(--color-butter-bg)] p-4.5 text-[13.5px] leading-relaxed text-[var(--color-ink)]">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--color-surface)] text-[var(--color-butter-ink)] shadow-2xs">
              <Gift className="h-4 w-4" />
            </span>
            <div>
              <strong className="font-bold text-[var(--color-ink)]">
                {order.result.parentAdviceTitle ||
                  (isUk
                    ? "Порада перед показом дитині:"
                    : "Совет перед показом ребёнку:")}
              </strong>{" "}
              <span className="text-[var(--color-ink-2)]">
                {order.result.parentAdviceText || (order.payload.templateSlug === "santa-letter" ? (isUk ? "Підготуйте подарунок заздалегідь, щоб вручити дитині після перегляду." : "Подготовьте подарок заранее, чтобы вручить его после просмотра.") : null) ||
                  (isUk
                    ? "у відео Миколай показує подарунок у коробці. Радимо заздалегідь підготувати сюрприз і вручити його дитині одразу після перегляду зі словами, що цей подарунок передав Святий Миколай."
                    : "в видео Николай показывает подарок в коробке. Рекомендуем заранее подготовить сюрприз и вручить его ребёнку сразу после просмотра со словами, что этот подарок передал Святой Николай.")}
              </span>
            </div>
          </div>

          {displayLines.length > 0 && (
            <details className="group rounded-[18px] border border-[var(--color-rule)] bg-[var(--color-surface)] px-4.5 py-3.5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-[var(--color-ink)]">
                <span>
                  {isUk
                    ? "Текст персональних реплік у відео"
                    : "Текст персональных реплик в видео"}
                </span>
                <ChevronDown className="h-4 w-4 text-[var(--color-muted)] transition group-open:rotate-180" />
              </summary>
              <ul className="mt-3 space-y-2 border-t border-[var(--color-rule-2)] pt-3 text-sm leading-relaxed text-[var(--color-ink-2)]">
                {displayLines.map((line, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-[var(--color-sky-ink)]">•</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </div>
  );
}

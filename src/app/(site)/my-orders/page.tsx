"use client";

import { albumCopy } from "@/lib/photo-album/copy";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Sparkles,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { usePricing } from "@/components/PricingContext";
import {
  IconLivingPhoto,
  IconStepReceive,
  IconStorybook,
  IconVideoGift,
} from "@/components/TactileIcons";
import type { Lang, OrderStatus, ProductType } from "@/lib/types";

type OrderProductKind = ProductType | "photo_animation";
type FilterKind = "all" | OrderProductKind;

interface OrderSummary {
  id: string;
  productType: OrderProductKind;
  lang: Lang;
  status: OrderStatus;
  title: string;
  childName?: string | null;
  priceKopiykas: number;
  createdAt: string;
  expiresAt: string;
  daysLeft: number;
  orderUrl: string;
  downloadUrl: string | null;
}

function ProductSpotIcon({ type }: { type: OrderProductKind }) {
  if (type === "storybook") return <IconStorybook className="h-12 w-12 shrink-0" />;
  if (type === "photo_animation" || type === "photo_album") return <IconLivingPhoto className="h-12 w-12 shrink-0" />;
  return <IconVideoGift className="h-12 w-12 shrink-0" />;
}

function formatShortDate(iso: string, isUk: boolean): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(isUk ? "uk-UA" : "ru-RU", {
    day: "numeric",
    month: "short",
  });
}

function MyOrdersInner() {
  const { lang, l } = useLanguage();
  const albumPricing = usePricing().pricing.services.photo_album;
  const isUk = lang === "uk";
  const searchParams = useSearchParams();
  const router = useRouter();
  const magicParam = searchParams.get("magic");

  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [filter, setFilter] = useState<FilterKind>("all");

  const [emailInput, setEmailInput] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devPreview, setDevPreview] = useState<{
    otpCode: string;
    magicLink: string;
  } | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/my-orders", { cache: "no-store" });
      const data = await res.json();
      setAuthenticated(Boolean(data.authenticated));
      setVerifiedEmail(data.email || null);
      setOrders(data.orders || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const verifyMagicIfPresent = async () => {
      if (magicParam) {
        setBusy(true);
        try {
          const res = await fetch("/api/auth/email/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ magic: magicParam }),
          });
          if (!res.ok) {
            setError(
              isUk
                ? "Магічне посилання недійсне або вже використане."
                : "Магическая ссылка недействительна или уже использована."
            );
          } else {
            router.replace(l("/my-orders"));
          }
        } finally {
          setBusy(false);
        }
      }
      await loadOrders();
    };

    void verifyMagicIfPresent();
  }, [magicParam, loadOrders, router, isUk, l]);

  const handleRequestEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setDevPreview(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/email/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailInput.trim(), lang }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      if (data.devPreview) setDevPreview(data.devPreview);
      setStep("code");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed sending email");
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/email/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailInput.trim(), code: codeInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          isUk ? "Невірний або застарілий код." : "Неверный или устаревший код."
        );
      }
      setDevPreview(null);
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification error");
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/my-orders", { method: "DELETE" });
    setAuthenticated(false);
    setVerifiedEmail(null);
    setOrders([]);
    setFilter("all");
    setStep("email");
    setCodeInput("");
  };

  // Show lightweight filter tabs only when user has >3 orders and >=2 distinct product types
  const filterTabs = useMemo(() => {
    const counts: Record<OrderProductKind, number> = {
      video: 0,
      storybook: 0,
      photo_animation: 0,
      photo_album: 0,
    };
    for (const o of orders) {
      counts[o.productType] = (counts[o.productType] || 0) + 1;
    }
    const activeTypes = (Object.keys(counts) as OrderProductKind[]).filter(
      (k) => counts[k] > 0
    );
    if (orders.length <= 3 || activeTypes.length < 2) return null;

    const tabs: Array<{ key: FilterKind; label: string; count: number }> = [
      { key: "all", label: isUk ? "Усі" : "Все", count: orders.length },
    ];
    if (counts.video > 0) {
      tabs.push({ key: "video", label: isUk ? "Відео" : "Видео", count: counts.video });
    }
    if (counts.storybook > 0) {
      tabs.push({
        key: "storybook",
        label: isUk ? "Казки" : "Сказки",
        count: counts.storybook,
      });
    }
    if (counts.photo_animation > 0) {
      tabs.push({
        key: "photo_animation",
        label: isUk ? "Оживлення фото" : "Оживление фото",
        count: counts.photo_animation,
      });
    }
    if (counts.photo_album > 0) {
      tabs.push({ key: "photo_album", label: albumCopy(lang)("Фотоальбомы"), count: counts.photo_album });
    }
    return tabs;
  }, [orders, isUk]);

  const visibleOrders = useMemo(() => {
    if (filter === "all" || !filterTabs) return orders;
    return orders.filter((o) => o.productType === filter);
  }, [orders, filter, filterTabs]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
        <Loader2 className="h-7 w-7 animate-spin text-[var(--color-sky-ink)]" />
        <span className="text-sm font-medium text-[var(--color-ink-2)]">
          {isUk ? "Перевіряємо доступ…" : "Проверяем доступ…"}
        </span>
      </div>
    );
  }

  /* ── UNAUTHENTICATED: OPEN-CANVAS EMAIL + OTP LOGIN ─────────────────── */
  if (!authenticated) {
    return (
      <div className="mx-auto max-w-[460px] space-y-6 pb-16 pt-6 sm:pt-10">
        <header className="space-y-2.5 text-center">
          <div className="mx-auto flex justify-center">
            <IconStepReceive className="h-14 w-14" />
          </div>
          <h1 className="font-display text-2xl font-extrabold leading-tight tracking-[-0.02em] text-[var(--color-ink)] sm:text-[2rem]">
            {isUk ? "Мої замовлення" : "Мои заказы"}
          </h1>
          <p className="mx-auto max-w-[38ch] text-sm leading-relaxed text-[var(--color-ink-2)]">
            {isUk
              ? "Без паролів — надішлемо на пошту 6-значний код і посилання для входу в один клік."
              : "Без паролей — пришлём на почту 6-значный код и ссылку для входа в один клик."}
          </p>
        </header>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <div className="rounded-[26px] border border-[var(--color-rule)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-card)] sm:p-7">
          {step === "email" ? (
            <form onSubmit={(e) => void handleRequestEmail(e)} className="space-y-4">
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-sm font-semibold text-[var(--color-ink)]">
                  <Mail className="h-4 w-4 text-[var(--color-muted)]" />
                  {isUk
                    ? "Email, вказаний при оплаті"
                    : "Email, указанный при оплате"}
                </label>
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="name@example.com"
                  className="h-12 w-full rounded-[14px] border border-[var(--color-rule)] bg-[var(--color-paper)]/45 px-4 text-[15px] text-[var(--color-ink)] placeholder:text-[var(--color-muted)]/70 transition focus:border-[var(--color-sky-ink)] focus:bg-[var(--color-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--color-sky-ink)]/15"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="btn-primary h-[50px] w-full px-6 text-[15px] disabled:opacity-55"
              >
                {busy ? (
                  <Loader2 className="h-4.5 w-4.5 animate-spin" />
                ) : (
                  <Mail className="h-4.5 w-4.5" />
                )}
                <span>
                  {isUk ? "Надіслати код і посилання" : "Отправить код и ссылку"}
                </span>
                {!busy && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>
          ) : (
            <form onSubmit={(e) => void handleVerifyCode(e)} className="space-y-4">
              <div className="rounded-2xl border border-[var(--color-sky-border)] bg-[var(--color-sky-bg)]/65 px-4 py-3 text-xs leading-relaxed text-[var(--color-ink-2)]">
                {isUk ? (
                  <>
                    Надіслали лист на <strong className="text-[var(--color-ink)]">{emailInput}</strong>. Перейдіть за посиланням у листі або введіть 6-значний код нижче:
                  </>
                ) : (
                  <>
                    Отправили письмо на <strong className="text-[var(--color-ink)]">{emailInput}</strong>. Перейдите по ссылке в письме или введите 6-значный код ниже:
                  </>
                )}
              </div>

              {devPreview && (
                <div className="space-y-1.5 rounded-2xl border border-[var(--color-sage-border)] bg-[var(--color-sage-bg)]/70 p-3.5 text-xs text-[var(--color-ink)]">
                  <div className="font-bold text-[var(--color-sage-ink)]">
                    Local Dev Outbox:
                  </div>
                  <div>
                    Код:{" "}
                    <span className="font-mono text-base font-extrabold text-[var(--color-ink)]">
                      {devPreview.otpCode}
                    </span>
                  </div>
                  <div>
                    Ссылка:{" "}
                    <a
                      href={devPreview.magicLink}
                      className="break-all font-medium text-[var(--color-sky-ink)] underline"
                    >
                      {devPreview.magicLink}
                    </a>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-sm font-semibold text-[var(--color-ink)]">
                  {isUk ? "6-значний код із листа" : "6-значный код из письма"}
                </label>
                <input
                  required
                  inputMode="numeric"
                  maxLength={6}
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="000000"
                  className="h-13 w-full rounded-[14px] border border-[var(--color-rule)] bg-[var(--color-paper)]/45 px-4 text-center font-mono text-xl font-bold tracking-[0.35em] text-[var(--color-ink)] placeholder:text-[var(--color-muted)]/45 transition focus:border-[var(--color-sky-ink)] focus:bg-[var(--color-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--color-sky-ink)]/15"
                />
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="submit"
                  disabled={busy}
                  className="btn-primary h-[48px] flex-1 px-5 text-sm disabled:opacity-55"
                >
                  {busy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <KeyRound className="h-4 w-4" />
                  )}
                  <span>{isUk ? "Підтвердити код" : "Подтвердить код"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStep("email");
                    setDevPreview(null);
                    setError(null);
                  }}
                  className="btn-secondary h-[48px] px-4 text-xs"
                >
                  {isUk ? "Змінити Email" : "Изменить Email"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  /* ── AUTHENTICATED: HEADER + FILTERS + ORDERS LIST ──────────────────── */
  return (
    <div className="mx-auto max-w-[880px] space-y-6 pb-16 pt-2 sm:pt-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-extrabold leading-tight tracking-[-0.02em] text-[var(--color-ink)] sm:text-[2.15rem]">
            {isUk ? "Мої замовлення" : "Мои заказы"}
          </h1>
          <p className="text-sm text-[var(--color-ink-2)]">
            {isUk
              ? "Усі ваші подарунки та посилання на завантаження"
              : "Все ваши подарки и ссылки на скачивание"}
          </p>
        </div>

        {verifiedEmail && (
          <div className="inline-flex items-center gap-2.5 rounded-full border border-[var(--color-rule)] bg-[var(--color-surface)] py-1.5 pl-3.5 pr-1.5 text-xs shadow-2xs">
            <Mail className="h-3.5 w-3.5 shrink-0 text-[var(--color-sky-ink)]" />
            <span className="max-w-[200px] truncate font-medium text-[var(--color-ink)]">
              {verifiedEmail}
            </span>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1 rounded-full bg-[var(--color-paper)] px-3 py-1.5 text-xs font-semibold text-[var(--color-ink-2)] transition hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{isUk ? "Вийти" : "Выйти"}</span>
            </button>
          </div>
        )}
      </header>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Lightweight filter tabs (only when >3 orders and >=2 product types) */}
      {filterTabs && (
        <div className="flex flex-wrap items-center gap-2" role="tablist">
          {filterTabs.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.key)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-surface)]"
                    : "border-[var(--color-rule)] bg-[var(--color-surface)] text-[var(--color-ink-2)] hover:border-[var(--color-ink-2)] hover:text-[var(--color-ink)]"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active ? "opacity-75" : "text-[var(--color-muted)]"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="space-y-5 rounded-[28px] border border-[var(--color-rule)] bg-[var(--color-surface)] p-8 text-center shadow-[var(--shadow-card)] sm:p-10">
          <div className="mx-auto flex justify-center">
            <IconStepReceive className="h-14 w-14" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-xl font-extrabold text-[var(--color-ink)]">
              {isUk ? "Поки немає замовлень" : "Пока нет заказов"}
            </h2>
            <p className="mx-auto max-w-[40ch] text-sm text-[var(--color-ink-2)]">
              {isUk
                ? "Для цієї адреси ще немає оплачених подарунків. Оберіть формат і створіть перше безкоштовне прев'ю."
                : "Для этого email ещё нет оплаченных подарков. Выберите формат и создайте первое бесплатное превью."}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            {albumPricing?.enabled && !albumPricing.comingSoon && (
              <Link href={l("/create/photo-album")} className="btn-secondary px-5 py-3 text-sm">
                {albumCopy(lang)("Создать фотоальбом")}
              </Link>
            )}
            <Link href={l("/create/video")} className="btn-primary px-5 py-3 text-sm">
              <Sparkles className="h-4 w-4" />
              {isUk ? "Створити відео" : "Создать видео"}
            </Link>
            <Link
              href={l("/create/storybook")}
              className="btn-secondary px-5 py-3 text-sm"
            >
              {isUk ? "Створити казку" : "Создать сказку"}
            </Link>
            <Link
              href={l("/create/photo-animation")}
              className="btn-secondary px-5 py-3 text-sm"
            >
              {isUk ? "Оживити фото" : "Оживить фото"}
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3.5">
          {visibleOrders.map((o) => {
            const createdLabel = formatShortDate(o.createdAt, isUk);
            const shortId = o.id.length > 22 ? `${o.id.slice(0, 14)}…` : o.id;
            return (
              <div
                key={o.id}
                className="flex flex-col gap-4 rounded-[22px] border border-[var(--color-rule)] bg-[var(--color-surface)] p-4.5 shadow-[var(--shadow-card)] transition duration-200 hover:border-[var(--color-ink-2)]/30 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
                  <ProductSpotIcon type={o.productType} />

                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-extrabold leading-snug text-[var(--color-ink)] sm:text-[1.06rem]">
                        {o.title}
                      </h3>
                      {o.childName && (
                        <span className="rounded-full bg-[var(--color-paper-2)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-ink)]">
                          {o.childName}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                      {o.status === "paid" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-sage-bg)] px-2.5 py-0.5 font-bold text-[var(--color-sage-ink)]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {isUk ? "Оплачено" : "Оплачено"}
                        </span>
                      ) : o.status === "generating" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-butter-bg)] px-2.5 py-0.5 font-bold text-[var(--color-butter-ink)]">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          {isUk ? "Генерація…" : "Генерация…"}
                        </span>
                      ) : o.status === "preview_ready" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-sky-bg)] px-2.5 py-0.5 font-bold text-[var(--color-sky-ink)]">
                          {isUk ? "Прев'ю готове" : "Превью готово"}
                        </span>
                      ) : (
                        <span className="rounded-full bg-[var(--color-paper-2)] px-2.5 py-0.5 font-semibold text-[var(--color-ink-2)]">
                          {o.productType === "photo_album" && o.status === "draft" ? albumCopy(lang)("Черновик")
                            : o.productType === "photo_album" && o.status === "failed" ? albumCopy(lang)("Заказ не завершён") : o.status}
                        </span>
                      )}

                      {createdLabel && (
                        <span className="font-medium text-[var(--color-ink-2)]">
                          {createdLabel}
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1 text-[var(--color-muted)]">
                        <Clock className="h-3.5 w-3.5" />
                        {isUk
                          ? `Ще ${o.daysLeft} дн.`
                          : `Ещё ${o.daysLeft} дн.`}
                      </span>

                      <span
                        title={`#${o.id}`}
                        className="font-mono text-[11px] text-[var(--color-muted)]/75"
                      >
                        #{shortId}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2.5 sm:pl-2">
                  <Link
                    href={l(o.orderUrl)}
                    className="btn-secondary h-10 flex-1 px-4 text-xs sm:flex-none"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-[var(--color-ink-2)]" />
                    <span>{isUk ? "Відкрити" : "Открыть"}</span>
                  </Link>
                  {o.downloadUrl && (
                    <a
                      href={o.downloadUrl}
                      className="btn-primary h-10 flex-1 px-4 text-xs sm:flex-none"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>{isUk ? "Завантажити" : "Скачать"}</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function MyOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-24 text-sm text-[var(--color-muted)]">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-[var(--color-sky-ink)]" />
        </div>
      }
    >
      <MyOrdersInner />
    </Suspense>
  );
}

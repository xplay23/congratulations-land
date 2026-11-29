"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { Check, CircleHelp, CreditCard, Download, Film, FolderHeart, ImagePlus, Mail, Send, Sparkles } from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";

const button = "rounded-xl bg-amber-300 px-4 py-2 font-semibold text-slate-950 disabled:opacity-50";
const secondary = "rounded-xl border border-white/20 px-4 py-2 disabled:opacity-50";
const danger = "inline-flex items-center justify-center rounded-xl border border-red-400/40 bg-red-950/60 px-4 py-2 font-semibold text-red-100 hover:bg-red-900/70 disabled:opacity-50";
const field = "block w-full rounded-lg border border-white/20 bg-slate-900 p-3";
const errors: Record<string, string> = {
  verify_email: "Войдите по email, чтобы продолжить.",
  active_order: "У вас уже есть активный заказ. Откройте его в разделе «Мои заказы».",
  prompt_english_required: "Перевод сейчас недоступен. Введите описание на английском или оставьте поле пустым.",
  invalid_prompt: "Измените описание движения.",
  invalid_photo: "Загрузите JPEG, PNG или WebP до 10 МБ.",
  limit_reached: "Достигнут лимит отказов или истечений. Попробуйте позже.",
  provider_unavailable: "Услуга сейчас недоступна.",
  invalid_action: "Это действие сейчас недоступно.",
  order_not_found: "Заказ недоступен.",
  telegram_unavailable: "Отправка в Telegram сейчас недоступна.",
};

const stages = [
  { label: "Фото и email", icon: ImagePlus },
  { label: "Оплата", icon: CreditCard },
  { label: "Просмотр", icon: Film },
  { label: "Получение", icon: Download },
];

function Shell({ children, step }: { children: ReactNode; step: number }) {
  return <main className="mx-auto my-8 max-w-3xl space-y-6 px-4 text-white">
    <header className="overflow-hidden rounded-3xl border border-amber-200/20 bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950 p-6 sm:p-8">
      <div className="mb-4 inline-flex rounded-2xl bg-amber-300/15 p-3 text-amber-200"><Sparkles aria-hidden="true" /></div>
      <h1 className="text-3xl font-semibold">Оживление фото</h1>
      <ol aria-label="Этапы заказа" className="mt-6 grid grid-cols-4 gap-2">
        {stages.map(({ label, icon: Icon }, index) => (
          <li key={label} aria-current={index === step ? "step" : undefined}
            className={`rounded-xl border p-2 text-xs sm:p-3 sm:text-sm ${index === step ? "border-amber-300/65 bg-amber-300/15 text-amber-100" : "border-white/10 text-slate-300"}`}>
            {index < step ? <Check className="mb-2 h-4 w-4 text-emerald-300" aria-hidden="true" /> : <Icon className="mb-2 h-4 w-4" aria-hidden="true" />}
            {label}
          </li>
        ))}
      </ol>
    </header>
    <section className="space-y-5 rounded-3xl border border-white/15 bg-slate-900 p-6 sm:p-8">{children}</section>
  </main>;
}

export function PhotoAnimationForm({ email, price, enabled }: { email: string | null; price: number; enabled: boolean }) {
  const { lang, l, setAssistantContext } = useLanguage();
  const [verifiedEmail, setVerifiedEmail] = useState(email);
  const [address, setAddress] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [devCode, setDevCode] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [photo, setPhoto] = useState<File>();
  const [image, setImage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const photoStage = verifiedEmail ? (photo ? "payment" : "photo") : (codeSent ? "code" : "email");

  useEffect(() => {
    setAssistantContext({ path: "/create/photo-animation", photoStage });
    return () => setAssistantContext(null);
  }, [photoStage, setAssistantContext]);

  useEffect(() => {
    if (!photo) return;
    const url = URL.createObjectURL(photo);
    setImage(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  async function confirmEmail(verify: boolean) {
    setAuthError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(address.trim()) || (verify && !/^\d{6}$/.test(code))) {
      setAuthError(verify ? "Введите шестизначный код." : "Введите корректный email.");
      return;
    }
    setAuthBusy(true);
    try {
      const response = await fetch(`/api/auth/email/${verify ? "verify" : "request"}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(verify ? { email: address, code } : { email: address, lang }),
      });
      const data = await response.json();
      if (!response.ok) {
        setAuthError(verify ? "Код неверный или истёк. Проверьте код или запросите новый." : "Письмо не отправилось. Попробуйте ещё раз.");
      } else if (verify) {
        setVerifiedEmail(data.email);
        setDevCode("");
      } else {
        setCodeSent(true);
        setDevCode(data.devPreview?.otpCode ?? "");
      }
    } catch {
      setAuthError("Не удалось связаться с сервером. Попробуйте ещё раз.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!verifiedEmail) { setAuthError("Подтвердите email, чтобы перейти к оплате."); return; }
    const data = new FormData(event.currentTarget);
    data.set("lang", lang);
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/photo-animation", { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok) { setError(result.error); return; }
      window.location.assign(result.paymentUrl ?? result.orderUrl);
    } catch {
      setError("unavailable");
    } finally {
      setBusy(false);
    }
  }

  return <Shell step={0}>
    <h2 className="text-xl font-semibold">Загрузите фото и подтвердите email</h2>
    {!enabled ? <p>Услуга сейчас недоступна.</p> : <form className="space-y-5" onSubmit={create}>
      <label className="flex cursor-pointer flex-col items-center gap-3 rounded-2xl border border-dashed border-amber-300/40 bg-amber-300/5 p-5 text-center">
        {image ? <img className="mx-auto max-h-64 rounded-xl object-contain" src={image} alt="Загруженное фото" /> : <ImagePlus className="h-9 w-9 text-amber-200" aria-hidden="true" />}
        <span className="font-semibold">{photo ? "Заменить фото" : "Выбрать фото"}</span>
        <span className="text-sm text-slate-300">JPEG, PNG или WebP до 10 МБ</span>
        <input className="max-w-full text-sm" aria-label="Выбрать фото" name="photo" type="file" accept="image/jpeg,image/png,image/webp" required onChange={event => {
          setImage("");
          setPhoto(event.target.files?.[0]);
        }} />
      </label>
      <label className="block">Что должно произойти? <span className="text-slate-300">(необязательно)</span>
        <textarea className={field} name="prompt" maxLength={400} placeholder="Например, человек моргает и слегка улыбается" />
      </label>
      <label className="flex items-start gap-2">
        <input className="mt-1" name="consent" value="yes" type="checkbox" required />
        Я имею право использовать фото и разрешаю передать его поставщику генерации. Если на фото ребёнок, у меня есть согласие его законного представителя.
      </label>
      <div className="space-y-3 rounded-2xl border border-white/10 bg-slate-950/40 p-4">
        <h3 className="flex items-center gap-2 font-semibold"><Mail className="h-4 w-4 text-amber-200" aria-hidden="true" /> Email для заказа</h3>
        <p className="text-sm text-slate-300">На этот адрес придёт ссылка на ролик. Подтверждение проходит прямо здесь, фото останется в форме.</p>
        {verifiedEmail ? <p className="flex items-center gap-2 text-emerald-200"><Check className="h-4 w-4" aria-hidden="true" />{verifiedEmail}</p> : <>
          <input aria-label="Email" className={field} type="email" autoComplete="email" placeholder="you@example.com" value={address} readOnly={codeSent} onChange={event => setAddress(event.target.value)} />
          {codeSent && <>
            <input aria-label="Код из письма" className={field} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="Код из письма" value={code} onChange={event => setCode(event.target.value)} />
            {devCode && <p className="text-sm text-amber-200">Код для локального теста: {devCode}</p>}
          </>}
          <div className="flex flex-wrap gap-2">
            <button className={secondary} type="button" disabled={authBusy} onClick={() => void confirmEmail(codeSent)}>{codeSent ? "Подтвердить email" : "Получить код"}</button>
            {codeSent && <button className={secondary} type="button" disabled={authBusy} onClick={() => { setCodeSent(false); setCode(""); setAuthError(""); setDevCode(""); }}>Изменить email или запросить новый код</button>}
          </div>
          {authError && <p role="alert">{authError}</p>}
        </>}
      </div>
      <div className="rounded-xl bg-sky-300/10 p-4 text-sm text-sky-100">
        <CreditCard className="mb-2 h-5 w-5" aria-hidden="true" />
        <p>На странице mono вы подтвердите оплату. Банк временно зарезервирует {price} грн. Деньги спишутся, когда вы выберете ролик. Если откажетесь или срок истечёт, резерв снимется.</p>
      </div>
      {error && <p role="alert">{errors[error] ?? "Не удалось создать заказ. Попробуйте снова."}</p>}
      <button className={button} disabled={busy || !verifiedEmail}>{busy ? "Открываем оплату…" : `Оплатить ${price} грн`}</button>
    </form>}
  </Shell>;
}

interface Review {
  state: string;
  price: number;
  deadline?: number;
  retention?: number;
  resolution: "720p" | "1080p";
  generationStartedAt?: number;
  sandbox?: boolean;
  paymentUrl?: string;
  ready: number[];
  retries: number;
  selected?: number;
  purged?: boolean;
  reason?: string;
  error?: string;
  telegramDelivered?: boolean;
}
const statuses: Record<string, string> = {
  checkout: "Создаём счёт…",
  hold: "Подтвердите оплату на странице mono. После подтверждения мы начнём готовить ролик.",
  queued: "Ролик в очереди.",
  submitting: "Готовим фото. Скоро начнём создание ролика.",
  rendering: "Генерируем ролик.",
  preview: "Выберите ролик, который хотите получить.",
  capturing: "Ждём подтверждения списания.",
  cancelling: "Отменяем заказ и проверяем снятие блокировки.",
  paid: "Ролик оплачен.",
  closed: "Заказ закрыт.",
};

function closedMessage(order: Review): { title: string; text: string } {
  switch (order.reason) {
    case "payment_verification": return { title: "Подтверждение оплаты не завершено", text: "Банк сообщил, что проверка 3‑D Secure не пройдена. Сумма не списана. Оформите заказ заново и подтвердите оплату в приложении банка или по коду из SMS." };
    case "payment_failed": return { title: "Оплата не прошла", text: "Банк не подтвердил оплату. Проверьте, разрешены ли интернет-платежи по карте и достаточно ли средств, или выберите другую карту. Затем оформите заказ заново." };
    case "payment_expired": return { title: "Срок оплаты истёк", text: "Банк не получил подтверждение вовремя. Оформите заказ заново и завершите оплату на странице mono." };
    case "payment_reversed": return { title: "Оплата отменена", text: "Банк отменил операцию. Если хотите получить ролик, оформите новый заказ и завершите оплату." };
    case "refused": return { title: "Вы отказались от ролика", text: "Заказ отменён, резерв снят, ролики удалены. Если хотите попробовать с другим фото или описанием, оформите новый заказ." };
    case "expired": return { title: "Время на выбор ролика истекло", text: "Резерв снят, неоплаченные ролики удалены. Чтобы получить новый ролик, оформите заказ заново." };
    case "cancelled": return { title: "Заказ отменён", text: "Мы отменили заказ. Если банк резервировал сумму, резерв снят. Вы можете оформить новый заказ." };
    default:
      return order.error
        ? { title: "Не удалось оживить фото", text: "Генерация завершилась ошибкой, заказ отменён. Попробуйте ещё раз с простым описанием движения или другим фото." }
        : { title: "Заказ завершился с ошибкой", text: "Завершить заказ не удалось. Попробуйте оформить его заново. Если ошибка повторится, обратитесь в поддержку." };
  }
}

function kyivDeadline(at: number) {
  return new Intl.DateTimeFormat("ru-RU", {
    dateStyle: "long", timeStyle: "short", timeZone: "Europe/Kyiv",
  }).format(at);
}

function GenerationProgress({ startedAt, repeat }: { startedAt?: number; repeat: boolean }) {
  const [clock, setClock] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, (clock - (startedAt ?? clock)) / 1000);
  const percent = Math.min(94, 5 + Math.round(seconds * 0.85));

  return <div className="space-y-4 rounded-2xl border border-amber-300/25 bg-amber-300/5 p-5 sm:p-7">
    <Sparkles className="h-8 w-8 text-amber-200 motion-safe:animate-pulse" aria-hidden="true" />
    <div aria-live="polite">
      <h3 className="text-xl font-semibold">{repeat ? "Готовим новый вариант" : "Оживляем ваше фото"}</h3>
      <p className="mt-2 text-slate-200">{seconds >= 120
        ? "В этот раз генерация занимает чуть больше времени. Как только ролик будет готов, он появится здесь."
        : "Обычно это занимает 1–2 минуты. Готовый ролик появится здесь автоматически."}</p>
    </div>
    <progress className="h-2.5 w-full accent-amber-300" aria-label="Примерный прогресс генерации" value={percent} max={100} />
    <p className="text-xs text-slate-300">Прогресс оценивается по времени ожидания.</p>
  </div>;
}

export function PhotoAnimationReview({ id }: { id: string }) {
  const { l } = useLanguage();
  const [order, setOrder] = useState<Review>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [startingRetryAt, setStartingRetryAt] = useState<number>();
  const [prompt, setPrompt] = useState("");
  const [telegramUrl, setTelegramUrl] = useState("");
  const endpoint = `/api/photo-animation/${id}`;

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      let again = true;
      try {
        const response = await fetch(endpoint, { cache: "no-store", signal: controller.signal });
        const data = await response.json();
        if (response.ok) {
          setOrder(data);
          again = !["paid", "closed"].includes(data.state) || Boolean(telegramUrl && !data.telegramDelivered);
        } else {
          setError(data.error);
          again = response.status >= 500;
        }
      } catch {
        if (!controller.signal.aborted) setError("unavailable");
      }
      if (again && !controller.signal.aborted) timer = setTimeout(poll, 3500);
    }
    void poll();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [endpoint, telegramUrl]);

  async function act(action: string, index?: number) {
    if (action === "retry") setStartingRetryAt(Date.now());
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, index, prompt: action === "retry" && prompt.trim() ? prompt : undefined }),
      });
      const data = await response.json();
      if (!response.ok) { setError(data.error); return; }
      if (data.telegramUrl) setTelegramUrl(data.telegramUrl);
      else setOrder(data);
    } catch {
      setError("unavailable");
    } finally {
      if (action === "retry") setStartingRetryAt(undefined);
      setBusy(false);
    }
  }

  const generating = Boolean(startingRetryAt || (order && ["queued", "submitting", "rendering"].includes(order.state)));
  const reviewing = order?.state === "preview" && !generating;
  const allowDecision = reviewing && Date.now() < (order.deadline ?? 0);
  const closed = order?.state === "closed" ? closedMessage(order) : null;
  const paid = order?.state === "paid";
  const downloadable = paid && !order.purged && Boolean(order.selected && order.retention && Date.now() < order.retention);
  const canCancel = Boolean(order && ["hold", "queued", "rendering", "submitting", "preview"].includes(order.state));
  const step = !order || ["checkout", "hold"].includes(order.state) || order.reason?.startsWith("payment_") ? 1 : paid ? 3 : 2;
  return <Shell step={step}>
    {!paid && <h2 className="text-xl font-semibold">{closed?.title ?? stages[step].label}</h2>}
    {error && <p role="alert">{errors[error] ?? "Произошёл сбой. Попробуйте снова."}</p>}
    {error === "verify_email" && <Link className={button} href={l("/my-orders")}>Войти по email</Link>}
    {!order && !error && <p>Загружаем заказ…</p>}
    {closed && <div className="space-y-4">
      <p className="leading-relaxed text-slate-200">{closed.text}</p>
      <Link className={`${button} inline-block`} href={l("/create/photo-animation")}>Оформить новый заказ</Link>
    </div>}
    {order && !closed && !paid && <>
      {generating ? <GenerationProgress startedAt={startingRetryAt ?? order.generationStartedAt} repeat={order.ready.length > 0} /> :
        !reviewing && <p className="rounded-xl border border-white/10 bg-slate-950/40 p-4" aria-live="polite">{statuses[order.state]}</p>}
      {order.state === "hold" && (order.sandbox
        ? <button className={button} disabled={busy} onClick={() => void act("sandbox")}>Подтвердить тестовую оплату</button>
        : order.paymentUrl && <a className={button} href={order.paymentUrl}>Перейти к оплате</a>)}
      {reviewing && <>
        <p className="flex items-start gap-2 text-sm text-slate-300"><CircleHelp className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" /> Здесь показано превью 480p с водяным знаком.</p>
        {order.error && <p role="status" className="text-amber-200">Новый вариант создать не удалось. Предыдущий ролик по-прежнему доступен.</p>}
        {order.deadline && <p className="rounded-xl border border-white/10 bg-slate-950/40 p-3 text-sm text-slate-200">
          Храним неоплаченные ролики до <strong>{kyivDeadline(order.deadline)} по Киеву</strong>. После этого ролики будут удалены, а резерв на карте снимется.
        </p>}
        {allowDecision && order.ready.length > 1 && <p className="text-sm text-slate-200">Выберите лучший вариант. После подтверждения спишется <strong>{order.price / 100} грн</strong>, и вы получите видео в <strong>{order.resolution}</strong> без водяного знака.</p>}
        {order.ready.map(version => <section key={version} className="space-y-3 rounded-xl border border-white/15 p-4">
          {order.ready.length > 1 && <h3>Вариант {version}</h3>}
          <video className="mx-auto max-h-96 w-full" src={`${endpoint}/asset?version=${version}`}
            controls controlsList="nodownload" disablePictureInPicture playsInline preload="metadata" />
          {allowDecision && order.ready.length > 1 && <button className={button} disabled={busy} onClick={() => void act("accept", version)}>
            Подтвердить вариант {version}
          </button>}
        </section>)}
        {allowDecision && order.retries > 0 && <div className="space-y-3 rounded-xl border border-white/10 p-4">
          <h3 className="font-semibold">Попробовать ещё раз</h3>
          <p className="text-sm text-slate-300">Если движение получилось неудачным, можно бесплатно создать новый вариант. Осталось повторов: <strong>{order.retries}</strong>. Предыдущий ролик сохранится и снова появится, когда новый будет готов.</p>
          <label className="block">Уточнить движение (необязательно)
            <span className="mb-2 block text-sm text-slate-300">Опишите, что должно измениться в новом варианте. Например, «Лёгкая улыбка, без поворота головы». Если оставить поле пустым, используем прежнее описание.</span>
            <textarea className={field} maxLength={400} value={prompt} onChange={event => setPrompt(event.target.value)} />
          </label>
          <button className={secondary} disabled={busy} onClick={() => void act("retry")}>Создать новый вариант</button>
        </div>}
        {allowDecision && order.ready.length === 1 && <p className="text-sm text-slate-200">Подтверждая ролик, вы оплачиваете <strong>{order.price / 100} грн</strong> и получаете видео в <strong>{order.resolution}</strong> без водяного знака.</p>}
      </>}
    </>}
    {order && paid && <div className="space-y-5">
      <div className="rounded-2xl border border-emerald-300/25 bg-gradient-to-br from-emerald-950/80 to-slate-950 p-6 sm:p-8">
        <div className="mb-4 inline-flex rounded-full bg-emerald-300/15 p-4 text-emerald-200"><Check className="h-8 w-8" aria-hidden="true" /></div>
        <h2 className="text-2xl font-semibold">Спасибо за покупку!</h2>
        <p className="mt-2 text-emerald-50">{downloadable ? "Ваш ролик готов. Скачайте его в полном качестве или отправьте себе в Telegram." : "Срок хранения ролика истёк. Информация о покупке осталась в разделе «Мои заказы»."}</p>
      </div>
      {downloadable && <div className="flex flex-wrap gap-3">
        <a className={`${button} inline-flex items-center gap-2`} href={`${endpoint}/asset?version=${order.selected}&full=1`}><Download className="h-4 w-4" aria-hidden="true" /> Скачать видео</a>
        <button className={`${secondary} inline-flex items-center gap-2 border-sky-400/40 text-sky-100`} disabled={busy} onClick={() => void act("telegram")}><Send className="h-4 w-4" aria-hidden="true" /> Отправить в Telegram</button>
      </div>}
      {downloadable && order.retention && <div className="rounded-xl border border-white/10 bg-slate-950/40 p-4 text-sm text-slate-200">
        <h3 className="mb-1 flex items-center gap-2 font-semibold"><FolderHeart className="h-4 w-4 text-amber-200" aria-hidden="true" /> Где найти ролик позже</h3>
        <p>Он доступен в разделе «Мои заказы» при входе с тем же email. Храним видео до <strong>{kyivDeadline(order.retention)} по Киеву</strong>. После этого файл будет удалён, поэтому сохраните копию заранее.</p>
      </div>}
      {telegramUrl && <div className="space-y-2 rounded-xl border border-sky-300/25 bg-sky-300/10 p-4" aria-live="polite">
        {order.telegramDelivered ? <p>Ролик отправлен в Telegram.</p> : <>
          <p>Откройте бота и нажмите «Запустить». Ролик придёт в чат с ботом.</p>
          <a className="inline-flex items-center gap-2 text-sky-200 underline" href={telegramUrl} target="_blank" rel="noreferrer"><Send className="h-4 w-4" aria-hidden="true" /> Открыть Telegram</a>
        </>}
      </div>}
    </div>}
    <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
      {allowDecision && order.ready.length === 1 && <button className={button} disabled={busy} onClick={() => void act("accept", order.ready[0])}>Подтвердить</button>}
      {canCancel && <button className={danger} disabled={busy} onClick={() => {
        if (window.confirm("Отменить заказ и разблокировать сумму?")) void act("cancel");
      }}>Отменить заказ</button>}
      <Link href={l("/my-orders")} className={`${secondary} inline-flex items-center gap-2`}><FolderHeart className="h-4 w-4" aria-hidden="true" /> Мои заказы</Link>
    </div>
  </Shell>;
}

"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { Check, CircleHelp, CreditCard, Download, Film, FolderHeart, ImagePlus, Mail, Send, Sparkles } from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { ReceiptDownload } from "@/components/ReceiptDownload";
import type { Lang } from "@/lib/types";

const t = (lang: Lang, ru: string, uk: string) => lang === "uk" ? uk : ru;

const button = "rounded-xl bg-amber-300 px-4 py-2 font-semibold text-slate-950 disabled:opacity-50";
const secondary = "rounded-xl border border-white/20 px-4 py-2 disabled:opacity-50";
const danger = "inline-flex items-center justify-center rounded-xl border border-red-400/40 bg-red-950/60 px-4 py-2 font-semibold text-red-100 hover:bg-red-900/70 disabled:opacity-50";
const field = "block w-full rounded-lg border border-white/20 bg-slate-900 p-3";
const errors = (lang: Lang): Record<string, string> => ({
  verify_email: t(lang, "Войдите по email, чтобы продолжить.", "Увійдіть за електронною поштою, щоб продовжити."),
  active_order: t(lang, "У вас уже есть активный заказ. Откройте его в разделе «Мои заказы».", "У вас уже є активне замовлення. Відкрийте його в розділі «Мої замовлення»."),
  prompt_english_required: t(lang, "Перевод сейчас недоступен. Введите описание на английском или оставьте поле пустым.", "Переклад зараз недоступний. Введіть опис англійською або залиште поле порожнім."),
  invalid_prompt: t(lang, "Измените описание движения.", "Змініть опис руху."),
  invalid_photo: t(lang, "Загрузите JPEG, PNG или WebP до 10 МБ.", "Завантажте JPEG, PNG або WebP до 10 МБ."),
  limit_reached: t(lang, "Достигнут лимит отказов или истечений. Попробуйте позже.", "Досягнуто ліміту відмов або прострочених замовлень. Спробуйте пізніше."),
  provider_unavailable: t(lang, "Услуга сейчас недоступна.", "Послуга зараз недоступна."),
  invalid_action: t(lang, "Это действие сейчас недоступно.", "Ця дія зараз недоступна."),
  order_not_found: t(lang, "Заказ недоступен.", "Замовлення недоступне."),
  telegram_unavailable: t(lang, "Отправка в Telegram сейчас недоступна.", "Надсилання в Telegram зараз недоступне."),
});

const stages = (lang: Lang) => [
  { label: t(lang, "Фото и email", "Фото й електронна пошта"), icon: ImagePlus },
  { label: t(lang, "Резервирование", "Резервування"), icon: CreditCard },
  { label: t(lang, "Просмотр", "Перегляд"), icon: Film },
  { label: t(lang, "Получение", "Отримання"), icon: Download },
];

function Shell({ children, step }: { children: ReactNode; step: number }) {
  const { lang } = useLanguage();
  return <main className="mx-auto my-8 max-w-3xl space-y-6 px-4 text-white">
    <header className="overflow-hidden rounded-3xl border border-amber-200/20 bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950 p-6 sm:p-8">
      <div className="mb-4 inline-flex rounded-2xl bg-amber-300/15 p-3 text-amber-200"><Sparkles aria-hidden="true" /></div>
      <h1 className="text-3xl font-semibold">{t(lang, "Оживление фото", "Оживлення фото")}</h1>
      <ol aria-label={t(lang, "Этапы заказа", "Етапи замовлення")} className="mt-6 grid grid-cols-4 gap-2">
        {stages(lang).map(({ label, icon: Icon }, index) => (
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

export function PhotoAnimationForm({ email, price, enabled, retentionDays }: { email: string | null; price: number; enabled: boolean; retentionDays: number }) {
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
      setAuthError(verify ? t(lang, "Введите шестизначный код.", "Введіть шестизначний код.") : t(lang, "Введите корректный email.", "Введіть коректну адресу електронної пошти."));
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
        setAuthError(verify ? t(lang, "Код неверный или истёк. Проверьте код или запросите новый.", "Код неправильний або прострочений. Перевірте код або запросіть новий.") : t(lang, "Письмо не отправилось. Попробуйте ещё раз.", "Лист не надіслано. Спробуйте ще раз."));
      } else if (verify) {
        setVerifiedEmail(data.email);
        setDevCode("");
      } else {
        setCodeSent(true);
        setDevCode(data.devPreview?.otpCode ?? "");
      }
    } catch {
      setAuthError(t(lang, "Не удалось связаться с сервером. Попробуйте ещё раз.", "Не вдалося зв’язатися із сервером. Спробуйте ще раз."));
    } finally {
      setAuthBusy(false);
    }
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!verifiedEmail) { setAuthError(t(lang, "Подтвердите email, чтобы перейти к резервированию.", "Підтвердьте електронну пошту, щоб перейти до резервування.")); return; }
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
    <h2 className="text-xl font-semibold">{t(lang, "Загрузите фото и подтвердите email", "Завантажте фото й підтвердьте електронну пошту")}</h2>
    {!enabled ? <p>{t(lang, "Услуга сейчас недоступна.", "Послуга зараз недоступна.")}</p> : <form className="space-y-5" onSubmit={create}>
      <label className="flex cursor-pointer flex-col items-center gap-3 rounded-2xl border border-dashed border-amber-300/40 bg-amber-300/5 p-5 text-center">
        {image ? <img className="mx-auto max-h-64 rounded-xl object-contain" src={image} alt={t(lang, "Загруженное фото", "Завантажене фото")} /> : <ImagePlus className="h-9 w-9 text-amber-200" aria-hidden="true" />}
        <span className="font-semibold">{photo ? t(lang, "Заменить фото", "Замінити фото") : t(lang, "Выбрать фото", "Вибрати фото")}</span>
        <span className="text-sm text-slate-300">{t(lang, "JPEG, PNG или WebP до 10 МБ", "JPEG, PNG або WebP до 10 МБ")}</span>
        <input className="max-w-full text-sm" aria-label={t(lang, "Выбрать фото", "Вибрати фото")} name="photo" type="file" accept="image/jpeg,image/png,image/webp" required onChange={event => {
          setImage("");
          setPhoto(event.target.files?.[0]);
        }} />
      </label>
      <label className="block">{t(lang, "Что должно произойти? ", "Що має відбутися? ")}<span className="text-slate-300">{t(lang, "(необязательно)", "(необов’язково)")}</span>
        <textarea className={field} name="prompt" maxLength={400} placeholder={t(lang, "Например, человек моргает и слегка улыбается", "Наприклад, людина кліпає і злегка усміхається")} />
      </label>
      <label className="flex items-start gap-2">
        <input className="mt-1" name="consent" value="yes" type="checkbox" required />{t(lang, " Я имею право использовать фото и разрешаю передать его поставщику генерации. Если на фото ребёнок, у меня есть согласие его законного представителя. ", " Я маю право використовувати фото й дозволяю передати його провайдеру генерації. Якщо на фото дитина, я маю згоду її законного представника. ")}</label>
      <Link className="text-sm underline" href={l("/konfidentsiynist")}>{t(lang, "Как мы обрабатываем фото", "Як ми обробляємо фото")}</Link>
      <div className="space-y-3 rounded-2xl border border-white/10 bg-slate-950/40 p-4">
        <h3 className="flex items-center gap-2 font-semibold"><Mail className="h-4 w-4 text-amber-200" aria-hidden="true" />{t(lang, " Email для заказа", " Електронна пошта для замовлення")}</h3>
        <p className="text-sm text-slate-300">{t(lang, "На этот адрес придёт ссылка на ролик. Подтверждение проходит прямо здесь, фото останется в форме.", "На цю адресу надійде посилання на ролик. Підтвердження відбувається тут, фото залишиться у формі.")}</p>
        {verifiedEmail ? <p className="flex items-center gap-2 text-emerald-200"><Check className="h-4 w-4" aria-hidden="true" />{verifiedEmail}</p> : <>
          <input aria-label="Email" className={field} type="email" autoComplete="email" placeholder="you@example.com" value={address} readOnly={codeSent} onChange={event => setAddress(event.target.value)} />
          {codeSent && <>
            <input aria-label={t(lang, "Код из письма", "Код із листа")} className={field} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder={t(lang, "Код из письма", "Код із листа")} value={code} onChange={event => setCode(event.target.value)} />
            {devCode && <p className="text-sm text-amber-200">{t(lang, "Код для локального теста: ", "Код для локального тесту: ")}{devCode}</p>}
          </>}
          <div className="flex flex-wrap gap-2">
            <button className={secondary} type="button" disabled={authBusy} onClick={() => void confirmEmail(codeSent)}>{codeSent ? t(lang, "Подтвердить email", "Підтвердити електронну пошту") : t(lang, "Получить код", "Отримати код")}</button>
            {codeSent && <button className={secondary} type="button" disabled={authBusy} onClick={() => { setCodeSent(false); setCode(""); setAuthError(""); setDevCode(""); }}>{t(lang, "Изменить email или запросить новый код", "Змінити адресу або запросити новий код")}</button>}
          </div>
          {authError && <p role="alert">{authError}</p>}
        </>}
      </div>
      <div className="rounded-xl bg-sky-300/10 p-4 text-sm text-sky-100">
        <CreditCard className="mb-2 h-5 w-5" aria-hidden="true" />
        <p>{t(lang, "На странице mono вы подтвердите резервирование. Банк временно зарезервирует ", "На сторінці mono ви підтвердите резервування. Банк тимчасово зарезервує ")}{price}{t(lang, " грн. Деньги спишутся, когда вы выберете ролик. При отказе или истечении срока мы отправим запрос на снятие резерва.", " грн. Гроші спишуться, коли ви виберете ролик. Якщо ви відмовитеся або строк спливе, ми надішлемо запит на зняття резерву.")}</p>
      </div>
      <p className="text-sm text-slate-300">{t(lang, `Срок хранения после оплаты: ${retentionDays} дн.`, `Строк зберігання після оплати: ${retentionDays} дн.`)}</p>
      {error && <p role="alert">{errors(lang)[error] ?? t(lang, "Не удалось создать заказ. Попробуйте снова.", "Не вдалося створити замовлення. Спробуйте ще раз.")}</p>}
      <button className={button} disabled={busy || !verifiedEmail}>{busy ? t(lang, "Открываем страницу mono…", "Відкриваємо сторінку mono…") : t(lang, `Подтвердить резерв ${price} грн`, `Підтвердити резерв ${price} грн`)}</button>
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
const statuses = (lang: Lang): Record<string, string> => ({
  checkout: t(lang, "Создаём счёт…", "Створюємо рахунок…"),
  hold: t(lang, "Подтвердите резервирование на странице mono. После подтверждения мы начнём готовить ролик.", "Підтвердьте резервування на сторінці mono. Після підтвердження ми почнемо готувати ролик."),
  queued: t(lang, "Ролик в очереди.", "Ролик у черзі."),
  submitting: t(lang, "Готовим фото. Скоро начнём создание ролика.", "Готуємо фото до створення ролика."),
  rendering: t(lang, "Генерируем ролик.", "Створюємо ролик."),
  preview: t(lang, "Выберите ролик, который хотите получить.", "Виберіть ролик, який хочете отримати."),
  capturing: t(lang, "Ждём подтверждения списания.", "Чекаємо на підтвердження списання."),
  cancelling: t(lang, "Отменяем заказ и проверяем снятие блокировки.", "Скасовуємо замовлення й перевіряємо зняття резерву."),
  paid: t(lang, "Ролик оплачен.", "Ролик оплачено."),
  closed: t(lang, "Заказ закрыт.", "Замовлення закрито."),
});

function closedMessage(order: Review, lang: Lang): { title: string; text: string } {
  switch (order.reason) {
    case "payment_verification": return { title: t(lang, "Подтверждение оплаты не завершено", "Підтвердження оплати не завершено"), text: t(lang, "Банк сообщил, что проверка 3‑D Secure не пройдена. Сумма не списана. Оформите заказ заново и подтвердите оплату в приложении банка или по коду из SMS.", "Банк повідомив, що перевірка 3‑D Secure не пройдена. Суму не списано. Оформіть нове замовлення й підтвердьте операцію в застосунку банку або кодом із SMS.") };
    case "payment_failed": return { title: t(lang, "Оплата не прошла", "Оплата не пройшла"), text: t(lang, "Банк не подтвердил оплату. Проверьте, разрешены ли интернет-платежи по карте и достаточно ли средств, или выберите другую карту. Затем оформите заказ заново.", "Банк не підтвердив оплату. Перевірте, чи дозволені онлайн-платежі та чи достатньо коштів, або виберіть іншу картку. Потім оформіть нове замовлення.") };
    case "payment_expired": return { title: t(lang, "Срок оплаты истёк", "Строк оплати сплив"), text: t(lang, "Банк не получил подтверждение вовремя. Оформите заказ заново и завершите оплату на странице mono.", "Банк не отримав підтвердження вчасно. Оформіть нове замовлення та підтвердьте операцію на сторінці mono.") };
    case "payment_reversed": return { title: t(lang, "Оплата отменена", "Оплату скасовано"), text: t(lang, "Банк отменил операцию. Если хотите получить ролик, оформите новый заказ и завершите оплату.", "Банк скасував операцію. Якщо хочете отримати ролик, оформіть нове замовлення.") };
    case "refused": return { title: t(lang, "Вы отказались от ролика", "Ви відмовилися від ролика"), text: t(lang, "Заказ отменён, резерв снят, ролики удалены. Если хотите попробовать с другим фото или описанием, оформите новый заказ.", "Замовлення скасовано, резерв знято, ролики видалено. Щоб спробувати з іншим фото чи описом, оформіть нове замовлення.") };
    case "expired": return { title: t(lang, "Время на выбор ролика истекло", "Час на вибір ролика сплив"), text: t(lang, "Резерв снят, неоплаченные ролики удалены. Чтобы получить новый ролик, оформите заказ заново.", "Резерв знято, неоплачені ролики видалено. Щоб отримати новий ролик, оформіть нове замовлення.") };
    case "cancelled": return { title: t(lang, "Заказ отменён", "Замовлення скасовано"), text: t(lang, "Мы отменили заказ. Если банк резервировал сумму, резерв снят. Вы можете оформить новый заказ.", "Ми скасували замовлення. Якщо банк резервував суму, резерв знято. Ви можете оформити нове замовлення.") };
    default:
      return order.error
        ? { title: t(lang, "Не удалось оживить фото", "Не вдалося оживити фото"), text: t(lang, "Генерация завершилась ошибкой, заказ отменён. Попробуйте ещё раз с простым описанием движения или другим фото.", "Під час створення ролика сталася помилка, замовлення скасовано. Спробуйте ще раз із простим описом руху або іншим фото.") }
        : { title: t(lang, "Заказ завершился с ошибкой", "Під час замовлення сталася помилка"), text: t(lang, "Завершить заказ не удалось. Попробуйте оформить его заново. Если ошибка повторится, обратитесь в поддержку.", "Не вдалося завершити замовлення. Спробуйте оформити його знову. Якщо помилка повториться, зверніться до підтримки.") };
  }
}

function kyivDeadline(at: number, lang: Lang) {
  return new Intl.DateTimeFormat(lang === "uk" ? "uk-UA" : "ru-RU", {
    dateStyle: "long", timeStyle: "short", timeZone: "Europe/Kyiv",
  }).format(at);
}

function GenerationProgress({ startedAt, repeat }: { startedAt?: number; repeat: boolean }) {
  const { lang } = useLanguage();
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
      <h3 className="text-xl font-semibold">{repeat ? t(lang, "Готовим новый вариант", "Готуємо новий варіант") : t(lang, "Оживляем ваше фото", "Оживлюємо ваше фото")}</h3>
      <p className="mt-2 text-slate-200">{seconds >= 120
        ? t(lang, "В этот раз генерация занимает чуть больше времени. Как только ролик будет готов, он появится здесь.", "Цього разу створення ролика триває трохи довше. Щойно він буде готовий, то з’явиться тут.")
        : t(lang, "Готовый ролик появится здесь автоматически.", "Готовий ролик з’явиться тут автоматично.")}</p>
    </div>
    <progress className="h-2.5 w-full accent-amber-300" aria-label={t(lang, "Примерный прогресс генерации", "Орієнтовний прогрес створення ролика")} value={percent} max={100} />
    <p className="text-xs text-slate-300">{t(lang, "Прогресс оценивается по времени ожидания.", "Прогрес оцінюється за часом очікування.")}</p>
  </div>;
}

export function PhotoAnimationReview({ id }: { id: string }) {
  const { lang, l } = useLanguage();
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
  const closed = order?.state === "closed" ? closedMessage(order, lang) : null;
  const paid = order?.state === "paid";
  const downloadable = paid && !order.purged && Boolean(order.selected && order.retention && Date.now() < order.retention);
  const canCancel = Boolean(order && ["hold", "queued", "rendering", "submitting", "preview"].includes(order.state));
  const step = !order || ["checkout", "hold"].includes(order.state) || order.reason?.startsWith("payment_") ? 1 : paid ? 3 : 2;
  return <Shell step={step}>
    {!paid && <h2 className="text-xl font-semibold">{closed?.title ?? stages(lang)[step].label}</h2>}
    {error && <p role="alert">{errors(lang)[error] ?? t(lang, "Произошёл сбой. Попробуйте снова.", "Сталася помилка. Спробуйте ще раз.")}</p>}
    {error === "verify_email" && <Link className={button} href={l("/my-orders")}>{t(lang, "Войти по email", "Увійти за електронною поштою")}</Link>}
    {!order && !error && <p>{t(lang, "Загружаем заказ…", "Завантажуємо замовлення…")}</p>}
    {closed && <div className="space-y-4">
      <p className="leading-relaxed text-slate-200">{closed.text}</p>
      <Link className={`${button} inline-block`} href={l("/create/photo-animation")}>{t(lang, "Оформить новый заказ", "Оформити нове замовлення")}</Link>
    </div>}
    {order && !closed && !paid && <>
      {generating ? <GenerationProgress startedAt={startingRetryAt ?? order.generationStartedAt} repeat={order.ready.length > 0} /> :
        !reviewing && <p className="rounded-xl border border-white/10 bg-slate-950/40 p-4" aria-live="polite">{statuses(lang)[order.state]}</p>}
      {order.state === "hold" && (order.sandbox
        ? <button className={button} disabled={busy} onClick={() => void act("sandbox")}>{t(lang, "Подтвердить тестовую оплату", "Підтвердити тестову оплату")}</button>
        : order.paymentUrl && <a className={button} href={order.paymentUrl}>{t(lang, "Перейти на страницу mono", "Перейти на сторінку mono")}</a>)}
      {reviewing && <>
        <p className="flex items-start gap-2 text-sm text-slate-300"><CircleHelp className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" />{t(lang, " Здесь показано превью 480p с водяным знаком.", " Тут показано попередній перегляд у 480p із водяним знаком.")}</p>
        {order.error && <p role="status" className="text-amber-200">{t(lang, "Новый вариант создать не удалось. Предыдущий ролик по-прежнему доступен.", "Не вдалося створити новий варіант. Попередній ролик доступний.")}</p>}
        {order.deadline && <p className="rounded-xl border border-white/10 bg-slate-950/40 p-3 text-sm text-slate-200">{t(lang, " Храним неоплаченные ролики до ", " Зберігаємо неоплачені ролики до ")}<strong>{kyivDeadline(order.deadline, lang)}{t(lang, " по Киеву", " за Києвом")}</strong>{t(lang, ". После этого ролики будут удалены, а мы отправим запрос на снятие резерва. ", ". Після цього ролики буде видалено, а ми надішлемо запит на зняття резерву. ")}</p>}
        {allowDecision && order.ready.length > 1 && <p className="text-sm text-slate-200">{t(lang, "Выберите лучший вариант. После подтверждения спишется ", "Виберіть найкращий варіант. Після підтвердження спишеться ")}<strong>{order.price / 100}{t(lang, " грн", " грн")}</strong>{t(lang, ", и вы получите видео в ", ", і ви отримаєте відео в ")}<strong>{order.resolution}</strong>{t(lang, " без водяного знака.", " без водяного знака.")}</p>}
        {order.ready.map(version => <section key={version} className="space-y-3 rounded-xl border border-white/15 p-4">
          {order.ready.length > 1 && <h3>{t(lang, "Вариант ", "Варіант ")}{version}</h3>}
          <video className="mx-auto max-h-96 w-full" src={`${endpoint}/asset?version=${version}`}
            controls controlsList="nodownload" disablePictureInPicture playsInline preload="metadata" />
          {allowDecision && order.ready.length > 1 && <button className={button} disabled={busy} onClick={() => void act("accept", version)}>{t(lang, " Подтвердить вариант ", " Підтвердити варіант ")}{version}
          </button>}
        </section>)}
        {allowDecision && order.retries > 0 && <div className="space-y-3 rounded-xl border border-white/10 p-4">
          <h3 className="font-semibold">{t(lang, "Попробовать ещё раз", "Спробувати ще раз")}</h3>
          <p className="text-sm text-slate-300">{t(lang, "Если движение получилось неудачным, можно бесплатно создать новый вариант. Осталось повторов: ", "Якщо рух вийшов невдалим, можна безкоштовно створити новий варіант. Залишилося повторів: ")}<strong>{order.retries}</strong>{t(lang, ". Предыдущий ролик сохранится и снова появится, когда новый будет готов.", ". Попередній ролик збережеться й знову з’явиться, коли новий буде готовий.")}</p>
          <label className="block">{t(lang, "Уточнить движение (необязательно) ", "Уточнити рух (необов’язково) ")}<span className="mb-2 block text-sm text-slate-300">{t(lang, "Опишите, что должно измениться в новом варианте. Например, «Лёгкая улыбка, без поворота головы». Если оставить поле пустым, используем прежнее описание.", "Опишіть, що має змінитися. Наприклад, «Легка усмішка, без повороту голови». Якщо залишити поле порожнім, використаємо попередній опис.")}</span>
            <textarea className={field} maxLength={400} value={prompt} onChange={event => setPrompt(event.target.value)} />
          </label>
          <button className={secondary} disabled={busy} onClick={() => void act("retry")}>{t(lang, "Создать новый вариант", "Створити новий варіант")}</button>
        </div>}
        {allowDecision && order.ready.length === 1 && <p className="text-sm text-slate-200">{t(lang, "Подтверждая ролик, вы оплачиваете ", "Підтверджуючи ролик, ви сплачуєте ")}<strong>{order.price / 100}{t(lang, " грн", " грн")}</strong>{t(lang, " и получаете видео в ", " й отримуєте відео в ")}<strong>{order.resolution}</strong>{t(lang, " без водяного знака.", " без водяного знака.")}</p>}
      </>}
    </>}
    {order && paid && <div className="space-y-5">
      <div className="rounded-2xl border border-emerald-300/25 bg-gradient-to-br from-emerald-950/80 to-slate-950 p-6 sm:p-8">
        <div className="mb-4 inline-flex rounded-full bg-emerald-300/15 p-4 text-emerald-200"><Check className="h-8 w-8" aria-hidden="true" /></div>
        <h2 className="text-2xl font-semibold">{t(lang, "Спасибо за покупку!", "Дякуємо за покупку!")}</h2>
        <p className="mt-2 text-emerald-50">{downloadable ? t(lang, "Ваш ролик готов. Скачайте его в полном качестве или отправьте себе в Telegram.", "Ваш ролик готовий. Завантажте його в повній якості або надішліть собі в Telegram.") : t(lang, "Срок хранения ролика истёк. Информация о покупке осталась в разделе «Мои заказы».", "Строк зберігання ролика сплив. Інформація про покупку залишилася в розділі «Мої замовлення».")}</p>
      </div>
      {downloadable && <div className="flex flex-wrap gap-3">
        <a className={`${button} inline-flex items-center gap-2`} href={`${endpoint}/asset?version=${order.selected}&full=1`}><Download className="h-4 w-4" aria-hidden="true" />{t(lang, " Скачать видео", " Завантажити відео")}</a>
        <button className={`${secondary} inline-flex items-center gap-2 border-sky-400/40 text-sky-100`} disabled={busy} onClick={() => void act("telegram")}><Send className="h-4 w-4" aria-hidden="true" />{t(lang, " Отправить в Telegram", " Надіслати в Telegram")}</button>
      </div>}
      {!order.sandbox && <ReceiptDownload href={"/api/orders/" + id + "/receipt?product=photo-animation"} className={secondary} />}
      {downloadable && order.retention && <div className="rounded-xl border border-white/10 bg-slate-950/40 p-4 text-sm text-slate-200">
        <h3 className="mb-1 flex items-center gap-2 font-semibold"><FolderHeart className="h-4 w-4 text-amber-200" aria-hidden="true" />{t(lang, " Где найти ролик позже", " Де знайти ролик пізніше")}</h3>
        <p>{t(lang, "Он доступен в разделе «Мои заказы» при входе с тем же email. Храним видео до ", "Він доступний у розділі «Мої замовлення» після входу за тією ж адресою. Зберігаємо відео до ")}<strong>{kyivDeadline(order.retention, lang)}{t(lang, " по Киеву", " за Києвом")}</strong>{t(lang, ". После этого файл будет удалён, поэтому сохраните копию заранее.", ". Після цього файл буде видалено, тож збережіть копію заздалегідь.")}</p>
      </div>}
      {telegramUrl && <div className="space-y-2 rounded-xl border border-sky-300/25 bg-sky-300/10 p-4" aria-live="polite">
        {order.telegramDelivered ? <p>{t(lang, "Ролик отправлен в Telegram.", "Ролик надіслано в Telegram.")}</p> : <>
          <p>{t(lang, "Откройте бота и нажмите «Запустить». Ролик придёт в чат с ботом.", "Відкрийте бота й натисніть «Запустити». Ролик надійде в чат із ботом.")}</p>
          <a className="inline-flex items-center gap-2 text-sky-200 underline" href={telegramUrl} target="_blank" rel="noreferrer"><Send className="h-4 w-4" aria-hidden="true" />{t(lang, " Открыть Telegram", " Відкрити Telegram")}</a>
        </>}
      </div>}
    </div>}
    <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
      {allowDecision && order.ready.length === 1 && <button className={button} disabled={busy} onClick={() => void act("accept", order.ready[0])}>{t(lang, "Подтвердить", "Підтвердити")}</button>}
      {canCancel && <button className={danger} disabled={busy} onClick={() => {
        if (window.confirm(t(lang, "Отменить заказ и разблокировать сумму?", "Скасувати замовлення та зняти резерв?"))) void act("cancel");
      }}>{t(lang, "Отменить заказ", "Скасувати замовлення")}</button>}
      <Link href={l("/my-orders")} className={`${secondary} inline-flex items-center gap-2`}><FolderHeart className="h-4 w-4" aria-hidden="true" />{t(lang, " Мои заказы", " Мої замовлення")}</Link>
    </div>
  </Shell>;
}

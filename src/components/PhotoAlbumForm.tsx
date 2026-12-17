"use client";
import { AlbumTiming } from "@/components/AlbumTiming";


import { albumCopy } from "@/lib/photo-album/copy";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Monitor,
  Smartphone,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { PhotoAlbumEmail } from "@/components/PhotoAlbumEmail";
import { quotePhotoAlbum } from "@/lib/photo-album/pricing";
import type { getPhotoAlbumSettings } from "@/lib/photo-album/settings";

import { AlbumFrames, type Frame } from "./AlbumFrames";
import { AlbumMusic, timeLabel } from "./AlbumMusic";
import { PhotoAlbumStoryboard } from "./PhotoAlbumStoryboard";
type Settings = Awaited<ReturnType<typeof getPhotoAlbumSettings>>;
const styles = {
  classic: "Классика",
  paper: "Альбом",
  retro: "Ретро",
  cinema: "Кино",
};
type DraftResume = { id: string; assets: Record<string, string> };

function rememberDraft(email: string, draft: DraftResume | null) {
  try {
    const key = "videovitannya.album-upload." + email.toLowerCase();
    if (draft) sessionStorage.setItem(key, JSON.stringify(draft));
    else sessionStorage.removeItem(key);
  } catch {
    // Uploading still works if browser storage is disabled.
  }
}
const field =
  "mt-1 block w-full rounded-xl border border-[var(--color-rule)] bg-[var(--color-surface)] px-3 py-2.5 font-normal";
const card = "tactile-card space-y-4 p-5 sm:p-7";
const jsonHeaders = { "Content-Type": "application/json" };
const apiErrors: Record<string, string> = {
  verify_email: "Подтвердите почту ещё раз и повторите отправку.",
  invalid_album:
    "Проверьте подписи, длину названия и выбранный фрагмент музыки.",
  invalid_photos: "Проверьте количество и формат фотографий.",
  invalid_photo:
    "Подойдёт JPEG, PNG или WebP от 128 пикселей по каждой стороне, до 10 МБ.",
  invalid_music:
    "Проверьте аудиофайл и начало фрагмента. Можно выбрать другую композицию.",
  invalid_prompt: "Измените пожелание к движению и попробуйте снова.",
  order_busy:
    "Пока сохраняется предыдущее изменение. Повторите отправку через несколько секунд.",
  provider_unavailable:
    "Сейчас не удаётся запустить оживление. Попробуйте позже.",
  limit_reached:
    "Достигнут суточный лимит альбомов. Вы можете открыть созданный альбом в личном кабинете.",
  upload_limit:
    "Достигнут лимит загрузок для этого черновика. Создайте новый альбом.",
  order_expired: "Срок действия черновика истёк. Создайте новый альбом.",
};

async function post<T>(
  url: string,
  body: BodyInit,
  headers?: Record<string, string>,
): Promise<T> {
  const response = await fetch(url, { method: "POST", body, headers });
  const result = await response.json().catch(() => null);
  if (response.status === 401)
    throw new Error(apiErrors.verify_email, { cause: "verify_email" });
  if (!response.ok || !result)
    throw new Error(
      apiErrors[result?.error] ||
        "Не удалось сохранить альбом. Попробуйте ещё раз.",
    );
  return result as T;
}

export function PhotoAlbumForm({
  email,
  settings,
  initialTrack,
  seconds,
}: {
  email: string | null;
  settings: Settings;
  initialTrack?: string;
  seconds: number;
}) {
  const { lang, l } = useLanguage();
  const t = albumCopy(lang);
  const [step, setStep] = useState(0);
  const [style, setStyle] = useState<keyof typeof styles>("classic");
  const first =
    settings.tracks.find((t) => t.id === initialTrack) ?? settings.tracks[0];
  const [songUrl, setSongUrl] = useState("");
  const [validSong, setValidSong] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const steps = [t("Фото"), t("Оформление"), t("Музыка"), t("Просмотр")];
  function go(n: number) {
    setStep(n);
    setError("");
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  const router = useRouter();
  const [verifiedEmail, setVerifiedEmail] = useState(email);
  const [frames, setFrames] = useState<Frame[]>([]);
  const [title, setTitle] = useState("");
  const [dedication, setDedication] = useState("");
  const [aspect, setAspect] = useState<"16:9" | "9:16">("16:9");
  const [trackId, setTrackId] = useState(first?.id || "");
  const [ownMusic, setOwnMusic] = useState(!settings.tracks.length);
  const [song, setSong] = useState<File | null>(null);
  const [musicStart, setMusicStart] = useState(first?.start ?? 0);
  useEffect(() => {
    if (!song) {
      setSongUrl("");
      return;
    }
    const url = URL.createObjectURL(song);
    setSongUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [song]);
  const [musicConsent, setMusicConsent] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const draft = useRef("");
  const assets = useRef<Record<string, string>>({});
  const fingerprints = useRef(new WeakMap<File, string>());
  const [savedId, setSavedId] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [checkingDraft, setCheckingDraft] = useState(Boolean(email));
  const urls = useRef(new Set<string>());
  const submitLock = useRef(false);
  const track = settings.tracks.find((item) => item.id === trackId);
  const pricedCount = Math.max(frames.length, settings.minPhotos);
  const price = quotePhotoAlbum(pricedCount, settings);

  useEffect(() => {
    const currentUrls = urls.current;
    return () => currentUrls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  useEffect(() => {
    if (!verifiedEmail) return;
    const address = verifiedEmail;
    let active = true;
    async function restore() {
      try {
        const raw = sessionStorage.getItem(
          "videovitannya.album-upload." + address.toLowerCase(),
        );
        const saved: DraftResume | null = raw ? JSON.parse(raw) : null;
        draft.current = "";
        assets.current = {};
        setSavedId("");
        if (!saved || !/^ord_[a-f0-9]{16}$/.test(saved.id)) return;
        draft.current = saved.id;
        assets.current = saved.assets || {};
        setSavedId(saved.id);
        const response = await fetch(`/api/photo-albums/${saved.id}`, {
          cache: "no-store",
        });
        const state = response.ok ? (await response.json()).state : undefined;
        if (!active) return;
        if (
          response.status === 404 ||
          response.status === 410 ||
          (state && state !== "draft")
        ) {
          draft.current = "";
          assets.current = {};
          rememberDraft(address, null);
          setSavedId("");
          if (
            [
              "previewing",
              "preview",
              "checkout",
              "generating",
              "assembling",
              "paid",
            ].includes(state)
          ) {
            router.replace(l(`/album-orders/${saved.id}`));
          }
        }
      } catch {
        /* Leave a recoverable draft intact after a network interruption. */
      } finally {
        if (active) setCheckingDraft(false);
      }
    }
    void restore();
    return () => {
      active = false;
    };
  }, [verifiedEmail, router, l]);

  async function discardDraft() {
    if (!verifiedEmail || !draft.current || submitLock.current) return;
    submitLock.current = true;
    setBusy(true);
    try {
      await post(
        `/api/photo-albums/${draft.current}`,
        JSON.stringify({ action: "cancel" }),
        jsonHeaders,
      );
      rememberDraft(verifiedEmail, null);
      draft.current = "";
      assets.current = {};
      setError("");
      setSavedId("");
    } catch {
      setError(
        t(
          "Не удалось отменить черновик. Откройте заказ и проверьте его статус.",
        ),
      );
    } finally {
      setConfirmDiscard(false);
      setBusy(false);
      submitLock.current = false;
    }
  }

  function addPhotos(files: FileList | null, replace?: Frame) {
    if (!files?.length) return;
    const selected = Array.from(files);
    if (!replace && selected.length + frames.length > settings.maxPhotos) {
      setError(
        t(
          "В один альбом можно добавить до {0} фотографий.",
          settings.maxPhotos,
        ),
      );
      return;
    }
    const invalid = selected.find(
      (file) =>
        !/\.(jpe?g|png|webp)$/i.test(file.name) ||
        file.size > 10 * 1024 * 1024 ||
        !file.size,
    );
    if (invalid) {
      setError(
        t(
          "Файл «{0}» не подходит. Выберите JPEG, PNG или WebP до 10 МБ.",
          invalid.name,
        ),
      );
      return;
    }
    const added = selected.map((file) => {
      const url = URL.createObjectURL(file);
      urls.current.add(url);
      return { file, url, id: crypto.randomUUID(), caption: "", prompt: "" };
    });
    if (replace) {
      URL.revokeObjectURL(replace.url);
      urls.current.delete(replace.url);
      setFrames((old) =>
        old.map((f) =>
          f.id === replace.id
            ? { ...f, url: added[0].url, file: added[0].file }
            : f,
        ),
      );
    } else setFrames((previous) => [...previous, ...added]);
    setError("");
  }

  function remove(frame: Frame) {
    URL.revokeObjectURL(frame.url);
    urls.current.delete(frame.url);
    setFrames((current) => current.filter((item) => item.id !== frame.id));
  }

  function move(index: number, delta: number) {
    setFrames((current) => {
      const next = current.slice();
      const [frame] = next.splice(index, 1);
      next.splice(index + delta, 0, frame);
      return next;
    });
  }

  function edit(
    id: string,
    change: Partial<Pick<Frame, "prompt" | "caption">>,
  ) {
    setFrames((current) =>
      current.map((item) => (item.id === id ? { ...item, ...change } : item)),
    );
  }

  async function upload(
    file: File,
    kind: "photo" | "music",
    occurrences: Map<string, number>,
  ) {
    let hash = fingerprints.current.get(file);
    if (!hash) {
      const digest = new Uint8Array(
        await crypto.subtle.digest("SHA-256", await file.arrayBuffer()),
      );
      hash = Array.from(digest, (byte) =>
        byte.toString(16).padStart(2, "0"),
      ).join("");
      fingerprints.current.set(file, hash);
    }
    const occurrence = occurrences.get(hash) ?? 0;
    occurrences.set(hash, occurrence + 1);
    const key = `${kind}.${hash}.${occurrence}`;
    const saved = assets.current[key];
    if (saved) return saved;
    const body = new FormData();
    body.append("kind", kind);
    body.append("file", file);
    const { assetId } = await post<{ assetId: string }>(
      `/api/photo-albums/${draft.current}/upload`,
      body,
    );
    assets.current[key] = assetId;
    if (verifiedEmail)
      rememberDraft(verifiedEmail, {
        id: draft.current,
        assets: assets.current,
      });
    return assetId;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (step !== 3 || checkingDraft || submitLock.current) return;
    if (
      frames.length < settings.minPhotos ||
      frames.length > settings.maxPhotos
    ) {
      setError(
        t(
          "Выберите от {0} до {1} фотографий.",
          settings.minPhotos,
          settings.maxPhotos,
        ),
      );
      return;
    }
    if (
      !verifiedEmail ||
      !consent ||
      (ownMusic && (!song || !validSong || !musicConsent)) ||
      (!ownMusic && !track)
    )
      return;
    submitLock.current = true;
    setError("");
    setBusy(true);
    try {
      setProgress(t("Сохраняем альбом…"));
      if (!draft.current) {
        const result = await post<{ id: string }>(
          "/api/photo-albums",
          JSON.stringify({ lang, consent }),
          jsonHeaders,
        );
        draft.current = result.id;
        setSavedId(result.id);
        rememberDraft(verifiedEmail, { id: result.id, assets: assets.current });
      }
      const scenes = [];
      const occurrences = new Map<string, number>();
      for (const [index, frame] of frames.entries()) {
        setProgress(t("Загружаем фото {0} из {1}…", index + 1, frames.length));
        scenes.push({
          assetId: await upload(frame.file, "photo", occurrences),
          caption: frame.caption.trim(),
          prompt: frame.prompt.trim(),
        });
      }
      setProgress(t("Готовим музыку…"));
      const musicId =
        ownMusic && song ? await upload(song, "music", occurrences) : undefined;
      setProgress(t("Запускаем оживление первого фото…"));
      const endpoint = `/api/photo-albums/${draft.current}`;
      await post(
        endpoint,
        JSON.stringify({
          action: "preview",
          scenes,
          title: title.trim(),
          dedication: dedication.trim(),
          aspect,
          style,
          musicId,
          musicTrack: ownMusic ? undefined : trackId,
          musicStart,
          musicConsent: ownMusic && musicConsent,
        }),
        jsonHeaders,
      );
      rememberDraft(verifiedEmail, null);
      router.push(l(`/album-orders/${draft.current}`));
    } catch (cause) {
      if (cause instanceof Error && cause.cause === "verify_email")
        setVerifiedEmail(null);
      // A lost response can follow an accepted preview. Open the existing order in that case.
      if (draft.current) {
        const state = await fetch(`/api/photo-albums/${draft.current}`, {
          cache: "no-store",
        })
          .then((response) => (response.ok ? response.json() : null))
          .catch(() => null);
        if (state?.state && state.state !== "draft") {
          rememberDraft(verifiedEmail, null);
          router.push(l(`/album-orders/${draft.current}`));
          return;
        }
      }
      setError(
        cause instanceof Error
          ? t(cause.message)
          : t("Не удалось загрузить альбом. Попробуйте ещё раз."),
      );
      setProgress("");
      setBusy(false);
      submitLock.current = false;
    }
  }

  const count = frames.length;
  const validPhoto = count >= settings.minPhotos;
  const musicOK = ownMusic
    ? !!(song && songUrl && validSong && musicConsent)
    : !!track;
  const ready =
    validPhoto && musicOK && !!verifiedEmail && consent && !checkingDraft;
  const duration = count * seconds;
  const hint = !validPhoto
    ? t("Минимум ") + settings.minPhotos + t(" фото")
    : step === 2 && !musicOK
      ? t("Выберите музыку и подтвердите права")
      : step === 3 && !verifiedEmail
        ? t("Подтвердите почту")
        : step === 3 && !consent
          ? t("Подтвердите согласие")
          : "";
  return (
    <div className="album-builder pb-32 lg:pb-14 space-y-5">
      <header>
        <Link
          href={l("/ozhyvyty-fotoalbom")}
          className="inline-flex items-center gap-2 text-sm"
        >
          <ArrowLeft size={16} />
          {t("Живой фотоальбом")}
        </Link>
        <h1
          ref={heading}
          tabIndex={-1}
          className="font-display text-3xl sm:text-5xl font-extrabold mt-2 outline-none"
        >
          {t("Ваш семейный фильм")}
        </h1>
      </header>
      {!settings.enabled ? (
        <p className={card}>{t("Приём заказов временно закрыт.")}</p>
      ) : (
        <>
          {savedId && !busy && (
            <div className="space-y-2 rounded-2xl bg-[var(--color-butter-bg)] p-4 text-sm">
              <p>
                {t(
                  "У вас есть незавершённая загрузка. После обновления страницы повторно выберите файлы и укажите настройки. Уже загруженные снимки будут использованы из черновика.",
                )}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  className="font-semibold underline"
                  href={l(`/album-orders/${savedId}`)}
                >
                  {t("Открыть черновик")}
                </Link>
                {confirmDiscard ? (
                  <>
                    <button
                      className="underline"
                      type="button"
                      onClick={() => void discardDraft()}
                    >
                      {t("Да, отменить загрузку")}
                    </button>
                    <button
                      className="underline"
                      type="button"
                      onClick={() => setConfirmDiscard(false)}
                    >
                      {t("Сохранить черновик")}
                    </button>
                  </>
                ) : (
                  <button
                    className="underline"
                    type="button"
                    onClick={() => setConfirmDiscard(true)}
                  >
                    {t("Отменить черновик")}
                  </button>
                )}
              </div>
            </div>
          )}

          <nav
            aria-label={t("Этапы создания фильма")}
            className="grid grid-cols-4 gap-1 sm:gap-4"
          >
            {steps.map((name, i) => (
              <button
                type="button"
                key={name}
                aria-current={step === i ? "step" : undefined}
                disabled={busy || i > step}
                onClick={() => go(i)}
                className={
                  "flex flex-col sm:flex-row gap-1.5 items-center justify-center py-3 border-b-2 font-semibold text-[11px] sm:text-base " +
                  (i === step
                    ? "border-[var(--color-accent)]"
                    : "border-[var(--color-rule)] " +
                      (i > step ? "opacity-60" : ""))
                }
              >
                <span
                  className={
                    "rounded-full size-7 grid place-items-center " +
                    (i === step
                      ? "bg-[var(--color-accent)] text-white"
                      : "bg-[var(--color-sage-bg)]")
                  }
                >
                  {i < step ? <Check size={16} /> : i + 1}
                </span>
                {name}
              </button>
            ))}
          </nav>
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_315px]">
            <div className="min-w-0 space-y-4">
              <form onSubmit={submit} id="photo-album-form">
                <fieldset disabled={busy} className={card + " min-w-0"}>
                  <h2 className="font-display font-extrabold text-2xl">
                    {
                      [
                        t("Выберите фотографии"),
                        t("Как будет выглядеть фильм"),
                        t("Музыка для вашей истории"),
                        t("Проверьте фильм"),
                      ][step]
                    }
                  </h2>
                  {step === 0 && (
                    <AlbumFrames
                      frames={frames}
                      add={addPhotos}
                      remove={remove}
                      move={move}
                      edit={edit}
                      min={settings.minPhotos}
                      max={settings.maxPhotos}
                    />
                  )}
                  {step === 1 && (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                        {(["16:9", "9:16"] as const).map((a) => (
                          <button
                            type="button"
                            className="album-option"
                            key={a}
                            aria-pressed={aspect === a}
                            onClick={() => setAspect(a)}
                          >
                            {a === "16:9" ? <Monitor /> : <Smartphone />}
                            {a === "16:9"
                              ? t("Для телевизора")
                              : t("Для телефона")}{" "}
                            · {a}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {(Object.keys(styles) as (keyof typeof styles)[]).map(
                          (k) => (
                            <button
                              type="button"
                              key={k}
                              className="album-option"
                              aria-pressed={style === k}
                              onClick={() => setStyle(k)}
                            >
                              <span data-film={k} className="block w-full">
                                <img
                                  className="aspect-video w-full object-cover"
                                  src={frames[0].url}
                                  alt=""
                                />
                              </span>
                              {t(styles[k])}
                            </button>
                          ),
                        )}
                      </div>
                      <div
                        data-film={style}
                        className={
                          "relative mx-auto rounded-lg overflow-hidden bg-[#191714] " +
                          (aspect === "16:9"
                            ? "aspect-video"
                            : "aspect-[9/16] max-h-96")
                        }
                      >
                        <img
                          src={frames[0].url}
                          className="w-full h-full object-contain"
                          alt={t("Заставка")}
                        />
                        {title && (
                          <span className="absolute top-[8%] left-1/2 -translate-x-1/2 text-center w-fit max-w-[94%] [overflow-wrap:anywhere] bg-black/65 text-white px-2">
                            {title}
                          </span>
                        )}
                      </div>
                      <label className="block">
                        {t("Название на первом кадре")}
                        <input
                          className={field}
                          maxLength={80}
                          placeholder={t("Мама, с юбилеем!")}
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                        />
                      </label>
                      <label className="block">
                        {t("Посвящение в финале")}
                        <input
                          className={field}
                          maxLength={160}
                          value={dedication}
                          onChange={(e) => setDedication(e.target.value)}
                          placeholder={t("Спасибо за наше счастливое детство")}
                        />
                      </label>
                      <p className="text-sm">
                        {t(
                          "Оба поля можно оставить пустыми. Расположение текста в готовом фильме может немного отличаться.",
                        )}
                      </p>
                    </>
                  )}
                  {step === 2 && (
                    <>
                      <div className="flex gap-2">
                        {[false, true].map((own) => (
                          <button
                            type="button"
                            key={String(own)}
                            className="album-option flex-1"
                            disabled={!own && !track}
                            aria-pressed={own === ownMusic}
                            onClick={() => {
                              if (own !== ownMusic) {
                                setOwnMusic(own);
                                setMusicStart(own ? 0 : (track?.start ?? 0));
                                setError("");
                              }
                            }}
                          >
                            {own ? t("Своя песня") : t("Коллекция")}
                          </button>
                        ))}
                      </div>
                      {ownMusic && (
                        <>
                          <label className="block">
                            {t("MP3, M4A или WAV до 20 МБ и 30 минут")}
                            <input
                              className={field + " file:underline"}
                              type="file"
                              accept=".mp3,.m4a,.wav"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                setValidSong(false);
                                if (
                                  file &&
                                  (!/\.(mp3|m4a|wav)$/i.test(file.name) ||
                                    !file.size ||
                                    file.size > 20 * 1024 * 1024)
                                ) {
                                  setError(
                                    t(
                                      "Выберите файл MP3, M4A или WAV до 20 МБ.",
                                    ),
                                  );
                                  e.target.value = "";
                                  setSong(null);
                                } else {
                                  setSong(file || null);
                                  setError("");
                                }
                                setMusicStart(0);

                                setMusicConsent(false);
                              }}
                            />
                          </label>
                          <label className="flex gap-2 items-start">
                            <input
                              type="checkbox"
                              checked={musicConsent}
                              onChange={(e) =>
                                setMusicConsent(e.target.checked)
                              }
                            />
                            {t(
                              "У меня есть право использовать эту запись в фильме.",
                            )}
                          </label>
                        </>
                      )}
                      {((!ownMusic && track) ||
                        (ownMusic && song && songUrl)) && (
                        <AlbumMusic
                          key={ownMusic ? songUrl : "library"}
                          tracks={ownMusic ? [] : settings.tracks}
                          current={
                            ownMusic
                              ? {
                                  title: song!.name,
                                  id: "own",
                                  previewUrl: songUrl,
                                  artist: "",
                                  mood: "",
                                  instruments: "",
                                  duration: 0,
                                  start: 0,
                                }
                              : track!
                          }
                          select={(t) => {
                            setTrackId(t.id);
                            setMusicStart(t.start);
                          }}
                          start={musicStart}
                          seconds={duration}
                          validateUpload={ownMusic ? setValidSong : undefined}
                          onStart={setMusicStart}
                        />
                      )}
                    </>
                  )}
                  {step === 3 && (
                    <>
                      <PhotoAlbumStoryboard
                        album={{
                          scenes: frames.map((f) => ({
                            imageUrl: f.url,
                            caption: f.caption,
                          })),
                          durationSeconds: seconds,
                          aspect,
                          style,
                          title,
                          dedication,
                          musicStart,
                          musicUrl: ownMusic ? songUrl : track?.previewUrl,
                        }}
                      />
                      <p className="text-sm break-words">
                        {t(styles[style])} · {aspect} ·{" "}
                        {ownMusic ? song?.name : track?.title} {t("с")}{" "}
                        {timeLabel(musicStart)}
                      </p>
                      <p>
                        {t(
                          "После отправки бесплатно оживим первый снимок. Если результат понравится, подтвердите резерв на карте. Спишем деньги после сборки фильма.",
                        )}
                      </p>
                    </>
                  )}
                  {error && (
                    <p role="alert" className="font-semibold text-red-800">
                      {error}
                    </p>
                  )}
                </fieldset>
              </form>
              {step === 3 && validPhoto && <AlbumTiming lang={lang} count={count} />}
              {step === 3 && !verifiedEmail && (
                <PhotoAlbumEmail
                  onVerified={(address) => {
                    setCheckingDraft(true);
                    setVerifiedEmail(address);
                  }}
                />
              )}
            </div>
            <aside className="album-total">
              <div className="hidden lg:block space-y-4">
                <h2 className="font-display text-2xl font-bold">
                  {t("Ваш фильм")}
                </h2>
                {count > 0 && (
                  <div className="flex -space-x-3">
                    {frames.slice(0, 5).map((f) => (
                      <img
                        key={f.id}
                        className="w-14 aspect-square rounded-lg border-2 border-white object-cover"
                        src={f.url}
                        alt=""
                      />
                    ))}
                  </div>
                )}
                <p>
                  {count} {t("из")} {settings.maxPhotos} {t("фото")}{" "}
                  {count > 0 && t(" · около ") + duration + t(" сек.")}
                </p>
                <p className="flex justify-between">
                  {t("Оживление")} {pricedCount} {t("фото")}
                  <span>{pricedCount * settings.perPhotoPriceUah} ₴</span>
                </p>
                <p className="flex justify-between">
                  {t("Монтаж")}
                  <span>{settings.assemblyPriceUah} ₴</span>
                </p>
                <hr className="border-[var(--color-rule)]" />
                <p className="text-sm">
                  {t(
                    "Первый кадр оживим бесплатно. Вы решите, заказывать ли фильм, после просмотра.",
                  )}
                </p>
              </div>
              <div aria-live="polite">
                <b className="text-xl">
                  {!validPhoto ? t("От ") : ""}
                  {price} ₴
                </b>
                <small id="album-action-hint" className="block">
                  {hint || count + t(" фото · ") + duration + t(" сек.")}
                </small>
              </div>
              {progress && (
                <p role="status" className="text-sm">
                  {progress}
                </p>
              )}
              {step === 3 && (
                <div className="album-consent">
                  <label className="flex cursor-pointer items-start gap-3 font-semibold">
                    <input
                      type="checkbox"
                      form="photo-album-form"
                      className="mt-0.5 size-5 shrink-0 cursor-pointer"
                      required
                      disabled={busy}
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                    />
                    {t(
                      "У меня есть согласие на обработку и анимацию этих снимков.",
                    )}
                  </label>
                  <Link
                    className="ml-8 mt-1 inline-block text-xs underline underline-offset-2"
                    href={l("/konfidentsiynist")}
                    target="_blank"
                    rel="noopener"
                  >
                    {t("Условия конфиденциальности")}
                  </Link>
                </div>
              )}
              <div className="flex gap-2">
                {step > 0 && (
                  <button
                    type="button"
                    aria-label={t("Назад")}
                    className="btn-secondary p-3"
                    disabled={busy}
                    onClick={() => go(step - 1)}
                  >
                    <ArrowLeft size={16} />
                  </button>
                )}
                {step < 3 ? (
                  <button
                    key="next"
                    type="button"
                    className="btn-primary flex-1 px-5 py-3 disabled:opacity-50"
                    disabled={busy || !validPhoto || (step === 2 && !musicOK)}
                    onClick={() => go(step + 1)}
                  >
                    {t("Далее")} <ArrowRight size={17} />
                  </button>
                ) : (
                  <button
                    key="submit"
                    form="photo-album-form"
                    aria-describedby="album-action-hint"
                    type="submit"
                    disabled={busy || !ready}
                    className="btn-primary flex-1 text-sm px-3 py-3 disabled:opacity-50"
                  >
                    {t("Оживить альбом")}
                  </button>
                )}
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}

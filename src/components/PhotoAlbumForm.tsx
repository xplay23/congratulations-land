"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Images, Trash2 } from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { PhotoAlbumEmail } from "@/components/PhotoAlbumEmail";
import { quotePhotoAlbum } from "@/lib/photo-album/pricing";
import type { getPhotoAlbumSettings } from "@/lib/photo-album/settings";

type Settings = Awaited<ReturnType<typeof getPhotoAlbumSettings>>;
type Frame = { id: string; file: File; url: string; prompt: string; caption: string };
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
  invalid_album: "Проверьте подписи, длину названия и выбранный фрагмент музыки.",
  invalid_photos: "Проверьте количество и формат фотографий.",
  invalid_photo: "Подойдёт JPEG, PNG или WebP от 128 пикселей по каждой стороне, до 10 МБ.",
  invalid_music: "Проверьте аудиофайл и начало фрагмента. Можно выбрать другую композицию.",
  invalid_prompt: "Измените пожелание к движению и попробуйте снова.",
  order_busy: "Пока сохраняется предыдущее изменение. Повторите отправку через несколько секунд.",
  provider_unavailable: "Сейчас не удаётся запустить оживление. Попробуйте позже.",
  limit_reached: "Достигнут суточный лимит альбомов. Вы можете открыть созданный альбом в личном кабинете.",
  upload_limit: "Достигнут лимит загрузок для этого черновика. Создайте новый альбом.",
  order_expired: "Срок действия черновика истёк. Создайте новый альбом.",
};

async function post<T>(url: string, body: BodyInit, headers?: Record<string, string>): Promise<T> {
  const response = await fetch(url, { method: "POST", body, headers });
  const result = await response.json().catch(() => null);
  if (response.status === 401) throw new Error(apiErrors.verify_email, { cause: "verify_email" });
  if (!response.ok || !result)
    throw new Error(apiErrors[result?.error] || "Не удалось сохранить альбом. Попробуйте ещё раз.");
  return result as T;
}

function ObjectAudio({ file, onDuration }: { file: File; onDuration: (duration: number) => void }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url ? (
    <audio
      controls
      preload="metadata"
      src={url}
      onLoadedMetadata={(e) => onDuration(e.currentTarget.duration)}
      className="w-full max-w-md"
    />
  ) : null;
}

export function PhotoAlbumForm({ email, settings }: { email: string | null; settings: Settings }) {
  const { lang, l } = useLanguage();
  const router = useRouter();
  const [verifiedEmail, setVerifiedEmail] = useState(email);
  const [frames, setFrames] = useState<Frame[]>([]);
  const [title, setTitle] = useState("");
  const [dedication, setDedication] = useState("");
  const [aspect, setAspect] = useState<"16:9" | "9:16">("16:9");
  const [trackId, setTrackId] = useState(settings.tracks[0]?.id || "");
  const [ownMusic, setOwnMusic] = useState(!settings.tracks.length);
  const [song, setSong] = useState<File | null>(null);
  const [musicStart, setMusicStart] = useState(0);
  const [musicDuration, setMusicDuration] = useState<number | null>(null);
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
        const raw = sessionStorage.getItem("videovitannya.album-upload." + address.toLowerCase());
        const saved: DraftResume | null = raw ? JSON.parse(raw) : null;
        draft.current = "";
        assets.current = {};
        setSavedId("");
        if (!saved || !/^ord_[a-f0-9]{16}$/.test(saved.id)) return;
        draft.current = saved.id;
        assets.current = saved.assets || {};
        setSavedId(saved.id);
        const response = await fetch(`/api/photo-albums/${saved.id}`, { cache: "no-store" });
        const state = response.ok ? (await response.json()).state : undefined;
        if (!active) return;
        if (response.status === 404 || response.status === 410 || (state && state !== "draft")) {
          draft.current = "";
          assets.current = {};
          rememberDraft(address, null);
          setSavedId("");
          if (["previewing", "preview", "checkout", "generating", "assembling", "paid"].includes(state)) {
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
      await post(`/api/photo-albums/${draft.current}`, JSON.stringify({ action: "cancel" }), jsonHeaders);
      rememberDraft(verifiedEmail, null);
      draft.current = "";
      assets.current = {};
      setError("");
      setSavedId("");
    } catch {
      setError("Не удалось отменить черновик. Откройте заказ и проверьте его статус.");
    } finally {
      setConfirmDiscard(false);
      setBusy(false);
      submitLock.current = false;
    }
  }

  function addPhotos(files: FileList | null) {
    if (!files?.length) return;
    const selected = Array.from(files);
    if (selected.length + frames.length > settings.maxPhotos) {
      setError(`В один альбом можно добавить до ${settings.maxPhotos} фотографий.`);
      return;
    }
    const invalid = selected.find(
      (file) => !/\.(jpe?g|png|webp)$/i.test(file.name) || file.size > 10 * 1024 * 1024 || !file.size,
    );
    if (invalid) {
      setError(`Файл «${invalid.name}» не подходит. Выберите JPEG, PNG или WebP до 10 МБ.`);
      return;
    }
    const added = selected.map((file) => {
      const url = URL.createObjectURL(file);
      urls.current.add(url);
      return { file, url, id: crypto.randomUUID(), caption: "", prompt: "" };
    });
    setFrames((previous) => [...previous, ...added]);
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

  function edit(id: string, change: Partial<Pick<Frame, "prompt" | "caption">>) {
    setFrames((current) => current.map((item) => (item.id === id ? { ...item, ...change } : item)));
  }

  async function upload(file: File, kind: "photo" | "music", occurrences: Map<string, number>) {
    let hash = fingerprints.current.get(file);
    if (!hash) {
      const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", await file.arrayBuffer()));
      hash = Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("");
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
    const { assetId } = await post<{ assetId: string }>(`/api/photo-albums/${draft.current}/upload`, body);
    assets.current[key] = assetId;
    if (verifiedEmail) rememberDraft(verifiedEmail, { id: draft.current, assets: assets.current });
    return assetId;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitLock.current) return;
    if (frames.length < settings.minPhotos || frames.length > settings.maxPhotos) {
      setError(`Выберите от ${settings.minPhotos} до ${settings.maxPhotos} фотографий.`);
      return;
    }
    if (!verifiedEmail || !consent || (ownMusic && (!song || !musicConsent)) || (!ownMusic && !track)) return;
    submitLock.current = true;
    setError("");
    setBusy(true);
    try {
      setProgress("Сохраняем альбом…");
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
        setProgress(`Загружаем фото ${index + 1} из ${frames.length}…`);
        scenes.push({
          assetId: await upload(frame.file, "photo", occurrences),
          caption: frame.caption.trim(),
          prompt: frame.prompt.trim(),
        });
      }
      setProgress("Готовим музыку…");
      const musicId = ownMusic && song ? await upload(song, "music", occurrences) : undefined;
      setProgress("Запускаем оживление первого фото…");
      const endpoint = `/api/photo-albums/${draft.current}`;
      await post(
        endpoint,
        JSON.stringify({
          action: "preview",
          scenes,
          title: title.trim(),
          dedication: dedication.trim(),
          aspect,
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
      if (cause instanceof Error && cause.cause === "verify_email") setVerifiedEmail(null);
      // A lost response can follow an accepted preview. Open the existing order in that case.
      if (draft.current) {
        const state = await fetch(`/api/photo-albums/${draft.current}`, { cache: "no-store" })
          .then((response) => (response.ok ? response.json() : null))
          .catch(() => null);
        if (state?.state && state.state !== "draft") {
          rememberDraft(verifiedEmail, null);
          router.push(l(`/album-orders/${draft.current}`));
          return;
        }
      }
      setError(cause instanceof Error ? cause.message : "Не удалось загрузить альбом. Попробуйте ещё раз.");
      setProgress("");
      setBusy(false);
      submitLock.current = false;
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-14 pt-3">
      <header className="space-y-3">
        <Link href={l("/ozhyvyty-fotoalbom")} className="text-sm underline">
          Об услуге
        </Link>
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Оживить фотоальбом</h1>
        <p className="max-w-prose text-[var(--color-ink-2)]">
          Соберите от {settings.minPhotos} до {settings.maxPhotos} снимков в фильм под музыку. Сначала вы
          увидите, как оживёт первое фото. После оплаты мы подготовим остальные кадры и смонтируем видео.
        </p>
      </header>
      {!settings.enabled ? (
        <p className={card}>Приём заказов временно закрыт.</p>
      ) : (
        <>
          {savedId && !busy && (
            <div className="space-y-2 rounded-2xl bg-[var(--color-butter-bg)] p-4 text-sm">
              <p>
                У вас есть незавершённая загрузка. После обновления страницы повторно выберите файлы и укажите
                настройки. Уже загруженные снимки будут использованы из черновика.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link className="font-semibold underline" href={l(`/album-orders/${savedId}`)}>
                  Открыть черновик
                </Link>
                {confirmDiscard ? (
                  <>
                    <button className="underline" type="button" onClick={() => void discardDraft()}>
                      Да, отменить загрузку
                    </button>
                    <button className="underline" type="button" onClick={() => setConfirmDiscard(false)}>
                      Сохранить черновик
                    </button>
                  </>
                ) : (
                  <button className="underline" type="button" onClick={() => setConfirmDiscard(true)}>
                    Отменить черновик
                  </button>
                )}
              </div>
            </div>
          )}
          <form onSubmit={submit} id="photo-album-form">
            <fieldset disabled={busy} className="min-w-0 space-y-5">
              <section className={card}>
                <h2 className="font-display text-xl font-bold">Фотографии</h2>
                <label className="block space-y-2 rounded-2xl border border-dashed border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] p-4">
                  <span className="flex items-center gap-2 font-semibold">
                    <Images aria-hidden="true" size={19} />
                    Добавить фотографии
                  </span>
                  <span className="block text-sm">JPEG, PNG или WebP, до 10 МБ за снимок.</span>
                  <input
                    className="block w-full text-sm"
                    aria-label="Выбрать фотографии"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={(e) => {
                      addPhotos(e.target.files);
                      e.target.value = "";
                    }}
                  />
                </label>
                {!!frames.length && (
                  <ol className="space-y-3">
                    {frames.map((frame, index) => (
                      <li key={frame.id} className="rounded-2xl border border-[var(--color-rule)] p-3 sm:p-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <img
                            src={frame.url}
                            alt={`Снимок ${index + 1}`}
                            className="h-16 w-16 shrink-0 rounded-lg bg-[var(--color-paper)] object-contain"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">
                              {index + 1}. {frame.file.name}
                            </p>
                            {index === 0 && (
                              <p className="text-xs text-[var(--color-sage-ink)]">
                                Этот кадр оживёт в бесплатном превью
                              </p>
                            )}
                          </div>
                          <div className="flex shrink-0">
                            <button
                              type="button"
                              disabled={!index}
                              className="rounded p-1.5 disabled:opacity-25 sm:p-2"
                              aria-label={`Переместить фото ${index + 1} выше`}
                              onClick={() => move(index, -1)}
                            >
                              <ArrowUp size={17} />
                            </button>
                            <button
                              type="button"
                              disabled={index === frames.length - 1}
                              className="rounded p-1.5 disabled:opacity-25 sm:p-2"
                              aria-label={`Переместить фото ${index + 1} ниже`}
                              onClick={() => move(index, 1)}
                            >
                              <ArrowDown size={17} />
                            </button>
                            <button
                              type="button"
                              className="rounded p-1.5 sm:p-2"
                              aria-label={`Удалить фото ${index + 1}`}
                              onClick={() => remove(frame)}
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>
                        </div>
                        <details className="mt-3 text-sm">
                          <summary className="cursor-pointer font-semibold">
                            Пожелание к движению и подпись
                          </summary>
                          <div className="mt-3 grid gap-3">
                            <label>
                              Как оживить этот снимок?{" "}
                              <input
                                className={field}
                                maxLength={400}
                                value={frame.prompt}
                                placeholder="Например, лёгкая улыбка"
                                onChange={(e) => edit(frame.id, { prompt: e.target.value })}
                              />
                            </label>
                            <label>
                              Подпись в фильме{" "}
                              <input
                                className={field}
                                maxLength={80}
                                value={frame.caption}
                                placeholder="Например, лето 1985 года"
                                onChange={(e) => edit(frame.id, { caption: e.target.value })}
                              />
                            </label>
                          </div>
                        </details>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
              <section className={card}>
                <h2 className="font-display text-xl font-bold">Музыка</h2>
                <div className="flex flex-wrap gap-5">
                  {settings.tracks.length > 0 && (
                    <label>
                      <input
                        type="radio"
                        name="music-source"
                        checked={!ownMusic}
                        onChange={() => {
                          setOwnMusic(false);
                          setMusicStart(0);
                          setMusicDuration(null);
                        }}
                      />{" "}
                      Из коллекции
                    </label>
                  )}
                  <label>
                    <input
                      type="radio"
                      name="music-source"
                      checked={ownMusic}
                      onChange={() => {
                        setOwnMusic(true);
                        setMusicStart(0);
                        setMusicDuration(null);
                      }}
                    />{" "}
                    Своя песня
                  </label>
                </div>
                {ownMusic ? (
                  <>
                    <label className="block text-sm">
                      Аудиофайл MP3, M4A или WAV до 20 МБ
                      <input
                        required
                        type="file"
                        accept=".mp3,.m4a,.wav"
                        className={field}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (
                            file &&
                            (!/\.(mp3|m4a|wav)$/i.test(file.name) ||
                              !file.size ||
                              file.size > 20 * 1024 * 1024)
                          ) {
                            setError("Выберите файл MP3, M4A или WAV до 20 МБ.");
                            e.target.value = "";
                            setSong(null);
                          } else {
                            setSong(file || null);
                            setError("");
                          }
                          setMusicStart(0);
                          setMusicDuration(null);
                          setMusicConsent(false);
                        }}
                      />
                    </label>
                    {song && <ObjectAudio file={song} onDuration={setMusicDuration} />}
                    <label className="flex items-start gap-2 text-sm">
                      <input
                        required
                        type="checkbox"
                        checked={musicConsent}
                        onChange={(e) => setMusicConsent(e.target.checked)}
                      />
                      У меня есть право использовать эту запись в фильме.
                    </label>
                  </>
                ) : (
                  <>
                    <label className="block text-sm">
                      Композиция
                      <select
                        value={trackId}
                        required
                        className={field}
                        onChange={(e) => {
                          setTrackId(e.target.value);
                          setMusicStart(0);
                          setMusicDuration(null);
                        }}
                      >
                        {settings.tracks.map((item) => (
                          <option value={item.id} key={item.id}>
                            {item.title}
                          </option>
                        ))}
                      </select>
                    </label>
                    {track?.previewUrl && (
                      <audio
                        controls
                        preload="metadata"
                        src={track.previewUrl}
                        onLoadedMetadata={(e) => setMusicDuration(e.currentTarget.duration)}
                        className="w-full max-w-md"
                      />
                    )}
                  </>
                )}
                <label className="block max-w-xs text-sm">
                  Начать песню с секунды
                  <input
                    type="number"
                    min={0}
                    max={
                      musicDuration && Number.isFinite(musicDuration)
                        ? Math.min(1799, Math.ceil(musicDuration) - 1)
                        : 1799
                    }
                    step={1}
                    value={musicStart}
                    className={field}
                    onChange={(e) => setMusicStart(Number(e.target.value))}
                  />
                </label>
              </section>
              <section className={card}>
                <h2 className="font-display text-xl font-bold">Оформление фильма</h2>
                <label className="block text-sm">
                  Название на заставке <span className="text-[var(--color-muted)]">(по желанию)</span>
                  <input
                    className={field}
                    maxLength={80}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </label>
                <label className="block text-sm">
                  Посвящение в финале <span className="text-[var(--color-muted)]">(по желанию)</span>
                  <input
                    className={field}
                    maxLength={160}
                    value={dedication}
                    onChange={(e) => setDedication(e.target.value)}
                  />
                </label>
                <label className="block max-w-sm text-sm">
                  Формат фильма
                  <select
                    value={aspect}
                    className={field}
                    onChange={(e) => setAspect(e.target.value as "16:9" | "9:16")}
                  >
                    <option value="16:9">Горизонтальный · для телевизора</option>
                    <option value="9:16">Вертикальный · для телефона</option>
                  </select>
                </label>
              </section>
              <label className="flex items-start gap-2 px-1 text-sm">
                <input
                  required
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                />
                <span>
                  У меня есть согласие на обработку и анимацию этих снимков.{" "}
                  <Link className="underline" href={l("/konfidentsiynist")} target="_blank" rel="noopener">
                    Условия конфиденциальности
                  </Link>
                </span>
              </label>
            </fieldset>
          </form>
          {!verifiedEmail && (
            <PhotoAlbumEmail
              onVerified={(address) => {
                setCheckingDraft(true);
                setVerifiedEmail(address);
              }}
            />
          )}
          <section className="space-y-3 rounded-2xl bg-[var(--color-sage-bg)] p-5">
            <p className="font-display text-xl font-bold">
              Фильм из {pricedCount} фото · {price} грн
            </p>
            {frames.length > 0 && frames.length < settings.minPhotos && (
              <p className="text-sm">
                Добавьте ещё {settings.minPhotos - frames.length} фото, чтобы собрать альбом.
              </p>
            )}
            <p className="text-sm">
              Превью первого снимка бесплатно. Сумму за весь фильм вы подтвердите после просмотра.
            </p>
            {error && (
              <p role="alert" className="text-sm font-semibold">
                {error}
              </p>
            )}
            {progress && (
              <p role="status" className="text-sm">
                {progress}
              </p>
            )}
            <button
              type="submit"
              form="photo-album-form"
              disabled={busy || checkingDraft || !verifiedEmail || frames.length < settings.minPhotos}
              className="btn-primary px-6 py-3 disabled:opacity-55"
            >
              Посмотреть первое фото в движении
            </button>
          </section>
        </>
      )}
    </div>
  );
}

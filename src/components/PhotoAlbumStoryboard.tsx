"use client";

import { albumCopy } from "@/lib/photo-album/copy";
import { useLanguage } from "./LanguageContext";
import { useEffect, useRef, useState } from "react";

export interface AlbumStoryboard {
  scenes: { imageUrl: string; caption: string }[];
  title?: string;
  dedication?: string;
  durationSeconds?: number;
  style?: "classic" | "paper" | "retro" | "cinema";
  aspect?: "16:9" | "9:16";
  musicUrl?: string;
  musicStart?: number;
}

export function PhotoAlbumStoryboard({
  album,
  previewUrl,
}: {
  album: AlbumStoryboard;
  previewUrl?: string;
}) {
  const t = albumCopy(useLanguage().lang);
  const audio = useRef<HTMLAudioElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const cursor = useRef(0);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [mediaError, setMediaError] = useState("");
  const step = Math.max(1, album.durationSeconds || 4);
  const duration = album.scenes.length * step;
  const index = Math.min(Math.floor(elapsed / step), album.scenes.length - 1);
  const scene = album.scenes[index];
  const localTime = elapsed - index * step;
  const opacity = playing
    ? Math.max(0, Math.min(1, localTime / 0.17, (step - localTime) / 0.17))
    : 1;

  function syncMusic() {
    const sound = audio.current;
    if (!sound || !Number.isFinite(sound.duration) || sound.duration <= 0)
      return;
    sound.currentTime =
      ((album.musicStart || 0) + cursor.current) % sound.duration;
  }

  function updateMedia(play: boolean) {
    const clip = video.current;
    if (clip && cursor.current < step) {
      if (clip.readyState >= 1) clip.currentTime = cursor.current;
      if (play)
        void clip
          .play()
          .catch(() =>
            setMediaError(
              t("Не удалось воспроизвести видеопревью. Попробуйте снова."),
            ),
          );
      else clip.pause();
    } else clip?.pause();
    const sound = audio.current;
    if (sound) {
      syncMusic();
      if (play)
        void sound
          .play()
          .catch(() =>
            setMediaError(
              t(
                "Не удалось воспроизвести музыку. Проверьте звук и попробуйте снова.",
              ),
            ),
          );
      else sound.pause();
    }
  }

  function seek(time: number) {
    cursor.current = time;
    setElapsed(time);
    updateMedia(playing);
  }

  function toggle() {
    setMediaError("");
    if (!playing && cursor.current >= duration) {
      cursor.current = 0;
      setElapsed(0);
    }
    updateMedia(!playing);
    setPlaying(!playing);
  }

  useEffect(() => {
    if (!playing) return;
    let previous = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      cursor.current = Math.min(
        duration,
        cursor.current + (now - previous) / 1000,
      );
      previous = now;
      setElapsed(cursor.current);
      if (cursor.current >= step) video.current?.pause();
      if (cursor.current >= duration) {
        audio.current?.pause();
        setPlaying(false);
      }
    }, 100);
    return () => clearInterval(timer);
  }, [duration, playing, step]);

  if (!scene) return null;
  return (
    <section className="space-y-3" aria-label={t("Раскадровка фотоальбома")}>
      <p className="text-sm text-[var(--color-ink-2)]">
        {previewUrl
          ? t(
              "В пробной версии оживает первый снимок. Остальные оживут после подтверждения резерва на карте.",
            )
          : t(
              "Проверьте порядок, музыку и подписи. Сейчас все фотографии неподвижны.",
            )}
      </p>
      <div
        data-film={album.style}
        className={`relative mx-auto overflow-hidden rounded-2xl bg-[var(--color-ink)] text-white ${album.aspect === "9:16" ? "aspect-[9/16] w-full max-w-[min(100%,34vh)]" : "aspect-video w-full"}`}
      >
        <div
          className="absolute inset-0 transition-opacity duration-100"
          style={{ opacity }}
        >
          {previewUrl && (
            <video
              ref={video}
              src={previewUrl}
              muted
              playsInline
              preload="metadata"
              poster={album.scenes[0]?.imageUrl}
              className={`h-full w-full object-contain ${index === 0 ? "" : "hidden"}`}
              aria-label={t("Первый оживлённый кадр")}
            />
          )}
          {(!previewUrl || index !== 0) && (
            <img
              alt={t("Фото {0}", index + 1)}
              src={scene.imageUrl}
              className="h-full w-full object-contain"
            />
          )}
          {index === 0 && album.title && (
            <p className="absolute inset-x-2 top-[8%] text-center">
              <span className="rounded bg-black/65 px-2 py-1 font-semibold [overflow-wrap:anywhere]">
                {album.title}
              </span>
            </p>
          )}
          {scene.caption && (
            <p className="absolute inset-x-3 bottom-[12%] text-center">
              <span className="rounded bg-black/65 px-2 py-1 text-sm [overflow-wrap:anywhere]">
                {scene.caption}
              </span>
            </p>
          )}
          {index === album.scenes.length - 1 && album.dedication && (
            <p className="absolute inset-x-2 top-[8%] text-center">
              <span className="rounded bg-black/65 px-2 py-1 font-semibold [overflow-wrap:anywhere]">
                {album.dedication}
              </span>
            </p>
          )}
        </div>
      </div>
      {album.musicUrl && (
        <audio
          ref={audio}
          src={album.musicUrl}
          preload="metadata"
          loop
          onLoadedMetadata={syncMusic}
        />
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="btn-secondary px-4 py-2"
          onClick={toggle}
        >
          {playing ? t("Пауза") : t("Смотреть с музыкой")}
        </button>
        <input
          aria-label={t("Позиция просмотра")}
          type="range"
          min={0}
          max={duration}
          step={0.1}
          value={elapsed}
          onChange={(e) => seek(Number(e.target.value))}
          className="min-w-24 flex-1"
        />
        <span className="text-sm tabular-nums">
          {Math.floor(elapsed)} / {Math.ceil(duration)} с
        </span>
      </div>
      {mediaError && (
        <p role="alert" className="text-sm">
          {mediaError}
        </p>
      )}
      <ol
        className="flex gap-2 overflow-x-auto pb-2"
        aria-label={t("Порядок снимков")}
      >
        {album.scenes.map((item, i) => (
          <li key={item.imageUrl} className="shrink-0">
            <button
              type="button"
              onClick={() => seek(i * step)}
              aria-label={t("Перейти к кадру {0}", i + 1)}
              aria-pressed={index === i}
              className={`overflow-hidden rounded-lg border-2 ${index === i ? "border-[var(--color-sage-ink)]" : "border-transparent"}`}
            >
              <img
                alt=""
                src={item.imageUrl}
                className="h-12 w-16 object-cover"
              />
              <span className="block text-xs">{i + 1}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

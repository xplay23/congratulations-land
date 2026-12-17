"use client";
import { albumCopy } from "@/lib/photo-album/copy";
import { useLanguage } from "./LanguageContext";
import Link from "next/link";
import { useRef, useState } from "react";
import {
  ArrowRight,
  Play,
  Pause,
  Images,
  Music2,
  Sparkles,
} from "lucide-react";
import { IconPriceTag } from "./TactileIcons";
import { AlbumMusic, type AlbumSettings } from "./AlbumMusic";
import { DemoVideo } from "./DemoVideo";
import { AlbumTiming } from "@/components/AlbumTiming";
import { quotePhotoAlbum } from "@/lib/photo-album/pricing";

export function LivingPhoto({ cover }: { cover: string }) {
  const t = albumCopy(useLanguage().lang);
  const [live, setLive] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  return (
    <div className="album-stack">
      <Sparkles
        aria-hidden
        className="absolute -right-3 -top-1 z-10 size-10 -rotate-12 fill-[#ffdf8e] text-[#996324] sm:size-14"
        strokeWidth={1.4}
      />
      <img
        className="stack-back"
        src={cover || "/samples/photo-animation/6712046.webp"}
        alt=""
      />
      <button
        type="button"
        aria-pressed={live}
        className="album-print"
        onClick={() => {
          const a = video.current;
          if (!a) return;
          if (live) {
            a.pause();
            a.currentTime = 0;
            setLive(false);
          } else {
            void a
              .play()
              .then(() => setLive(true))
              .catch(() => setLive(false));
          }
        }}
      >
        <span className="relative block aspect-[3/2] overflow-hidden">
          <video
            ref={video}
            src="/samples/photo-animation/5961557.mp4"
            loop
            muted
            playsInline
            preload="none"
            className="absolute inset-0 size-full object-cover"
          />
          {!live && (
            <img
              className="absolute inset-0 size-full object-cover"
              alt={t("Семья на осенней прогулке")}
              src="/samples/photo-animation/5961557.webp"
            />
          )}
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-full bg-black/65 px-4 py-2 text-sm font-semibold text-white">
            {live ? (
              <Pause size={16} />
            ) : (
              <Play size={16} fill="currentColor" />
            )}
            {live ? t("Исходное фото") : t("Оживить снимок")}
          </span>
        </span>
        <span className="block pt-3 font-serif italic text-lg sm:text-2xl">
          {t("Осень за городом")}
        </span>
      </button>
    </div>
  );
}

type Demo = {
  id: number | string;
  title: string;
  videoUrl: string;
  posterUrl?: string | null;
};
export function AlbumGallery({ demos }: { demos: Demo[] }) {
  const t = albumCopy(useLanguage().lang);
  const [index, setIndex] = useState(0);
  const selected = demos[index] || demos[0];
  const info = (d: Demo) =>
    (
      ({
        "mom.mp4": t("Альбом · 16:9"),
        "archive.mp4": t("Классика · 16:9"),
      }) as Record<string, string>
    )[d.videoUrl.split("/").pop()!];
  return (
    <div className="grid gap-5 md:grid-cols-[1.8fr_1fr] items-center">
      <div
        className="overflow-hidden rounded-2xl bg-[#241c18] aspect-video"
      >
        <DemoVideo
          key={selected.id}
          controls
          playsInline
          src={selected.videoUrl}
          poster={selected.posterUrl || undefined}
          className="size-full object-contain"
          onPlay={(e) => pauseOthers(e.currentTarget)}
        />
      </div>
      <div className="grid gap-1 grid-cols-2 md:grid-cols-1 max-md:order-first">
        {demos.map((d, i) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setIndex(i)}
            aria-pressed={index === i}
            className="flex items-center text-left p-2 gap-3 rounded-xl aria-pressed:bg-[#f4e6d4] hover:bg-[#f9efe3]"
          >
            {d.posterUrl && (
              <img
                alt=""
                src={d.posterUrl}
                className="hidden md:block w-20 aspect-[4/3] rounded-lg object-cover"
              />
            )}
            <span>
              <strong className="block text-sm sm:text-base">{d.title}</strong>
              <small>{info(d)}</small>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
function pauseOthers(active: HTMLMediaElement) {
  document
    .querySelectorAll<HTMLMediaElement>(".album-page audio,.album-page video")
    .forEach((media) => {
      if (media !== active && !media.muted) media.pause();
    });
}

export function AlbumChoices({
  settings,
  url,
  seconds,
}: {
  settings: AlbumSettings;
  url: string;
  seconds: number;
}) {
  const { lang } = useLanguage();
  const t = albumCopy(lang);
  const [count, setCount] = useState<number>(settings.minPhotos);
  const picks = settings.tracks
    .filter((t, i, all) => all.findIndex((x) => x.mood === t.mood) === i)
    .slice(0, 4);
  const [track, setTrack] = useState(picks[0]);
  return (
    <section
      className="album-choices"
      onPlayCapture={(e) => pauseOthers(e.target as HTMLMediaElement)}
    >
      {track && (
        <div className="space-y-5 min-w-0">
          <h2 className="album-heading">
            <Music2 aria-hidden className="text-[var(--color-accent)]" />
            {t("Под какую музыку?")}
          </h2>
          <p>
            {t(
              "Послушайте несколько мелодий. Перенесём ваш выбор в конструктор, где можно найти другую запись или загрузить свою.",
            )}
          </p>
          <AlbumMusic
            tracks={picks}
            current={track}
            select={setTrack}
            start={track.start}
          />
        </div>
      )}
      <div className="album-quote space-y-5">
        <h2 className="album-heading">
          <IconPriceTag />
          {t("Стоимость фильма")}
        </h2>
        <label className="block font-bold text-lg">
          {t("{0} фото · около {1} сек.", count, count * seconds)}
          <input
            className="w-full block mt-4"
            type="range"
            min={settings.minPhotos}
            max={settings.maxPhotos}
            value={count}
            onChange={(e) => setCount(+e.target.value)}
          />
        </label>
        <div className="flex justify-between text-sm">
          <span>
            {settings.minPhotos} {t("фото")}
          </span>
          <span>
            {settings.maxPhotos} {t("фото")}
          </span>
        </div>
        <p>
          {settings.perPhotoPriceUah} {t("₴ за снимок и")}{" "}
          {settings.assemblyPriceUah} {t("₴ за монтаж")}
        </p>
        <strong className="block font-display text-5xl" aria-live="polite">
          {quotePhotoAlbum(count, settings)} ₴
        </strong>
        <AlbumTiming lang={lang} count={count} />
        {settings.enabled && (
          <Link
            className="btn-primary px-6 py-3"
            href={url + (track ? "?track=" + encodeURIComponent(track.id) : "")}
          >
            <Images size={18} />
            {t("Создать фильм")}
            <ArrowRight size={16} />
          </Link>
        )}
        <p className="text-sm">
          {t(
            "Итог зависит от количества загруженных снимков. Первый кадр можно увидеть в движении до оплаты.",
          )}
        </p>
      </div>
    </section>
  );
}

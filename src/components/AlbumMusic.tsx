"use client";
import { albumCopy } from "@/lib/photo-album/copy";
import { useLanguage } from "./LanguageContext";
import { useRef, useState } from "react";
import { Play, Pause, Check, Music2 } from "lucide-react";
import waveforms from "@/lib/photo-album/waveforms.json";
import type { getPhotoAlbumSettings } from "@/lib/photo-album/settings";
export type AlbumSettings = Awaited<ReturnType<typeof getPhotoAlbumSettings>>;
type Track = AlbumSettings["tracks"][number];

export function timeLabel(n: number) {
  return Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
}

export function AlbumMusic({
  tracks,
  current,
  select,
  start,
  onStart,
  seconds,
  validateUpload,
}: {
  tracks: Track[];
  current: Track;
  select: (track: Track) => void;
  start: number;
  onStart?: (value: number) => void;
  seconds?: number;
  validateUpload?: (valid: boolean) => void;
}) {
  const tr = albumCopy(useLanguage().lang);
  const ref = useRef<HTMLAudioElement>(null);
  // Later switches set src in the click handler to preserve mobile playback permission.
  const initialUrl = useRef(current.previewUrl);
  const [playing, setPlaying] = useState(false);
  const [mood, setMood] = useState("");
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState("");
  const [position, setPosition] = useState(start);
  const bars = (waveforms as Record<string, number[]>)[current.id];
  function choose(t: Track, play: boolean) {
    const a = ref.current;
    if (!a) return;
    setError("");
    if (current.id !== t.id) {
      a.pause();
      a.src = t.previewUrl;
      setDuration(0);
      setPosition(t.start);
      a.currentTime = t.start;
      select(t);
    } else if (play && !a.paused) {
      a.pause();
      return;
    }
    if (play)
      void a.play().catch((e) => {
        if (e.name !== "AbortError")
          setError(
            tr("Не удалось воспроизвести запись. Выберите другую композицию."),
          );
      });
  }
  const seek = (n: number) => {
    if (ref.current) ref.current.currentTime = n;
    setPosition(n);
    onStart?.(n);
  };
  return (
    <div className="space-y-4 min-w-0">
      <audio
        ref={ref}
        preload="metadata"
        src={initialUrl.current}
        onLoadedMetadata={(e) => {
          const a = e.currentTarget;
          const valid = Number.isFinite(a.duration) && a.duration > 0;
          validateUpload?.(valid && a.duration <= 1800);
          if (validateUpload && (!valid || a.duration > 1800)) {
            setError(tr("Выберите запись длительностью до 30 минут."));
            return;
          }
          if (valid) {
            setDuration(a.duration);
            a.currentTime = start;
          }
        }}
        onError={() => {
          validateUpload?.(false);
          setError(tr("Запись недоступна. Выберите другую композицию."));
        }}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setPosition(e.currentTarget.currentTime)}
      />
      {onStart && tracks.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {["", ...new Set(tracks.map((t) => t.mood))].map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mood === m}
              onClick={() => setMood(m)}
              className="rounded-full border border-[var(--color-rule)] px-3 py-2 text-sm aria-pressed:bg-[var(--color-ink)] aria-pressed:text-white"
            >
              {m || tr("Все")}
            </button>
          ))}
        </div>
      )}
      <div className="divide-y divide-[var(--color-rule)] max-h-80 overflow-auto">
        {tracks
          .filter((t) => !mood || mood === t.mood)
          .map((t) => {
            const active = t.id === current.id;
            const Icon = active && playing ? Pause : Play;
            return (
              <div
                key={t.id}
                className={
                  "flex items-center gap-3 p-2 rounded-xl " +
                  (active ? "bg-[var(--color-sage-bg)]" : "")
                }
              >
                <button
                  type="button"
                  aria-label={
                    (active && playing ? tr("Пауза ") : tr("Слушать ")) +
                    t.title
                  }
                  onClick={() => choose(t, true)}
                  className="grid size-11 shrink-0 place-items-center rounded-full bg-[var(--color-ink)] text-white"
                >
                  <Icon size={16} fill="currentColor" />
                </button>
                <button
                  type="button"
                  onClick={() => choose(t, false)}
                  aria-pressed={active}
                  className="min-w-0 flex-1 text-left [overflow-wrap:anywhere]"
                >
                  <strong>{t.title}</strong>
                  <span className="block text-xs mt-0.5">
                    {[t.mood, t.instruments, t.artist]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </button>
                <span className="text-sm tabular-nums">
                  {t.duration ? timeLabel(t.duration) : ""}
                </span>
                {active && <Check size={18} />}
              </div>
            );
          })}
      </div>
      {onStart && (
        <div className="rounded-2xl bg-[var(--color-paper)] p-4 space-y-2">
          <button
            className="flex gap-2 items-center font-semibold text-left [overflow-wrap:anywhere]"
            type="button"
            onClick={() => choose(current, true)}
          >
            {playing ? <Pause size={17} /> : <Music2 size={17} />}{" "}
            {current.title} · {timeLabel(position)}
          </button>
          <label className="block text-sm">
            {tr("Начать с")} {timeLabel(start)}{" "}
            {duration > 0 && tr(" из ") + timeLabel(duration)}
            {bars && duration > 0 && (
              <span
                aria-hidden
                className="mt-3 flex h-12 items-center gap-px"
                dir="ltr"
              >
                {bars.map((value, i) => {
                  const at = (i / bars.length) * duration;
                  return (
                    <span
                      key={i}
                      className="flex-1 rounded-sm"
                      style={{
                        height: Math.max(4, value) + "%",
                        background:
                          at >= start && at < start + (seconds || 0)
                            ? "var(--color-accent)"
                            : "#c7b8a8",
                      }}
                    />
                  );
                })}
              </span>
            )}
            <input
              type="range"
              className="block w-full my-2"
              disabled={!duration}
              min={0}
              max={Math.max(0, Math.min(1800, Math.floor(duration - 0.1)))}
              value={start}
              onChange={(e) => seek(+e.target.value)}
            />
          </label>
          <button
            type="button"
            className="text-sm underline"
            onClick={() => {
              seek(start);
              if (ref.current?.paused) choose(current, true);
            }}
          >
            {tr("Слушать с выбранного места")}
          </button>
          {duration > 0 && seconds && duration - start < seconds ? (
            <p className="text-sm">
              {tr(
                "Фрагмент короче фильма. Когда он закончится, запись начнётся заново.",
              )}
            </p>
          ) : null}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

"use client";
import { albumCopy } from "@/lib/photo-album/copy";
import { useLanguage } from "./LanguageContext";
import { useState, useRef } from "react";
import { ArrowLeft, ArrowRight, Images, Trash2, X, Pencil } from "lucide-react";

export type Frame = {
  id: string;
  file: File;
  url: string;
  prompt: string;
  caption: string;
};
export function AlbumFrames({
  frames,
  add,
  remove,
  move,
  edit,
  min,
  max,
}: {
  frames: Frame[];
  add: (files: FileList | null, replace?: Frame) => void;
  remove: (frame: Frame) => void;
  move: (index: number, delta: number) => void;
  edit: (
    id: string,
    change: Partial<Pick<Frame, "caption" | "prompt">>,
  ) => void;
  min: number;
  max: number;
}) {
  const t = albumCopy(useLanguage().lang);
  const [id, setId] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = frames.find((f) => f.id === id);
  const [over, setOver] = useState(false);
  return (
    <>
      <p>
        {t("Добавьте от")} {min} {t("до")} {max}{" "}
        {t("фото. Первым поставьте снимок, который хотите оживить бесплатно.")}
      </p>
      {frames.length < max && (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            add(e.dataTransfer.files);
          }}
          className={
            "grid place-items-center gap-3 border-2 border-dashed rounded-2xl cursor-pointer p-5 text-center focus-within:outline " +
            (over
              ? "bg-[var(--color-sage-bg)] border-current"
              : "border-[#dcbda4] bg-[#fff8ee]")
          }
        >
          <input
            type="file"
            className="sr-only"
            aria-label={t("Выбрать фотографии")}
            multiple
            accept="image/jpeg,image/webp,image/png"
            onChange={(e) => {
              add(e.target.files);
              e.target.value = "";
            }}
          />
          {!frames.length && (
            <div className="flex justify-center py-4" aria-hidden>
              {[34193850, 5961557, 8317785].map((n, i) => (
                <img
                  key={n}
                  className="w-[28%] max-w-32 aspect-[5/4] object-cover border-4 border-white shadow-md -mx-1"
                  style={{
                    transform:
                      "rotate(" +
                      (i - 1) * 10 +
                      "deg) translateY(" +
                      (i === 1 ? -9 : 0) +
                      "px)",
                    zIndex: i === 1 ? 1 : 0,
                  }}
                  alt=""
                  src={"/samples/photo-animation/" + n + ".webp"}
                />
              ))}
            </div>
          )}
          <span className="btn-primary px-5 py-3">
            <Images size={19} />
            {t("Добавить фото")}
          </span>
          <span className="text-sm">
            <span className="hidden sm:inline">
              {t("Можно перетащить сюда файлы.")}{" "}
            </span>
            {t("JPEG, PNG или WebP до 10 МБ")}
          </span>
        </label>
      )}
      {frames.length > 0 && (
        <>
          <p className="text-sm">
            {t(
              "Нажмите на снимок, чтобы добавить подпись и движение. Меняйте порядок стрелками или перетаскиванием.",
            )}
          </p>
          <ol className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {frames.map((f, i) => (
              <li
                key={f.id}
                draggable
                onDragStart={(e) =>
                  e.dataTransfer.setData("application/x-album", f.id)
                }
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const from = frames.findIndex(
                    (x) =>
                      x.id === e.dataTransfer.getData("application/x-album"),
                  );
                  if (from >= 0) move(from, i - from);
                }}
                className="min-w-0 rounded-xl p-1.5 shadow-sm border border-[var(--color-rule)] bg-white"
              >
                <button
                  type="button"
                  className="relative block w-full text-left"
                  onClick={() => {
                    setId(f.id);
                    dialog.current?.showModal();
                  }}
                  aria-label={t("Изменить фото ") + (i + 1)}
                >
                  <img
                    draggable={false}
                    src={f.url}
                    className="aspect-square object-cover rounded-lg w-full"
                    alt=""
                  />
                  <span className="absolute left-1 top-1 rounded-md bg-black/70 px-2 py-1 text-white text-xs">
                    {i === 0 ? t("1 · Бесплатно") : i + 1}
                  </span>
                  <span className="flex items-center gap-1 p-1.5 text-sm">
                    <Pencil size={13} className="shrink-0" />
                    <span className="truncate">
                      {f.caption || f.prompt || t("Изменить")}
                    </span>
                  </span>
                </button>
                <div className="flex justify-between">
                  <button
                    type="button"
                    aria-label={t("Переместить фото ") + (i + 1) + t(" назад")}
                    className="p-2 disabled:opacity-20"
                    disabled={!i}
                    onClick={() => move(i, -1)}
                  >
                    <ArrowLeft size={17} />
                  </button>
                  <button
                    type="button"
                    aria-label={t("Переместить фото ") + (i + 1) + t(" вперёд")}
                    className="p-2 disabled:opacity-20"
                    disabled={i === frames.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    <ArrowRight size={17} />
                  </button>
                  <button
                    type="button"
                    aria-label={t("Удалить фото ") + (i + 1)}
                    className="p-2"
                    onClick={() => remove(f)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ol>
        </>
      )}
      <dialog
        ref={dialog}
        className="m-auto rounded-3xl w-[min(94vw,32rem)] max-h-[90dvh] overflow-auto p-5 backdrop:bg-black/60"
        aria-label={t("Оформление снимка")}
      >
        {frame && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="underline cursor-pointer focus-within:outline">
                {t("Заменить фото")}
                <input
                  type="file"
                  accept="image/jpeg,image/webp,image/png"
                  className="sr-only"
                  onChange={(e) => {
                    add(e.target.files, frame);
                    e.target.value = "";
                    dialog.current?.close();
                  }}
                />
              </label>
              <button
                type="button"
                aria-label={t("Закрыть")}
                onClick={() => dialog.current?.close()}
              >
                <X />
              </button>
            </div>
            <img
              className="w-full h-[26dvh] object-contain"
              src={frame.url}
              alt={t("Выбранное фото")}
            />
            <label className="block">
              {t("Подпись в фильме")}
              <input
                className="album-field"
                placeholder={t("Лето 1985 года")}
                maxLength={80}
                value={frame.caption}
                onChange={(e) => edit(id, { caption: e.target.value })}
              />
            </label>
            <div className="flex flex-wrap gap-1">
              {[
                "",
                t("Лёгкая улыбка"),
                t("Помахать рукой"),
                t("Нежный взгляд"),
                t("Объятие"),
              ].map((p) => (
                <button
                  type="button"
                  key={p}
                  onClick={() => edit(id, { prompt: p })}
                  aria-pressed={p === frame.prompt}
                  className="rounded-full border px-3 py-2 text-sm aria-pressed:bg-[var(--color-sage-bg)]"
                >
                  {p || t("На усмотрение ИИ")}
                </button>
              ))}
            </div>
            <label className="block">
              {t("Пожелание к движению")}
              <textarea
                className="album-field"
                placeholder={t("Опишите движение своими словами")}
                maxLength={400}
                value={frame.prompt}
                onChange={(e) => edit(id, { prompt: e.target.value })}
              />
            </label>
            <p className="text-sm">
              {t(
                "Выберите движение, которое подходит к снимку. Результат может отличаться от пожелания.",
              )}
            </p>
            <button
              type="button"
              className="btn-primary w-full py-3"
              onClick={() => dialog.current?.close()}
            >
              {t("Готово")}
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}

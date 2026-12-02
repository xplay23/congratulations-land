"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, Home } from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import {
  HandUnderline,
  IconLivingPhoto,
  IconStorybook,
  IconVideoGift,
} from "@/components/TactileIcons";

export default function SiteNotFound() {
  const { lang, l } = useLanguage();
  const isUk = lang === "uk";

  return (
    <section className="mx-auto max-w-[760px] px-4 py-14 sm:px-6 sm:py-20">
      <div className="flex flex-col items-center text-center">
        {/* Handcrafted warm 404 storybook compass medallion */}
        <svg
          viewBox="0 0 120 120"
          fill="none"
          className="h-28 w-28 drop-shadow-[0_10px_24px_rgba(158,90,20,0.12)] sm:h-32 sm:w-32"
          aria-hidden="true"
        >
          <rect
            x="8"
            y="8"
            width="104"
            height="104"
            rx="32"
            fill="#FBF1D8"
            stroke="#EEDCA9"
            strokeWidth="2"
          />
          {/* Open storybook */}
          <path
            d="M25 46C25 42 28.2 39 32.2 39H54C57.3 39 60 41.7 60 45V84C60 81.2 57.3 79 54 79H32.2C28.2 79 25 76 25 72V46Z"
            fill="#FFFDF9"
            stroke="#9E5A14"
            strokeWidth="2.4"
          />
          <path
            d="M95 46C95 42 91.8 39 87.8 39H66C62.7 39 60 41.7 60 45V84C60 81.2 62.7 79 66 79H87.8C91.8 79 95 76 95 72V46Z"
            fill="#FAF5EB"
            stroke="#9E5A14"
            strokeWidth="2.4"
          />
          <path
            d="M34 52H50M34 61H47M34 70H44"
            stroke="#D6C4A8"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Floating compass badge on right page */}
          <circle cx="77" cy="59" r="13.5" fill="#EAF3FA" stroke="#246794" strokeWidth="2.2" />
          <path d="M83 53L79.6 61.6L71 65L74.4 56.4L83 53Z" fill="#DC593D" />
          <path d="M71 65L74.4 56.4L79.6 61.6L71 65Z" fill="#246794" />
          <circle cx="77" cy="59" r="2.2" fill="#F2B94B" />
          {/* Sparkle stars */}
          <path
            d="M96 22L98 27L103 29L98 31L96 36L94 31L89 29L94 27L96 22Z"
            fill="#F2B94B"
          />
          <circle cx="24" cy="27" r="3.4" fill="#DC593D" fillOpacity="0.72" />
        </svg>

        <div className="mt-5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-butter-ink)]">
          404 · {isUk ? "Сторінку не знайдено" : "Страница не найдена"}
        </div>

        <h1 className="mt-2.5 font-display text-3xl font-extrabold tracking-tight text-[var(--color-ink)] sm:text-[40px] sm:leading-[1.12]">
          {isUk ? (
            <>
              Ця сторінка{" "}
              <span className="relative inline-block">
                <span>загубилася</span>
                <HandUnderline className="pointer-events-none absolute -bottom-1.5 left-0 h-2.5 w-full" />
              </span>{" "}
              у казці
            </>
          ) : (
            <>
              Эта страница{" "}
              <span className="relative inline-block">
                <span>затерялась</span>
                <HandUnderline className="pointer-events-none absolute -bottom-1.5 left-0 h-2.5 w-full" />
              </span>{" "}
              в сказке
            </>
          )}
        </h1>

        <p className="mt-3 max-w-md text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
          {isUk
            ? "Можливо, посилання застаріло або в адресі є одруківка. Поверніться на головну або оберіть один із наших персональних подарунків."
            : "Возможно, ссылка устарела или в адресе закралась опечатка. Вернитесь на главную или выберите один из наших персональных подарков."}
        </p>

        <div className="mt-6 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
          <Link href={l("/")} className="btn-primary h-[50px] px-6 text-sm">
            <Home className="h-4 w-4" />
            <span>{isUk ? "На головну" : "На главную"}</span>
          </Link>
          <Link href={l("/tsiny")} className="btn-secondary h-[50px] px-6 text-sm">
            <ArrowLeft className="h-4 w-4" />
            <span>{isUk ? "Усі подарунки та ціни" : "Все подарки и цены"}</span>
          </Link>
        </div>
      </div>

      {/* Quick shortcut cards to the 3 active gifts */}
      <div className="mt-10 grid gap-3 sm:grid-cols-3">
        <Link
          href={l("/svyatyj-mykolaj")}
          className="group flex items-center gap-3 rounded-[20px] border border-[var(--color-sky-border)] bg-[var(--color-sky-bg)]/65 p-4 transition duration-200 hover:-translate-y-0.5 hover:bg-[var(--color-sky-bg)]"
        >
          <IconVideoGift className="h-10 w-10 shrink-0" />
          <div className="min-w-0 flex-1 text-left">
            <div className="font-display text-sm font-extrabold text-[var(--color-ink)]">
              {isUk ? "Святий Миколай" : "Святой Николай"}
            </div>
            <div className="text-xs text-[var(--color-sky-ink)]">
              {isUk ? "Іменне відео" : "Именное видео"}
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[var(--color-sky-ink)] transition group-hover:translate-x-0.5" />
        </Link>

        <Link
          href={l("/kazka")}
          className="group flex items-center gap-3 rounded-[20px] border border-[var(--color-butter-border)] bg-[var(--color-butter-bg)]/70 p-4 transition duration-200 hover:-translate-y-0.5 hover:bg-[var(--color-butter-bg)]"
        >
          <IconStorybook className="h-10 w-10 shrink-0" />
          <div className="min-w-0 flex-1 text-left">
            <div className="font-display text-sm font-extrabold text-[var(--color-ink)]">
              {isUk ? "Іменна казка PDF" : "Именная сказка PDF"}
            </div>
            <div className="text-xs text-[var(--color-butter-ink)]">
              {isUk ? "Книга з дитиною" : "Книга с ребёнком"}
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[var(--color-butter-ink)] transition group-hover:translate-x-0.5" />
        </Link>

        <Link
          href={l("/ozhyvyty-foto")}
          className="group flex items-center gap-3 rounded-[20px] border border-[var(--color-sage-border)] bg-[var(--color-sage-bg)]/70 p-4 transition duration-200 hover:-translate-y-0.5 hover:bg-[var(--color-sage-bg)]"
        >
          <IconLivingPhoto className="h-10 w-10 shrink-0" />
          <div className="min-w-0 flex-1 text-left">
            <div className="font-display text-sm font-extrabold text-[var(--color-ink)]">
              {isUk ? "Оживлення фото" : "Оживление фото"}
            </div>
            <div className="text-xs text-[var(--color-sage-ink)]">
              {isUk ? "Живий відеоспогад" : "Живое видео из фото"}
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[var(--color-sage-ink)] transition group-hover:translate-x-0.5" />
        </Link>
      </div>
    </section>
  );
}

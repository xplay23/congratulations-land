"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Check, Pause, Play, X, ZoomIn } from "lucide-react";
import type { ArtStyle, Lang } from "@/lib/types";
import css from "./StoryPortraits.module.css";

const portraits = [
  { slug: "3d_pixar", ru: "3D-анимация", uk: "3D-анімація", tint: css.peach },
  { slug: "watercolor", ru: "Акварель", uk: "Акварель", tint: css.mint },
  { slug: "2d_animation", ru: "2D-мультфильм", uk: "2D-мультфільм", tint: css.sky },
  { slug: "claymation", ru: "Пластилин", uk: "Пластилін", tint: css.lilac },
  { slug: "folk_storybook", ru: "Книжная сказка", uk: "Книжкова казка", tint: css.honey },
  { slug: "pencil_gouache", ru: "Карандаш и пастель", uk: "Гуаш і олівець", tint: css.rose },
] satisfies { slug: ArtStyle; ru: string; uk: string; tint: string }[];

const createLabel = { ru: "Создать сказку в этом стиле", uk: "Створити казку" };

const image = (slug: string) => `/samples/portraits/${slug}.webp`;

export function StoryPortraits({ lang, href }: { lang: Lang; href: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const [entered, setEntered] = useState(false);
  const active = portraits[index];
  const running = playing && visible;
  const ru = lang === "ru";

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPlaying(!motion.matches);
    update();
    motion.addEventListener("change", update);
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting) setEntered(true);
    }, { threshold: 0.4 });
    observer.observe(stage.current!);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setIndex(i => (i + 1) % portraits.length), 4000);
    return () => window.clearInterval(timer);
  }, [running]);

  function select(i: number) {
    setPlaying(false);
    setIndex((i + portraits.length) % portraits.length);
  }

  return (
    <div className={css.gallery}>
      <div ref={stage} className={css.stage} data-entered={entered}
        onTouchStart={({ touches }) => {
          start.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
        }}
        onTouchEnd={({ changedTouches }) => {
          if (!start.current) return;
          const dx = changedTouches[0].clientX - start.current.x;
          const dy = changedTouches[0].clientY - start.current.y;
          start.current = null;
          if (Math.abs(dx) > Math.max(36, Math.abs(dy) * 1.5)) select(index + (dx < 0 ? 1 : -1));
        }}>
        <figure>
          <div className={css.photo}>
            <img src={image("original")} alt={ru ? "Девочка в зелёной кофте" : "Фото"} loading="lazy" />
          </div>
          <figcaption>{ru ? "Оригинал" : "Фото"}</figcaption>
        </figure>
        <svg className={css.arrow} viewBox="0 0 120 100" aria-hidden="true">
          <g fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
            <path pathLength="1" d="M7 66 Q24 32 49 44 C78 60 51 78 46 58 S72 18 110 41 M94 24 L111 41 90 49"/>
          </g>
          <path fill="var(--color-butter-ink)" d="M31 7Q32 20 43 21Q32 22 31 35Q29 22 19 21Q29 20 31 7M85 62Q86 72 95 73Q86 74 85 85Q83 74 75 73Q83 72 85 62"/>
        </svg>
        <figure className={active.tint}>
          <button type="button" className={css.result} aria-label={ru ? "Увеличить рисунок" : "Zoom"}
            onClick={() => { setPlaying(false); dialog.current?.showModal(); }}>
            {portraits.map(p => <img key={p.slug} src={image(p.slug)} loading="lazy" alt=""
              data-current={active === p} />)}
            {entered && <span key={active.slug} className={css.shine} aria-hidden="true">✦　✧　✦</span>}
            <ZoomIn className={css.zoom} aria-hidden="true" />
          </button>
          <figcaption>{active[lang]}</figcaption>
        </figure>
      </div>
      <div className={css.options}>
        {portraits.map((p, i) => (
          <button key={p.slug} type="button" aria-pressed={active === p} onClick={() => select(i)}>
            <span>
              <img src={image(p.slug)} loading="lazy" alt="" />
              {active === p && <Check aria-hidden="true" strokeWidth={3} />}
              {active === p && running && <i className={css.progress} />}
            </span>
            {p[lang]}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-center gap-2 sm:gap-4">
        <button className={css.toggle} type="button" onClick={() => setPlaying(!playing)}
          aria-label={playing ? "Пауза" : ru ? "Включить смену стилей" : "Play"}>
          {playing ? <Pause size={17} /> : <Play size={17} />}
        </button>
        <Link href={href + (href.includes("?") ? "&" : "?") + "style=" + active.slug}
          onMouseEnter={() => setPlaying(false)} onFocus={() => setPlaying(false)}
          className="btn-primary px-3 py-3 text-xs sm:px-6 sm:text-base">
          <BookOpen size={17} aria-hidden="true" />{createLabel[lang]}<ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
      <dialog ref={dialog} className={css.dialog} aria-label={active[lang]}
        onClick={() => dialog.current?.close()}>
        <img src={image(active.slug)} alt={active[lang]} loading="lazy" />
        <button type="button" aria-label={ru ? "Закрыть" : "Close"} className={css.toggle}><X /></button>
      </dialog>
    </div>
  );
}

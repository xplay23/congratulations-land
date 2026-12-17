"use client";

import { Play } from "lucide-react";
import { useLanguage } from "./LanguageContext";
import { useEffect, useRef, useState, type ComponentPropsWithoutRef } from "react";

type DemoVideoProps = Omit<ComponentPropsWithoutRef<"video">, "src" | "controlsList" | "preload"> & {
  src: string;
  deferUntilVisible?: boolean;
};

// Only bundled samples have a mobile sibling. CMS uploads keep their original URL.
const responsiveSample = /^\/samples\/(?:demo_(?:santa|video)_(?:ru|uk)|(?:santa|nicholas)_hero_bg|photo-album\/(?:uk\/)?(?:mom|archive))\.mp4$/;

export function DemoVideo(props: DemoVideoProps) {
  return <DemoPlayer key={props.src} {...props} />;
}

function DemoPlayer({ src, deferUntilVisible, poster, autoPlay, controls, ...props }: DemoVideoProps) {
  const { lang } = useLanguage();
  const isUk = lang === "uk";
  const [started, setStarted] = useState(false);
  const manual = controls && !autoPlay;
  const showCover = manual && !started;
  const ref = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(!deferUntilVisible);

  useEffect(() => {
    const video = ref.current;
    if (!video || ready) return;
    if (!("IntersectionObserver" in window)) {
      setReady(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setReady(true);
        observer.disconnect();
      }
    }, { rootMargin: "120px" });
    observer.observe(video);
    return () => observer.disconnect();
  }, [ready, src]);

  const mobile = src && responsiveSample.test(src) ? src.replace(/\.mp4$/, ".mobile.mp4") : null;
  const player = (
    <video
      {...props}
      ref={ref}
      controls={controls && !showCover}
      onPlay={(event) => {
        setStarted(true);
        props.onPlay?.(event);
      }}
      poster={poster}
      controlsList="nodownload"
      autoPlay={ready && autoPlay}
      preload={ready && (autoPlay || !poster) ? "metadata" : "none"}
      src={ready && !mobile ? src : undefined}
    >
      {ready && mobile && (
        <>
          <source media="(max-width: 767px), (pointer: coarse) and (max-height: 540px)" src={mobile} type="video/mp4" />
          <source src={src} type="video/mp4" />
        </>
      )}
    </video>
  );

  if (!manual) return player;

  return (
    <div className="relative h-full w-full">
      {player}
      {showCover && (
        <button
          type="button"
          aria-label={isUk ? "Дивитись приклад" : "Смотреть пример"}
          className="group absolute inset-0 grid cursor-pointer place-items-center rounded-[inherit] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
          onClick={() => {
            const video = ref.current;
            if (!video) return;
            // Start in the tap handler so mobile browsers allow playback with sound.
            void video.play().catch(() => setStarted(true));
          }}
        >
          <span className="grid h-14 w-14 place-items-center rounded-full border border-white/60 bg-black/50 text-white shadow-lg backdrop-blur-sm transition group-hover:scale-105 group-hover:bg-black/65 sm:h-16 sm:w-16">
            <Play className="ml-1 h-6 w-6 fill-current sm:h-7 sm:w-7" aria-hidden="true" />
          </span>
        </button>
      )}
    </div>
  );
}

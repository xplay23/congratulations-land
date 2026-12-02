import type { ReactNode } from "react";

type WaveVariant = "sky" | "sage";

/**
 * Hand-cut organic paper-edge wave path (inspired by Pok Pok paper cutouts):
 * gentle curve with subtle organic handmade irregularity along the top/bottom seam.
 */
const TOP_WAVE_PATH =
  "M0,26 C88,21 174,17 268,18 C366,19 452,13 554,12 C662,11 748,8 854,9 C960,10 1054,15 1152,18 C1248,21 1344,23 1440,20 L1440,36 L0,36 Z";

const BOTTOM_WAVE_PATH =
  "M0,12 C96,17 192,20 294,18 C392,16 488,23 590,25 C698,27 790,23 896,21 C1004,19 1096,26 1198,24 C1292,22 1368,17 1440,14 L1440,0 L0,0 Z";

export function WaveBand({
  id,
  variant,
  className = "",
  children,
}: {
  id?: string;
  variant: WaveVariant;
  className?: string;
  children: ReactNode;
}) {
  const fillColor = variant === "sky" ? "var(--color-sky-bg)" : "var(--color-sage-bg)";
  const bandClass = variant === "sky" ? "band-sky" : "band-sage";

  return (
    <section
      id={id}
      className={`full-bleed-band ${bandClass} scroll-mt-24 py-14 sm:py-20 ${className}`}
    >
      {/* Top organic paper-cutout wave spanning full viewport width */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-[28px] left-1/2 h-[30px] w-[100vw] -translate-x-1/2 overflow-hidden sm:-top-[34px] sm:h-[36px]"
      >
        <svg
          viewBox="0 0 1440 36"
          preserveAspectRatio="none"
          className="block h-full w-full"
        >
          <path d={TOP_WAVE_PATH} fill={fillColor} />
        </svg>
      </div>

      {children}

      {/* Bottom organic paper-cutout wave spanning full viewport width */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[28px] left-1/2 h-[30px] w-[100vw] -translate-x-1/2 overflow-hidden sm:-bottom-[34px] sm:h-[36px]"
      >
        <svg
          viewBox="0 0 1440 36"
          preserveAspectRatio="none"
          className="block h-full w-full"
        >
          <path d={BOTTOM_WAVE_PATH} fill={fillColor} />
        </svg>
      </div>
    </section>
  );
}

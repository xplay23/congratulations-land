import type { ReactNode } from "react";

type TicketVariant = "sky" | "butter" | "sage";

const VARIANT_STYLES: Record<
  TicketVariant,
  {
    surface: string;
    border: string;
    divider: string;
    priceColor: string;
    dotColor: string;
    cutoutBg: string;
  }
> = {
  sky: {
    surface: "bg-[var(--color-surface)]",
    border: "border-[var(--color-sky-border)]",
    divider: "border-[var(--color-sky-border)]",
    priceColor: "text-[var(--color-sky-ink)]",
    dotColor: "bg-[var(--color-sky-ink)]",
    cutoutBg: "bg-[var(--color-sky-bg)]",
  },
  butter: {
    surface: "bg-[var(--color-butter-bg)]",
    border: "border-[var(--color-butter-border)]",
    divider: "border-[var(--color-butter-border)]",
    priceColor: "text-[var(--color-butter-ink)]",
    dotColor: "bg-[var(--color-butter-ink)]",
    cutoutBg: "bg-[var(--color-paper)]",
  },
  sage: {
    surface: "bg-[var(--color-surface)]",
    border: "border-[var(--color-sage-border)]",
    divider: "border-[var(--color-sage-border)]",
    priceColor: "text-[var(--color-sage-ink)]",
    dotColor: "bg-[var(--color-sage-ink)]",
    cutoutBg: "bg-[var(--color-sage-bg)]",
  },
};

/**
 * Tactile die-cut paper price ticket with semi-circular side notches and
 * dashed perforation — unmistakably a gift price tag, never confused with a pill button.
 */
export function PriceTicket({
  variant,
  price,
  details,
  cutoutBgClass,
  surfaceClass,
  onMedia = false,
}: {
  variant: TicketVariant;
  price: string;
  details: ReactNode;
  cutoutBgClass?: string;
  surfaceClass?: string;
  onMedia?: boolean;
}) {
  const s = VARIANT_STYLES[variant];
  const notchBg = cutoutBgClass ?? s.cutoutBg;
  const resolvedSurface = onMedia
    ? "bg-[var(--color-surface)]/96 backdrop-blur-xs"
    : surfaceClass ?? s.surface;

  return (
    <div
      className={`relative inline-flex shrink-0 items-center gap-3.5 rounded-2xl border-2 px-5 py-3 shadow-[var(--shadow-card)] -rotate-[0.8deg] ${resolvedSurface} ${s.border}`}
    >
      {!onMedia && (
        <>
          {/* Left die-cut notch */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute -left-[9px] top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border-r-2 ${notchBg} ${s.border}`}
          />
          {/* Right die-cut notch */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute -right-[9px] top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border-l-2 ${notchBg} ${s.border}`}
          />
        </>
      )}

      {/* Tiny decorative tag eyelet */}
      <span
        aria-hidden="true"
        className={`h-2 w-2 shrink-0 rounded-full opacity-55 ${s.dotColor}`}
      />

      {/* Big high-contrast price */}
      <span className={`font-display whitespace-nowrap text-2xl font-extrabold leading-none sm:text-[1.75rem] ${s.priceColor}`}>
        {price}
      </span>

      {/* Dashed perforation divider + details */}
      <div className={`border-l-2 border-dashed pl-3.5 text-left text-xs leading-snug text-[var(--color-ink-2)] ${s.divider}`}>
        {details}
      </div>
    </div>
  );
}

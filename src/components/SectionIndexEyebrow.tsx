export function SectionIndexEyebrow({
  number,
  label,
  accentClass,
}: {
  number: string;
  label: string;
  accentClass: string;
}) {
  return (
    <div className="text-[12px] font-bold uppercase leading-relaxed tracking-[0.07em] sm:text-[13px]">
      <span className={`font-mono tabular-nums ${accentClass}`}>{number}</span>
      <span
        aria-hidden="true"
        className="mx-2 inline-block h-[1.5px] w-3.5 -translate-y-[1px] rounded-full bg-[var(--color-ink-2)]/40 align-middle"
      />
      <span className="text-[var(--color-ink-2)]">{label}</span>
    </div>
  );
}

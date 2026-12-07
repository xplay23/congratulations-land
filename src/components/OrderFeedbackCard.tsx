import { ArrowUpRight, Mail, Send } from "lucide-react";
import type { OrderFeedback } from "@/lib/order-feedback";

export function OrderFeedbackCard({ support, review }: OrderFeedback) {
  const showSupport = Boolean(support?.email || support?.telegramUrl);
  if (!showSupport && !review) return null;

  return (
    <div className={`grid gap-6 rounded-[26px] border border-[var(--color-rule)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6 ${showSupport && review ? "md:grid-cols-2" : ""}`}>
      {support && showSupport && (
        <section className="min-w-0 space-y-2">
          <h2 className="font-display text-lg font-extrabold text-[var(--color-ink)]">{support.heading}</h2>
          <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--color-ink-2)]">{support.description}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-sm font-semibold">
            {support.telegramUrl && (
              <a href={support.telegramUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[var(--color-sky-ink)] hover:underline">
                <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
                {support.telegramLabel}
              </a>
            )}
            {support.email && (
              <a href={`mailto:${support.email}`} className="inline-flex min-w-0 items-center gap-1.5 text-[var(--color-sky-ink)] hover:underline">
                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="break-all">{support.email}</span>
              </a>
            )}
          </div>
        </section>
      )}
      {review && (
        <section className={`min-w-0 space-y-2 ${showSupport ? "border-t border-[var(--color-rule)] pt-5 md:border-l md:border-t-0 md:pl-6 md:pt-0" : ""}`}>
          <h2 className="font-display text-lg font-extrabold text-[var(--color-ink)]">{review.heading}</h2>
          <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--color-ink-2)]">{review.description}</p>
          <a
            href={review.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex min-h-10 items-center gap-2 rounded-full border border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] px-4 py-2 text-sm font-semibold text-[var(--color-sage-ink)] transition hover:bg-[var(--color-sage-border)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-sage-ink)]"
          >
            {review.buttonLabel}
            <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
        </section>
      )}
    </div>
  );
}

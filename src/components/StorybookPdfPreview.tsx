import { FileText } from "lucide-react";
import type { DemoStorybookItem } from "@/lib/site-content";

export function StorybookPdfPreview({
  book,
  openLabel,
}: {
  book: DemoStorybookItem;
  openLabel: string;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--color-rule)] bg-[var(--color-surface)]">
      {/^\/(?!\/).*\.pdf(?:[?#]|$)/i.test(book.pdfUrl) && (
        <iframe
          key={book.pdfUrl}
          src={book.pdfUrl}
          title={book.title}
          loading="lazy"
          className="h-[65vh] min-h-[360px] w-full"
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <span className="font-semibold">{book.title}</span>
        <a
          href={book.pdfUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary px-4 py-2 text-sm"
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          {openLabel}
        </a>
      </div>
    </div>
  );
}

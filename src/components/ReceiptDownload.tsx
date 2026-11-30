"use client";

import { useState } from "react";
import { useLanguage } from "./LanguageContext";

export function ReceiptDownload({ href, className }: { href: string; className: string }) {
  const { lang } = useLanguage();
  const uk = lang === "uk";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<"missing" | "failed">();

  async function download() {
    setBusy(true);
    setError(undefined);
    try {
      const response = await fetch(href);
      if (response.status === 404) {
        setError("missing");
        return;
      }
      if (!response.ok) throw new Error("Payment document unavailable");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = /filename="([\w.-]+)"/.exec(response.headers.get("Content-Disposition") || "")?.[1] || "receipt.pdf";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError("failed");
    } finally {
      setBusy(false);
    }
  }

  return <div>
    <button type="button" className={className} disabled={busy} onClick={() => void download()}>
      {uk ? "Завантажити чек або квитанцію" : "Скачать чек или квитанцию"}
    </button>
    {error && <p role="status" className="mt-2 text-sm">{uk ? "Документ про оплату поки недоступний. Спробуйте пізніше." : error === "missing" ? "Документ об оплате недоступен. Для платежей с тестовым токеном mono не выдаёт банковские квитанции." : "Не удалось загрузить документ об оплате. Попробуйте позже."}</p>}
  </div>;
}

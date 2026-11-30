import { getMonoToken, MONO_API_BASE } from "./mono-credentials";

function decodePdf(value: unknown): Buffer | null {
  if (typeof value !== "string") return null;
  const pdf = Buffer.from(value, "base64");
  return pdf.subarray(0, 5).toString() === "%PDF-" ? pdf : null;
}

export async function fetchMonoReceipt(invoiceId: string) {
  const token = await getMonoToken();
  if (!token) throw new Error("Mono token is missing");
  const headers = { "X-Token": token };

  async function read(path: string) {
    const response = await fetch(`${MONO_API_BASE}/invoice/${path}?invoiceId=${encodeURIComponent(invoiceId)}`, {
      headers,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8_000),
    });
    if (response.status === 429 || response.status >= 500) throw new Error("Mono receipt service unavailable");
    return response.ok ? response.json() : null;
  }

  const fiscal = await read("fiscal-checks").catch(() => null) as { checks?: { type: string; status: string; file?: string }[] } | null;
  for (const check of Array.isArray(fiscal?.checks) ? fiscal.checks : []) {
    if (check.type !== "sale" || check.status !== "done") continue;
    const pdf = decodePdf(check.file);
    if (pdf) return { pdf, filename: "fiscal-receipt.pdf" };
  }

  const bank = await read("receipt") as { file?: string } | null;
  const pdf = decodePdf(bank?.file);
  return pdf ? { pdf, filename: "bank-payment-receipt.pdf" } : null;
}

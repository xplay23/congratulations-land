import crypto from "node:crypto";
import type { Lang } from "@/lib/types";
import { localizeHref } from "@/lib/locale";
import { getMonoToken, MONO_API_BASE } from "./mono-credentials";

let cachedPublicKey: { fingerprint: string; pem: string } | undefined;

export function monoUsesSimulation(configured: boolean): boolean {
  return process.env.MONO_SANDBOX?.trim() === "true" ||
    (!configured && process.env.NODE_ENV !== "production");
}

export async function isMonoSandboxMode(): Promise<boolean> {
  return monoUsesSimulation(Boolean(await getMonoToken()));
}

export async function createMonoInvoice(params: {
  orderId: string;
  amountKopiykas: number;
  productName: string;
  lang: Lang;
  baseUrl: string;
  paymentType?: "debit" | "hold";
  returnPath?: string;
}): Promise<{ invoiceId: string; pageUrl: string; sandbox: boolean }> {
  const token = await getMonoToken();
  const returnUrl = params.baseUrl + (params.returnPath ?? localizeHref(`/orders/${params.orderId}`, params.lang));

  if (monoUsesSimulation(Boolean(token))) {
    const invoiceId = `sandbox_inv_${crypto.randomBytes(8).toString("hex")}`;
    return {
      invoiceId,
      pageUrl: `${returnUrl}?sandboxPay=${invoiceId}`,
      sandbox: true,
    };
  }

  if (!token) throw new Error("Mono token is missing");

  const res = await fetch(`${MONO_API_BASE}/invoice/create`, {
    method: "POST",
    signal: AbortSignal.timeout(15_000),
    headers: {
      "X-Token": token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: params.amountKopiykas,
      ccy: 980,
      merchantPaymInfo: {
        reference: params.orderId,
        destination: params.productName,
      },
      redirectUrl: returnUrl,
      webHookUrl: `${params.baseUrl}/api/payments/mono/webhook`,
      validity: 3600,
      paymentType: params.paymentType || "debit",
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Plata by mono error (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { invoiceId: string; pageUrl: string };
  return {
    invoiceId: data.invoiceId,
    pageUrl: data.pageUrl,
    sandbox: false,
  };
}

async function getMonoPublicKeyPem(): Promise<string> {
  const token = await getMonoToken();
  if (!token) throw new Error("Mono token is missing");
  const fingerprint = crypto.createHash("sha256").update(token).digest("hex");
  if (cachedPublicKey?.fingerprint === fingerprint) return cachedPublicKey.pem;

  const res = await fetch(`${MONO_API_BASE}/pubkey`, {
    headers: { "X-Token": token },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch mono pubkey (${res.status})`);
  }
  const data = (await res.json()) as { key: string };
  const pem = Buffer.from(data.key, "base64").toString("utf-8");
  cachedPublicKey = { fingerprint, pem };
  return pem;
}

export async function verifyMonoWebhookSignature(
  rawBody: string,
  xSignHeader: string | null
): Promise<boolean> {
  if (!xSignHeader) return false;
  const pubKeyPem = await getMonoPublicKeyPem();
  const signature = Buffer.from(xSignHeader, "base64");
  const verifier = crypto.createVerify("SHA256");
  verifier.update(rawBody);
  verifier.end();
  return verifier.verify(pubKeyPem, signature);
}

export async function fetchMonoInvoiceStatus(invoiceId: string): Promise<{
  status: string;
  invoiceId?: string;
  amount?: number;
  finalAmount?: number;
  ccy?: number;
  reference?: string;
  receiptUrl?: string;
  errCode?: string;
}> {
  const token = await getMonoToken();
  if (!token) throw new Error("Mono token is missing");

  const res = await fetch(
    `${MONO_API_BASE}/invoice/status?invoiceId=${encodeURIComponent(invoiceId)}`,
    { headers: { "X-Token": token }, signal: AbortSignal.timeout(10_000) }
  );
  if (!res.ok) {
    throw new Error(`Failed checking mono invoice status: ${res.status}`);
  }
  return res.json();
}

/**
 * Captures (writes off) previously held funds once final storybook assets succeed.
 */
export async function finalizeMonoInvoice(
  invoiceId: string,
  amountKopiykas?: number
): Promise<void> {
  if (invoiceId.startsWith("sandbox_")) return;
  const token = await getMonoToken();
  if (!token) throw new Error("Mono token is missing");

  const res = await fetch(`${MONO_API_BASE}/invoice/finalize`, {
    method: "POST",
    signal: AbortSignal.timeout(15_000),
    headers: {
      "X-Token": token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      invoiceId,
      ...(typeof amountKopiykas === "number" ? { amount: amountKopiykas } : {}),
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Plata finalize error (${res.status}): ${errText}`);
  }
}

/**
 * Cancels an active hold (releasing blocked funds) or refunds a debited payment.
 */
export async function cancelMonoInvoice(
  invoiceId: string,
  extRef?: string
): Promise<void> {
  if (invoiceId.startsWith("sandbox_")) return;
  const token = await getMonoToken();
  if (!token) throw new Error("Mono token is missing");

  const res = await fetch(`${MONO_API_BASE}/invoice/cancel`, {
    method: "POST",
    signal: AbortSignal.timeout(15_000),
    headers: {
      "X-Token": token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      invoiceId,
      ...(extRef ? { extRef } : {}),
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Plata cancel error (${res.status}): ${errText}`);
  }
}

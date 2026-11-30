import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getPayload } from "@engine/lib/payload";
import { monoUsesSimulation } from "@/lib/payments/mono";
import { checkMonoMerchant, getMonoToken, replaceMonoToken } from "@/lib/payments/mono-credentials";

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

async function authorized() {
  const payload = await getPayload();
  const { user } = await payload.auth({ headers: await headers() });
  return user?.collection === "users";
}

export async function GET() {
  if (!(await authorized())) return reply({ error: "unauthorized" }, 401);
  try {
    const configured = Boolean(await getMonoToken());
    return reply({ configured, simulation: monoUsesSimulation(configured) });
  } catch {
    return reply({ error: "unavailable" }, 503);
  }
}

export async function POST(request: Request) {
  if (!(await authorized())) return reply({ error: "unauthorized" }, 401);
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return reply({ error: "invalid-request" }, 403);
  }
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return reply({ error: "invalid-request" }, 415);
  }

  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || !("action" in body)) {
    return reply({ error: "invalid-request" }, 400);
  }

  try {
    if (body.action === "check") {
      const token = await getMonoToken();
      if (!token) return reply({ error: "missing-token" }, 400);
      await checkMonoMerchant(token);
      return reply({ ok: true });
    }

    const token = "token" in body && typeof body.token === "string" ? body.token.trim() : "";
    if (body.action !== "replace" || !/^[!-~]{1,1024}$/.test(token)) {
      return reply({ error: "invalid-request" }, 400);
    }

    const result = await replaceMonoToken(token);
    if (result !== "saved") return reply({ error: result }, 409);
    return reply({ ok: true, simulation: monoUsesSimulation(true) });
  } catch {
    return reply({ error: "unavailable" }, 502);
  }
}

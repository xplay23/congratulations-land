import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { getPhotoAnimationSettings } from "@/lib/photo-animation/settings";
import { listPhotoOrdersAdmin } from "@/lib/photo-animation/orders";

interface FalModel {
  endpoint_id: string;
  metadata?: { display_name?: string; status?: string };
}
interface FalPrice { endpoint_id: string; unit_price: number; unit: string; currency: string }

class FalApiError extends Error {
  constructor(readonly status: number) { super(`fal HTTP ${status}`); }
}

const priceCache = new Map<string, { price: FalPrice; refreshedAt: number }>();

export async function GET() {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;
  try {
    const { key, keySource, preset, estimatedRate } = await getPhotoAnimationSettings();
    if (!key) return NextResponse.json({ connected: false });
    async function read<T>(resource: string, params: URLSearchParams) {
      const response = await fetch(`https://api.fal.ai/v1/models${resource}?${params}`, {
        headers: { Authorization: `Key ${key}` }, signal: AbortSignal.timeout(10_000), cache: "no-store",
      });
      if (!response.ok) throw new FalApiError(response.status);
      return await response.json() as T;
    }
    const catalog = new Map<string, FalModel>();
    const seenCursors = new Set<string>();
    let cursor: string | null = null;
    do {
      const params = new URLSearchParams({ category: "image-to-video", limit: "100" });
      if (cursor) params.set("cursor", cursor);
      const page = await read<{ models: FalModel[]; next_cursor: string | null }>("", params);
      for (const model of page.models) catalog.set(model.endpoint_id, model);
      cursor = page.next_cursor;
      if (cursor && seenCursors.has(cursor)) throw new Error("Repeated fal cursor");
      if (cursor) seenCursors.add(cursor);
    } while (cursor);
    const ids = [...new Set([preset.endpoint, ...catalog.keys()])];
    const cutoff = Date.now() - 15 * 60_000;
    const stale = ids.filter(id => (priceCache.get(id)?.refreshedAt ?? 0) < cutoff);
    async function refreshPrices(batch: string[]): Promise<boolean> {
      const params = new URLSearchParams();
      for (const id of batch) params.append("endpoint_id", id);
      try {
        const { prices } = await read<{ prices: FalPrice[] }>("/pricing", params);
        for (const price of prices) priceCache.set(price.endpoint_id, { price, refreshedAt: Date.now() });
        return true;
      } catch (error) {
        if (error instanceof FalApiError && error.status === 404 && batch.length > 1) {
          const middle = Math.ceil(batch.length / 2);
          return await refreshPrices(batch.slice(0, middle)) && await refreshPrices(batch.slice(middle));
        }
        return !(error instanceof FalApiError && error.status === 429);
      }
    }
    for (let index = 0; index < stale.length; index += 40) {
      if (!await refreshPrices(stale.slice(index, index + 40))) break;
    }
    const orders = await listPhotoOrdersAdmin();
    const priceFor = (id: string) => priceCache.get(id)?.price;
    const estimate = estimatedRate === undefined ? undefined : estimatedRate * preset.duration;
    return NextResponse.json({
      connected: true, keySource,
      models: [...catalog.values()].map(model => ({
        id: model.endpoint_id, name: model.metadata?.display_name ?? model.endpoint_id,
        price: priceFor(model.endpoint_id), deprecated: model.metadata?.status === "deprecated",
      })).sort((a, b) => a.name.localeCompare(b.name)),
      selectedPrice: priceFor(preset.endpoint),
      checkedAt: new Date().toISOString(), estimate,
      maximumEstimate: estimate === undefined ? undefined : estimate * preset.attempts,
      orders,
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ connected: false, error: "Не удалось получить каталог fal. Проверьте ключ и попробуйте ещё раз." }, { status: 502 });
  }
}

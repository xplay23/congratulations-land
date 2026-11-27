"use client";

import { useField } from "@payloadcms/ui";
import { useCallback, useEffect, useState } from "react";
import { Button, Card, Input, Select } from "@engine/components/admin/ui";
import { VEO_FAST, VEO_LITE } from "@/lib/photo-animation/fal-model";

interface Price { unit_price: number; unit: string; currency: string }
interface CatalogResult {
  connected: boolean;
  keySource?: string;
  error?: string;
  models?: { id: string; name: string; price?: Price; deprecated?: boolean }[];
  selectedPrice?: Price;
  checkedAt?: string;
  estimate?: number;
  maximumEstimate?: number;
  orders?: { id: string; state: string; attempts: number; reason?: string; providerFailure?: { stage: string; status?: number; code?: string; requestId?: string } }[];
}

const fallbackModels: NonNullable<CatalogResult["models"]> = [
  { id: VEO_LITE, name: "Veo 3.1 Lite" },
  { id: VEO_FAST, name: "Veo 3.1 Fast" },
];

function priceLabel(price?: Price) {
  if (!price) return "тариф не указан";
  const units: Record<string, string> = { seconds: "с", second: "с", video: "ролик", tokens: "токены" };
  const unit = units[price.unit] ?? price.unit;
  return `${price.currency === "USD" ? "$" : price.currency + " "}${price.unit_price} / ${unit}`;
}

const orderLabels: Record<string, string> = {
  checkout: "Создание счёта", hold: "Ожидает оплаты", queued: "В очереди", submitting: "Отправляется",
  rendering: "Генерация", preview: "Готово превью", capturing: "Оплата подтверждается",
  cancelling: "Отменяется", closed: "Закрыт", paid: "Оплачен",
};

export function FalModelField() {
  const { value, setValue, errorMessage, showError } = useField<string>({ path: "model" });
  const [data, setData] = useState<CatalogResult>();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async (signal?: AbortSignal) => {
    setBusy(true);
    try {
      const response = await fetch("/api/admin/photo-animation", { cache: "no-store", signal });
      const result = await response.json() as CatalogResult;
      if (!signal?.aborted) setData(result);
    } catch {
      if (!signal?.aborted) setData({ connected: false, error: "Ошибка подключения к fal." });
    } finally {
      if (!signal?.aborted) setBusy(false);
    }
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal);
    return () => controller.abort();
  }, [refresh]);

  const selected = value === "veo-fast" ? VEO_FAST : value === "veo-lite" || !value ? VEO_LITE : value;
  const catalog = data?.models ?? fallbackModels;
  const filter = query.trim().toLocaleLowerCase();
  const options = catalog
    .filter(model => model.id === selected || !filter || `${model.name} ${model.id}`.toLocaleLowerCase().includes(filter))
    .map(model => ({ value: model.id, label: `${model.name} (${priceLabel(model.price)})${model.deprecated ? " · устарела" : ""}` }));
  if (!options.some(option => option.value === selected)) options.unshift({ value: selected, label: selected });

  return <div className="field-type" style={{ display: "grid", gap: "1rem" }}>
    <Card>
      <h3 style={{ marginTop: 0 }}>Каталог моделей fal</h3>
      <p style={{ marginBottom: "0.75rem" }}>Поиск фильтрует модели для оживления фото по названию или идентификатору.</p>
      <div role="search" aria-label="Поиск модели fal" style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1rem" }}>
        <Input type="search" value={query} onChange={setQuery} placeholder="Например, Veo или Kling" className="photo-fal-search" />
        <Button type="button" disabled={busy} onClick={() => void refresh()}>{busy ? "Загрузка…" : "Обновить каталог и тарифы"}</Button>
      </div>
      <label className="field-label" style={{ display: "grid", gap: "0.5rem" }}>
        Модель для заказов
        <Select options={options} value={selected} onChange={setValue} />
      </label>
      <p style={{ margin: "0.75rem 0 0" }}>При сохранении проверяется, принимает ли модель одно фото и текст и поддерживает ли выбранные длительность и разрешение.</p>
      {showError && <p role="alert">{errorMessage}</p>}
    </Card>
    <Card>
      <h3 style={{ marginTop: 0 }}>Подключение и себестоимость</h3>
      <p>{data?.connected ? `Подключено · ключ из ${data.keySource === "payload" ? "Payload" : "окружения"}` : data?.error ?? (busy ? "Проверяем подключение…" : "Ключ не настроен")}</p>
      {data?.models && <p>Моделей в каталоге: <strong>{data.models.length}</strong></p>}
      {data?.selectedPrice && <p>Ставка сохранённой модели: <strong>{priceLabel(data.selectedPrice)}</strong></p>}
      {data?.estimate !== undefined && <p>Оценка сохранённого пресета: <strong>${data.estimate.toFixed(2)}</strong> за ролик, до <strong>${data.maximumEstimate?.toFixed(2)}</strong> с повторами.</p>}
      {data?.checkedAt && <small>Обновлено {new Date(data.checkedAt).toLocaleString("ru-RU")}. Тариф может зависеть от параметров модели.</small>}
    </Card>
    {data?.orders?.length ? <Card>
      <details>
        <summary>Последние заказы</summary>
        <div style={{ overflowX: "auto", marginTop: "0.75rem" }}>
          <table className="aui-table" style={{ width: "100%" }}>
            <thead>
              <tr>
                {["Заказ", "Статус", "Готовых роликов", "Причина и диагностика"].map(title => (
                  <th key={title} scope="col" style={{ textAlign: "left" }}>{title}</th>
                ))}
              </tr>
            </thead>
            <tbody>{data.orders.map(order => <tr key={order.id}>
              <td><code>{order.id}</code></td><td>{orderLabels[order.state] ?? order.state}</td><td>{order.attempts}</td>
              <td>{[order.reason, order.providerFailure?.stage, order.providerFailure?.status, order.providerFailure?.code, order.providerFailure?.requestId].filter(Boolean).join(" · ") || "—"}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </details>
    </Card> : null}
    <style>{".photo-fal-search { flex: 1 1 240px; min-width: 0; }"}</style>
  </div>;
}

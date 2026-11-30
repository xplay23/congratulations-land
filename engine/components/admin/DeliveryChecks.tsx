"use client";

import { useEffect, useState } from "react";
import { Button } from "@payloadcms/ui";
import { tAdmin, useAdminLang } from "@engine/lib/admin-i18n";

type Channel = "email" | "telegram";
const endpoint = "/api/admin/delivery";

export default function DeliveryChecks() {
  const lang = useAdminLang();
  const [connected, setConnected] = useState<Record<Channel, boolean>>();
  const [recipients, setRecipients] = useState({ email: "", telegram: "" });
  const [pending, setPending] = useState<Channel>();
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, { cache: "no-store", signal: controller.signal }).then(async (response) => {
      if (response.ok) setConnected(await response.json());
    }).catch(() => undefined);
    return () => controller.abort();
  }, []);

  async function send(channel: Channel) {
    setPending(channel);
    setNotice("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, recipient: recipients[channel] }),
      });
      if (!response.ok) throw new Error("Test delivery failed");
      setNotice(tAdmin(lang, "Тестовое сообщение отправлено.", "Тестове повідомлення надіслано."));
    } catch {
      setNotice(tAdmin(lang, "Не удалось отправить сообщение. Проверьте получателя и подключение.", "Не вдалося надіслати повідомлення. Перевірте отримувача та підключення."));
    } finally {
      setPending(undefined);
    }
  }

  return (
    <section aria-labelledby="delivery-checks-title">
      <h3 id="delivery-checks-title">{tAdmin(lang, "Тестовая доставка", "Тестова доставка")}</h3>
      <p>{tAdmin(lang, "Перед проверкой сохраните настройки. Для Telegram получатель должен сначала открыть чат с ботом.", "Перед перевіркою збережіть налаштування. Для Telegram отримувач має спочатку відкрити чат із ботом.")}</p>
      {(["email", "telegram"] as const).map((channel) => (
        <div className="field-type text" key={channel}>
          <label className="field-label" htmlFor={"test-delivery-" + channel}>
            {channel === "email" ? "Email" : "Telegram Chat ID"}
            {connected && (connected[channel]
              ? tAdmin(lang, " · Транспорт настроен", " · Транспорт налаштовано")
              : tAdmin(lang, " · Транспорт не настроен", " · Транспорт не налаштовано"))}
          </label>
          <div className="field-type__wrap">
            <input
              id={"test-delivery-" + channel}
              type={channel === "email" ? "email" : "text"}
              className="field-type__input"
              value={recipients[channel]}
              onChange={(event) => setRecipients({ ...recipients, [channel]: event.target.value })}
            />
          </div>
          <Button buttonStyle="secondary" type="button" disabled={!connected?.[channel] || Boolean(pending) || !recipients[channel].trim()} onClick={() => void send(channel)}>
            {tAdmin(lang, "Отправить тест", "Надіслати тест")}
          </Button>
        </div>
      ))}
      <p role="status">{notice}</p>
    </section>
  );
}

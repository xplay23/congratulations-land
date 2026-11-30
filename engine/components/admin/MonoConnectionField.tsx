"use client";

import { useEffect, useState } from "react";
import { Button } from "@payloadcms/ui";
import { tAdmin, useAdminLang } from "@engine/lib/admin-i18n";
import { SecretKeyEditor } from "./SecretKeyField";

const endpoint = "/api/admin/payments/mono";
type Connection = { configured: boolean; simulation: boolean };

async function readConnection(): Promise<Connection> {
  const response = await fetch(endpoint, { cache: "no-store" });
  if (!response.ok) throw new Error("Connection status unavailable");
  return response.json();
}

export default function MonoConnectionField() {
  const lang = useAdminLang();
  const [connection, setConnection] = useState<Connection>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string>();

  useEffect(() => {
    let active = true;
    readConnection().then(
      (status) => { if (active) setConnection(status); },
      () => { if (active) setNotice("status-error"); },
    );
    return () => { active = false; };
  }, []);

  async function submit(action: "check" | "replace", token?: string): Promise<boolean> {
    setBusy(true);
    setNotice(undefined);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action === "replace" ? { action, token } : { action }),
      });
      const result = await response.json() as { error?: string; simulation?: boolean };
      if (!response.ok) {
        setNotice(result.error === "merchant-mismatch" ? "merchant-mismatch" : "request-error");
        return false;
      }
      if (action === "replace" && typeof result.simulation === "boolean") {
        setConnection({ configured: true, simulation: result.simulation });
      }
      setNotice(action);
      return true;
    } catch {
      setNotice("request-error");
      return false;
    } finally {
      setBusy(false);
    }
  }

  const messages: Record<string, string> = {
    check: tAdmin(lang, "Связь с mono проверена.", "Зв’язок із mono перевірено."),
    replace: tAdmin(lang, "Токен проверен и сохранён.", "Токен перевірено та збережено."),
    "status-error": tAdmin(lang, "Не удалось загрузить статус подключения.", "Не вдалося завантажити стан підключення."),
    "request-error": tAdmin(lang, "Запрос не выполнен. Проверьте токен и попробуйте ещё раз.", "Запит не виконано. Перевірте токен і спробуйте ще раз."),
    "merchant-mismatch": tAdmin(lang, "Токен принадлежит другому мерчанту. Используйте токен текущего мерчанта, чтобы сохранить доступ к его счетам.", "Токен належить іншому мерчанту. Використайте токен поточного мерчанта, щоб зберегти доступ до його рахунків."),
  };

  return (
    <section className="field-type" aria-labelledby="mono-title">
      <h2 id="mono-title">Plata by mono</h2>
      {connection && <p>
        {connection.configured ? tAdmin(lang, "Токен задан", "Токен задано") : tAdmin(lang, "Токен не задан", "Токен не задано")}
        {" · "}
        {connection.simulation
          ? tAdmin(lang, "Локальная имитация", "Локальна імітація")
          : connection.configured
            ? tAdmin(lang, "Запросы к mono", "Запити до mono")
            : tAdmin(lang, "Оплата недоступна", "Оплата недоступна")}
      </p>}
      <SecretKeyEditor
        path="monoConnection"
        label={tAdmin(lang, "Токен мерчанта", "Токен мерчанта")}
        configured={Boolean(connection?.configured)}
        busy={busy}
        maxLength={1024}
        applyLabel={tAdmin(lang, "Проверить и сохранить", "Перевірити й зберегти")}
        onApply={(token) => submit("replace", token)}
      />
      <Button buttonStyle="secondary" type="button" disabled={busy || !connection?.configured} onClick={() => void submit("check")}>
        {tAdmin(lang, "Проверить подключение", "Перевірити підключення")}
      </Button>
      {notice && <p role="status">{messages[notice]}</p>}
    </section>
  );
}

import { getDb, getRuntimeState, setRuntimeState } from "@/lib/db";
import { sendTelegramTextMessage } from "@/lib/telegram/bot";

export type QueueState = "ready" | "delayed" | "offline";

export function classifyQueue(active: boolean, age: number, waiting: number): QueueState {
  if (age > (active ? 720 : 60)) return "offline";
  if (waiting > (active ? 120 : 30) || (active && age > 360)) return "delayed";
  return "ready";
}

export async function readQueue() {
  const db = await getDb();
  const { rows: [row] } = await db.query(`
    WITH pulse AS (
      SELECT value, updated_at FROM app.runtime_state WHERE key='video:pulse'
    )
    SELECT (SELECT value FROM pulse) AS mode,
      EXTRACT(EPOCH FROM NOW()-(SELECT updated_at FROM pulse))::int AS age,
      COUNT(*)::int AS jobs,
      EXTRACT(EPOCH FROM NOW()-MIN(enqueued_at))::int AS waiting
    FROM app.video_jobs WHERE order_id IS DISTINCT FROM (SELECT value FROM pulse)
  `);
  const active = Boolean(row.mode && row.mode !== "idle");
  const state = process.env.NODE_ENV !== "production" && process.env.VIDEO_WORKER !== "true"
    ? "ready" : classifyQueue(active, row.age ?? Infinity, row.waiting ?? 0);
  return { state, jobs: row.jobs, waiting: row.waiting ?? 0 };
}

export async function monitorQueue() {
  const { state, jobs, waiting } = await readQueue();
  const previous = await getRuntimeState("video:alert");
  const chat = await getRuntimeState("video:admin-chat");
  if (chat && /^-?\d+$/.test(chat)) {
    const db = await getDb();
    const { rows } = await db.query(`
      SELECT count(*)::int AS failures, max(updated_at)::text AS latest FROM app.orders
      WHERE product_type IN ('video','photo_album') AND status='failed'
        AND updated_at > NOW() - interval '1 hour'
        AND updated_at > COALESCE((SELECT value::timestamptz FROM app.runtime_state
          WHERE key='video:last-failure'), '-infinity'::timestamptz)
    `);
    if (rows[0].failures) {
      await sendTelegramTextMessage(chat, `VideoVitannya · Ошибка генерации. Заказов с ошибкой: ${rows[0].failures}. Проверьте заказы в админке.`);
      await setRuntimeState("video:last-failure", rows[0].latest);
    }
  }
  if (previous === state || (!previous && state === "ready")) return;
  const summary = {
    ready: "Очередь снова работает в штатном режиме.",
    delayed: "Задержка обработки видео. Проверьте очередь.",
    offline: "Видеоворкер перестал подтверждать работу. Проверьте сервер.",
  }[state];
  console.info("[video-monitor]", state, jobs, waiting);
  if (chat && /^-?\d+$/.test(chat)) {
    await sendTelegramTextMessage(chat, `VideoVitannya · ${summary} Ожидают обработки: ${jobs}. Время ожидания: ${waiting} с.`);
  }
  await setRuntimeState("video:alert", state);
}

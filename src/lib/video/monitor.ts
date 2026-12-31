import { getDb, getRuntimeState, setRuntimeState } from "@/lib/db";
import { sendTelegramTextMessage } from "@/lib/telegram/bot";

export type QueueState = "ready" | "delayed" | "offline";

export function classifyQueue(active: boolean, age: number, waiting: number): QueueState {
  if (age > (active ? 720 : 60)) return "offline";
  if (waiting > (active ? 120 : 30) || (active && age > 360)) return "delayed";
  return "ready";
}

export async function readQueue(album = false) {
  const db = await getDb();
  const { rows: [row] } = await db.query(`
    WITH pulse AS (
      SELECT value, updated_at FROM app.runtime_state WHERE key=$1
    )
    SELECT (SELECT value FROM pulse) AS mode,
      EXTRACT(EPOCH FROM NOW()-(SELECT updated_at FROM pulse))::int AS age,
      COUNT(*)::int AS jobs,
      EXTRACT(EPOCH FROM NOW()-MIN(enqueued_at))::int AS waiting
    FROM app.video_jobs j JOIN app.orders o ON o.id=j.order_id
    WHERE order_id IS DISTINCT FROM (SELECT value FROM pulse) AND ($2::text IS NULL OR o.product_type=$2)
  `, [album ? "album:pulse" : "video:pulse", album ? "photo_album" : process.env.SPLIT_RENDER_QUEUES === "true" ? "video" : null]);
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
    if (process.env.SPLIT_RENDER_QUEUES === "true") {
      const album = await readQueue(true);
      const last = await getRuntimeState("album:alert");
      if (album.state !== (last || "ready")) {
        await sendTelegramTextMessage(chat, `VideoVitannya · Монтаж альбомов: ${album.state}. Ожидают: ${album.jobs}.`);
        await setRuntimeState("album:alert", album.state);
      }
    }
    const db = await getDb();
    const { rows } = await db.query(`
      SELECT count(*)::int AS failures, max(updated_at)::text AS latest FROM app.orders
      WHERE product_type IN ('video','photo_album','storybook') AND status='failed'
        AND mono_status IS DISTINCT FROM 'reversed'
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

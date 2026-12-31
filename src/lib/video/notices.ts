import { getDb } from "@/lib/db";
import { hasDeliveryEmail, sendEmail } from "@/lib/email/mailer";
import { localizeHref } from "@/lib/locale";
import { getAppBaseUrl } from "@/lib/url";

export function noticesAvailable() {
  return hasDeliveryEmail() && Boolean(process.env.APP_BASE_URL?.startsWith("https://"));
}

export async function deliverVideoNotices() {
  if (!noticesAvailable()) return;
  const db = await getDb();
  await db.query(`DELETE FROM app.video_notices n USING app.orders o
    WHERE o.id=n.order_id AND (o.expires_at<=NOW() OR o.status IN ('paid','failed'))`);
  const { rows } = await db.query(`
    WITH pending AS (
      SELECT n.order_id, o.lang FROM app.video_notices n JOIN app.orders o ON o.id=n.order_id
      WHERE n.email IS NOT NULL AND n.attempts<5 AND n.due_at<=NOW()
        AND o.status='preview_ready' AND o.expires_at>NOW() AND o.result_json IS NOT NULL
      ORDER BY n.due_at LIMIT 3 FOR UPDATE OF n SKIP LOCKED
    )
    UPDATE app.video_notices n SET attempts=attempts+1, due_at=NOW()+interval '3 minutes'
    FROM pending p WHERE n.order_id=p.order_id RETURNING n.order_id,n.email,n.attempts,p.lang
  `);
  for (const row of rows) {
    const link = getAppBaseUrl() + localizeHref("/orders/" + encodeURIComponent(row.order_id), row.lang);
    const subject = row.lang === "ru" ? "Ваше видео готово к просмотру" : "Ваше відео готове до перегляду";
    const label = row.lang === "ru" ? "Посмотреть видео" : "Переглянути відео";
    try {
      await sendEmail({ to: row.email, subject, text: label + " " + link,
        html: `<p>${subject}</p><p><a href="${link}">${label}</a></p>` });
      await db.query("UPDATE app.video_notices SET sent_at=NOW(),email=NULL WHERE order_id=$1", [row.order_id]);
    } catch {
      console.error("[video-notice] Delivery failure", row.attempts);
      if (row.attempts >= 5) {
        await db.query("UPDATE app.video_notices SET email=NULL WHERE order_id=$1", [row.order_id]);
      }
    }
  }
}

import { failOrderGeneration, getDb, getOrderById } from "@/lib/db";
import { deleteUploadFile } from "@/lib/storage";
import type { StorybookOrderPayload } from "@/lib/types";
import { verifiedStatus } from "@/lib/payments/orders";

export async function processBook() {
  const db = await getDb();
  const client = await db.connect();
  let locked = false;
  let lost = false;
  const onError = () => {
    lost = true;
  };
  client.on("error", onError);
  try {
    const lock = await client.query(
      "SELECT pg_try_advisory_lock(387214,4) AS ok",
    );
    locked = lock.rows[0].ok;
    if (!locked) return;
    await client.query(`DELETE FROM app.book_work b USING app.orders o
      WHERE b.order_id=o.id AND o.status<>'generating'`);
    const { rows } = await client.query(`
      SELECT id FROM app.orders WHERE product_type='storybook' AND status='generating'
        AND NOT EXISTS (SELECT 1 FROM app.runtime_state WHERE key='deploy:drain' AND updated_at>NOW()-interval '15 minutes')
      ORDER BY (result_json IS NOT NULL) DESC,created_at LIMIT 1`);
    if (!rows.length) return;
    const order = await getOrderById(rows[0].id);
    if (!order || order.status !== "generating" || lost) return;
    const id = order.id;
    const attempt = await client.query(
      `
      INSERT INTO app.book_work(order_id,attempts) VALUES($1,1)
      ON CONFLICT (order_id) DO UPDATE SET attempts=app.book_work.attempts+1 RETURNING attempts`,
      [id],
    );
    const payload = order.payload as StorybookOrderPayload;
    if (
      attempt.rows[0].attempts > 3 ||
      Date.parse(order.expiresAt) <= Date.now()
    ) {
      await failOrderGeneration(
        id,
        "Book generation expired or interrupted repeatedly",
      );
      deleteUploadFile(payload.photoUploadId);
      deleteUploadFile(payload.companionPhotoUploadId);
    } else {
      const pipeline = await import("./pipeline");
      if (order.result) {
        if (
          !order.monoInvoiceId ||
          !["hold", "success"].includes(order.monoStatus || "")
        ) {
          await failOrderGeneration(id, "Missing payment confirmation");
        } else {
          if (!order.monoInvoiceId.startsWith("sandbox_")) {
            const info = await verifiedStatus(order, order.monoInvoiceId).catch(
              () => null,
            );
            if (!info) {
              if (attempt.rows[0].attempts >= 3)
                await failOrderGeneration(id, "Bank confirmation unavailable");
              return;
            }
            if (!["hold", "success"].includes(info.status)) {
              await failOrderGeneration(id, "Payment no longer confirmed");
              return;
            }
          }
          await pipeline.runStorybookFinalizationWorker(order);
        }
      } else {
        await pipeline.runStorybookPipeline(id, payload);
      }
    }
    await client.query(
      "DELETE FROM app.book_work WHERE order_id=$1 AND EXISTS (SELECT 1 FROM app.orders WHERE id=$1 AND status<>'generating')",
      [id],
    );
  } finally {
    if (locked && !lost)
      await client.query("SELECT pg_advisory_unlock(387214,4)").catch(onError);
    client.off("error", onError);
    client.release(lost);
  }
}

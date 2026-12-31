import {
  getDb,
  getOrderById,
  markOrderPaid,
  claimOrderFinalization,
  getRuntimeState,
  markOrderPaymentCancelled,
} from "@/lib/db";
import type { OrderRecord, StorybookResult } from "@/lib/types";
import {
  fetchMonoInvoiceStatus,
  finalizeMonoInvoice,
  createMonoInvoice,
  cancelMonoInvoice,
} from "./mono";
import { sendPaidOrderEmail, hasDeliveryEmail } from "@/lib/email/mailer";
import { getAppBaseUrl } from "@/lib/url";
import { setTimeout as delay } from "node:timers/promises";
import { sendTelegramTextMessage } from "@/lib/telegram/bot";

class PaymentBusy extends Error {}

export async function withPaymentLock<T>(
  id: string,
  fn: (order: OrderRecord) => Promise<T>,
) {
  const db = await getDb();
  const client = await db.connect();
  let discard = false,
    locked = false;
  const lost = () => {
    discard = true;
  };
  client.on("error", lost);
  try {
    const { rows } = await client.query(
      "SELECT pg_try_advisory_lock(hashtextextended($1, 81)) AS ok",
      [id],
    );
    locked = rows[0].ok;
    if (!locked) throw new PaymentBusy("Payment operation in progress");
    const order = await getOrderById(id);
    if (!order || !["video", "storybook"].includes(order.productType))
      throw new Error("Invalid order");
    return await fn(order);
  } finally {
    if (locked && !discard)
      await client
        .query("SELECT pg_advisory_unlock(hashtextextended($1,81))", [id])
        .catch(lost);
    client.off("error", lost);
    client.release(discard);
  }
}

const inactive = ["expired", "reversed", "failure"];

export async function cancelOrderPayment(id: string, admin = false) {
  return withPaymentLock(id, async (order) => {
    if (
      order.status === "generating" ||
      (!admin && order.status !== "failed") ||
      !order.monoInvoiceId ||
      !["hold", "success"].includes(order.monoStatus || "")
    ) {
      throw new Error("Payment state changed. Refresh the order.");
    }
    await cancelMonoInvoice(order.monoInvoiceId, "cancel_" + id);
    return markOrderPaymentCancelled(id, "reversed");
  });
}

export async function verifiedStatus(order: OrderRecord, invoiceId: string) {
  const info = await fetchMonoInvoiceStatus(invoiceId);
  if (
    info.invoiceId !== invoiceId ||
    info.amount !== order.priceKopiykas ||
    info.ccy !== 980 ||
    (info.reference && info.reference !== order.id) ||
    (info.status === "success" &&
      info.finalAmount != null &&
      info.finalAmount !== order.priceKopiykas)
  ) {
    throw new Error("Invoice details do not match order");
  }
  return info;
}

export async function checkoutInvoice(
  params: Parameters<typeof createMonoInvoice>[0],
  email: string,
) {
  for (let retry = 0; ; retry++) {
    try {
      return await openInvoice(params, email);
    } catch (error) {
      if (!(error instanceof PaymentBusy) || retry >= 20) throw error;
      await delay(250);
    }
  }
}

async function openInvoice(
  params: Parameters<typeof createMonoInvoice>[0],
  email: string,
) {
  return withPaymentLock(params.orderId, async (order) => {
    if (
      order.status !== "preview_ready" ||
      !order.result ||
      Date.parse(order.expiresAt) <= Date.now()
    ) {
      throw new Error("Preview unavailable");
    }
    const db = await getDb();
    const id = order.monoInvoiceId;
    if (id) {
      const sandbox = id.startsWith("sandbox_");
      const status = sandbox
        ? order.monoStatus
        : (await verifiedStatus(order, id)).status;
      if (!inactive.includes(status || "")) {
        if (
          order.customerEmail !== email ||
          !order.monoPaymentUrl ||
          status !== "created"
        ) {
          throw new Error("Invoice already in progress");
        }
        return { invoiceId: id, pageUrl: order.monoPaymentUrl, sandbox };
      }
      await db.query(
        "UPDATE app.order_invoices SET state=$2 WHERE invoice_id=$1",
        [id, status],
      );
    }
    const invoice = await createMonoInvoice(params);
    if (!invoice.invoiceId || !invoice.pageUrl)
      throw new Error("Missing invoice details");
    const saved = await db.query(
      `
      WITH linked AS (
        UPDATE app.orders SET customer_email=$2,mono_invoice_id=$3,mono_payment_url=$4,
          mono_status='created',updated_at=NOW()
        WHERE id=$1 AND status='preview_ready' AND mono_invoice_id IS NOT DISTINCT FROM $5
        RETURNING id
      )
      INSERT INTO app.order_invoices(invoice_id,order_id,payment_url,state)
        SELECT $3,id,$4,'created' FROM linked`,
      [order.id, email, invoice.invoiceId, invoice.pageUrl, id ?? null],
    );
    if (!saved.rowCount) throw new Error("Checkout state changed");
    return invoice;
  });
}

export async function reconcileOrder(id: string, invoiceId: string) {
  return withPaymentLock(id, async (order) => {
    if (invoiceId.startsWith("sandbox_")) return order;
    const current = invoiceId === order.monoInvoiceId;
    if (current && (order.status === "paid" || order.monoStatus === "reversed"))
      return order;
    const db = await getDb();
    const info = await verifiedStatus(order, invoiceId);
    const confirmed = info.status === "success" || info.status === "hold";
    if (!current) {
      if (confirmed) {
        console.error("[payments] Review payment on superseded invoice", id);
        const chat = await getRuntimeState("video:admin-chat");
        if (chat)
          await sendTelegramTextMessage(
            chat,
            "VideoVitannya · Банк подтвердил старый счёт. Требуется сверка с выпиской.",
          );
      }
      await db.query(
        "UPDATE app.order_invoices SET state=$2 WHERE invoice_id=$1",
        [invoiceId, info.status],
      );
      return order;
    }
    if (
      confirmed &&
      (order.status === "preview_ready" ||
        (order.status === "failed" &&
          info.status === "success" &&
          (order.result as StorybookResult)?.generationStage === "complete")) &&
      order.result
    ) {
      const unfinished =
        order.productType === "storybook" &&
        (order.result as StorybookResult).generationStage !== "complete";
      if (unfinished) {
        await claimOrderFinalization(id, info.status, info.receiptUrl);
      } else if (info.status === "success") {
        await markOrderPaid(id, "success", info.receiptUrl);
      }
    } else if (
      order.status === "preview_ready" &&
      info.status !== order.monoStatus
    ) {
      await db.query(
        "UPDATE app.orders SET mono_status=$2 WHERE id=$1 AND status='preview_ready' AND mono_invoice_id=$3",
        [id, info.status, invoiceId],
      );
    }
    await db.query(
      "UPDATE app.order_invoices SET state=$2,next_check=NOW()+interval '1 minute' WHERE invoice_id=$1",
      [invoiceId, info.status],
    );
    return (await getOrderById(id)) ?? order;
  });
}

// A timeout after a capture request is ambiguous. Re-read the bank state before
// granting access. A second worker must never issue another capture blindly.
export async function settleBook(id: string) {
  await withPaymentLock(id, async (order) => {
    const invoice = order.monoInvoiceId;
    if (
      !invoice ||
      order.status !== "generating" ||
      (order.result as StorybookResult)?.generationStage !== "complete"
    ) {
      throw new Error("Book is not ready for settlement");
    }
    if (!invoice.startsWith("sandbox_")) {
      let info = await verifiedStatus(order, invoice);
      if (info.status === "hold") {
        const db = await getDb();
        const claimed = await db.query(
          "UPDATE app.order_invoices SET capture_requested=NOW() WHERE invoice_id=$1 AND order_id=$2 AND capture_requested IS NULL",
          [invoice, id],
        );
        if (claimed.rowCount) {
          await finalizeMonoInvoice(invoice, order.priceKopiykas).catch(() =>
            console.warn("[payments] Capture requires confirmation", id),
          );
        }
        info = await verifiedStatus(order, invoice);
        for (
          let i = 0;
          i < 3 && ["hold", "processing"].includes(info.status);
          i++
        ) {
          await delay(1500);
          info = await verifiedStatus(order, invoice);
        }
      }
      if (info.status !== "success") throw new Error("Capture not confirmed");
      await markOrderPaid(id, "success", info.receiptUrl);
    } else {
      await markOrderPaid(id, "success", order.receiptUrl);
    }
  });
}

export async function reconcilePending() {
  const db = await getDb();
  const { rows } = await db.query(`
    WITH pending AS (
      SELECT i.invoice_id FROM app.order_invoices i JOIN app.orders o ON o.id=i.order_id
      WHERE o.mono_invoice_id=i.invoice_id AND i.invoice_id NOT LIKE 'sandbox%'
        AND i.next_check<=NOW() AND o.expires_at>NOW()
        AND ((o.status='preview_ready' AND i.state NOT IN ('expired','reversed','failure'))
          OR (o.status='failed' AND o.product_type='storybook' AND o.result_json->>'generationStage'='complete'
              AND o.mono_status IN ('hold','success') AND i.state NOT IN ('expired','reversed','failure')))
      ORDER BY i.next_check LIMIT 4 FOR UPDATE OF i SKIP LOCKED
    )
    UPDATE app.order_invoices i SET next_check=NOW()+interval '1 minute'
    FROM pending p WHERE p.invoice_id=i.invoice_id RETURNING i.order_id,i.invoice_id`);
  for (const row of rows) {
    try {
      await reconcileOrder(row.order_id, row.invoice_id);
    } catch {
      console.error("[payments] Reconciliation deferred", row.order_id);
    }
  }
}

export async function deliverPaidMail() {
  if (
    process.env.NODE_ENV === "production" &&
    (!hasDeliveryEmail() || !process.env.APP_BASE_URL)
  )
    return;
  const db = await getDb();
  const { rows } = await db.query(`
    WITH due AS (
      SELECT m.order_id FROM app.paid_mail m JOIN app.orders o ON o.id=m.order_id
      WHERE m.sent_at IS NULL AND m.due_at<=NOW() AND o.status='paid' AND o.expires_at>NOW()
      ORDER BY m.due_at LIMIT 3 FOR UPDATE OF m SKIP LOCKED
    )
    UPDATE app.paid_mail m SET attempts=attempts+1,
      due_at=NOW()+interval '3 minutes' * LEAST(120,power(2,LEAST(attempts,7)))
    FROM due WHERE m.order_id=due.order_id RETURNING m.order_id,m.attempts`);
  for (const row of rows) {
    try {
      const order = await getOrderById(row.order_id);
      if (!order || order.status !== "paid" || !order.customerEmail) continue;
      const result = await sendPaidOrderEmail({
        order,
        baseUrl: getAppBaseUrl(),
        automatic: true,
      });
      if (result)
        await db.query(
          "UPDATE app.paid_mail SET sent_at=NOW() WHERE order_id=$1",
          [order.id],
        );
    } catch {
      console.error("[payments] Mail delivery deferred", row.order_id);
      if (row.attempts === 3) {
        const chat = await getRuntimeState("video:admin-chat");
        if (chat)
          await sendTelegramTextMessage(
            chat,
            "VideoVitannya · Три ошибки отправки письма с оплаченным заказом. Проверьте почтовый сервис.",
          );
      }
    }
  }
}

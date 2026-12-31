// node --experimental-test-module-mocks --import tsx scripts/check-order-reliability.mjs
import assert from "node:assert/strict";
import { mock } from "node:test";
import { randomBytes } from "node:crypto";
import { Client } from "pg";

const server = new URL(process.env.DATABASE_URL);
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(server.hostname));
const control = new Client({ connectionString: server.toString() });
const name = "test_recovery_" + randomBytes(8).toString("hex");
await control.connect();
await control.query("CREATE DATABASE " + name);
server.pathname = "/" + name;
process.env.DATABASE_URL = server.toString();
process.env.APP_BASE_URL = "https://example.invalid";
let db;
try {
  let created = 0,
    captures = 0,
    deliveries = 0;
  mock.module("../src/lib/telegram/bot.ts", {
    namedExports: { sendTelegramTextMessage: async () => {} },
  });
  let state = "created",
    amount = 100,
    failMail = true;
  mock.module("../src/lib/settings.ts", {
    namedExports: {
      getPlatformLimits: async () => ({ orderRetentionDays: 30 }),
    },
  });
  mock.module("../src/lib/email/mailer.ts", {
    namedExports: {
      hasDeliveryEmail: () => true,
      sendPaidOrderEmail: async () => {
        if (failMail) throw Error("mail offline");
        deliveries++;
        return { channel: "resend" };
      },
    },
  });
  mock.module("../src/lib/payments/mono.ts", {
    namedExports: {
      cancelMonoInvoice: async () => {
        throw Error("unexpected refund");
      },
      createMonoInvoice: async () => ({
        invoiceId: "inv" + ++created,
        pageUrl: "https://example.invalid",
        sandbox: false,
      }),
      fetchMonoInvoiceStatus: async (invoiceId) => ({
        invoiceId,
        amount,
        ccy: 980,
        status: state,
      }),
      finalizeMonoInvoice: async () => {
        captures++;
        throw Error("response lost");
      },
    },
  });
  const {
    getDb,
    getOrderById,
    getOrderByInvoiceId,
    savePartialStorybookResult,
  } = await import("../src/lib/db.ts");
  const {
    checkoutInvoice,
    reconcilePending,
    reconcileOrder,
    settleBook,
    deliverPaidMail,
  } = await import("../src/lib/payments/orders.ts");
  db = await getDb();
  const add = (id, type) =>
    db.query(
      `INSERT INTO app.orders
    (id,session_id,product_type,lang,status,progress_step,payload_json,result_json,price_kopiykas,created_at,updated_at,expires_at)
    VALUES ($1,'test',$2,'ru','preview_ready','preview_ready','{}','{}',100,NOW(),NOW(),NOW()+interval '1 day')`,
      [id, type],
    );
  const checkout = (orderId) =>
    checkoutInvoice({ orderId, amountKopiykas: 100 }, "buyer@example.invalid");
  await add("testvideo", "video");
  const concurrent = await Promise.all([
    checkout("testvideo"),
    checkout("testvideo"),
  ]);
  assert.equal(concurrent[0].invoiceId, concurrent[1].invoiceId);
  assert.equal(created, 1);
  assert.equal((await checkout("testvideo")).invoiceId, "inv1");
  state = "expired";
  assert.equal((await checkout("testvideo")).invoiceId, "inv2");
  assert.equal((await getOrderByInvoiceId("inv1")).id, "testvideo");
  state = "success";
  amount = 90;
  await assert.rejects(reconcileOrder("testvideo", "inv2"), /do not match/);
  assert.equal((await getOrderById("testvideo")).status, "preview_ready");
  amount = 100;
  await reconcilePending();
  await reconcileOrder("testvideo", "inv2");
  assert.equal((await getOrderById("testvideo")).status, "paid");
  await deliverPaidMail();
  assert.equal(deliveries, 0);
  failMail = false;
  await db.query("UPDATE app.paid_mail SET due_at=NOW()");
  await Promise.all([deliverPaidMail(), deliverPaidMail()]);
  assert.equal(deliveries, 1);
  await add("testbook", "storybook");
  await checkout("testbook");
  state = "hold";
  await reconcileOrder("testbook", "inv3");
  assert.equal((await getOrderById("testbook")).status, "generating");
  await savePartialStorybookResult(
    "testbook",
    { generationStage: "complete" },
    97,
  );
  await savePartialStorybookResult(
    "testbook",
    { generationStage: "finalizing" },
    60,
  );
  await assert.rejects(settleBook("testbook"), /not confirmed/);
  await assert.rejects(settleBook("testbook"), /not confirmed/);
  assert.equal(captures, 1);
  assert.notEqual((await getOrderById("testbook")).status, "paid");
  await db.query("UPDATE app.orders SET status='failed' WHERE id='testbook'");
  await db.query("UPDATE app.order_invoices SET next_check=NOW()");
  state = "success";
  await reconcilePending();
  assert.equal((await getOrderById("testbook")).status, "paid");
  await deliverPaidMail();
  assert.equal(deliveries, 2);
  assert.equal(captures, 1);
  let runs = 0;
  mock.module("../src/lib/storybook/pipeline.ts", {
    namedExports: {
      runStorybookPipeline: async (id) => {
        runs++;
        await db.query(
          "UPDATE app.orders SET status='preview_ready' WHERE id=$1",
          [id],
        );
      },
    },
  });
  const { processBook } = await import("../src/lib/storybook/worker.ts");
  await add("interrupted", "storybook");
  await db.query(
    "UPDATE app.orders SET result_json=NULL,status='generating' WHERE id='interrupted'",
  );
  await db.query(
    "INSERT INTO app.runtime_state(key,value) VALUES('deploy:drain','1')",
  );
  await processBook();
  assert.equal(runs, 0);
  await db.query("DELETE FROM app.runtime_state WHERE key='deploy:drain'");
  await Promise.all([processBook(), processBook()]);
  assert.equal(runs, 1);
  console.log(
    "PASS checkout, invoice history, reconciliation, amount, mail retry, capture recovery, book restart and drain",
  );
} finally {
  await db?.end();
  await control.query("DROP DATABASE " + name);
  await control.end();
}

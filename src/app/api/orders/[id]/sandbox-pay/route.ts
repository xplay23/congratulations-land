import { NextRequest, NextResponse } from "next/server";
import { getOrderById, markOrderPaid } from "@/lib/db";
import { isMonoSandboxMode } from "@/lib/payments/mono";
import { assertSafeId } from "@/lib/storage";
import { triggerStorybookFinalization } from "@/lib/storybook/pipeline";
import type { StorybookResult } from "@/lib/types";
import { getAppBaseUrl } from "@/lib/url";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const order = await getOrderById(assertSafeId(id));
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (!order.monoInvoiceId?.startsWith("sandbox_") || !(await isMonoSandboxMode())) {
      return NextResponse.json({ error: "Order has no sandbox invoice" }, { status: 403 });
    }

    if (order.status !== "preview_ready") return NextResponse.json({ok: true, status: order.status});

    const origin = getAppBaseUrl(req);
    const demoReceiptUrl = `https://check.checkbox.ua/sandbox/${order.id}`;
    const sr = order.result as StorybookResult | null;

    if (order.productType === "storybook" && sr?.generationStage !== "complete") {
      const started = await triggerStorybookFinalization(order.id, origin, "hold", demoReceiptUrl);
      return NextResponse.json({
        ok: true,
        finalizing: true,
        status: started?.status || order.status,
      });
    }

    const updated = await markOrderPaid(order.id, "success", demoReceiptUrl);

    const emailDelivery = null;
    return NextResponse.json({
      ok: true,
      finalizing: false,
      status: updated?.status,
      receiptUrl: updated?.receiptUrl,
      emailDelivery,
      downloadUrl: `/api/orders/${order.id}/download?token=${encodeURIComponent(
        updated?.accessToken || order.accessToken
      )}`,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Sandbox pay failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

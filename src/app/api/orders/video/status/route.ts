import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getOrCreateSessionId } from "@/lib/session";
import { readQueue } from "@/lib/video/monitor";
import { noticesAvailable } from "@/lib/video/notices";

export async function GET() {
  const { sessionId, isNew } = await getOrCreateSessionId();
  const { state } = await readQueue();
  const orders = isNew ? [] : (await (await getDb()).query(`
    SELECT o.id, o.status, n.order_id IS NOT NULL AS subscribed
    FROM app.orders o LEFT JOIN app.video_notices n ON o.id=n.order_id
    WHERE o.session_id=$1 AND o.product_type='video' AND o.expires_at>NOW()
      AND o.status IN ('generating','preview_ready')
    ORDER BY o.created_at DESC LIMIT 10`, [sessionId])).rows;
  return NextResponse.json({ state, orders, email: noticesAvailable() },
    { headers: { "Cache-Control": "private, no-store" } });
}

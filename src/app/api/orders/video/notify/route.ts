import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getOrCreateSessionId } from "@/lib/session";
import { noticesAvailable } from "@/lib/video/notices";

export async function POST(req: NextRequest) {
  if (!noticesAvailable()) return new NextResponse(null, { status: 503 });
  const { sessionId, isNew } = await getOrCreateSessionId();
  if (isNew || !req.headers.get("content-type")?.startsWith("application/json")) {
    return new NextResponse(null, { status: 403 });
  }
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  if (typeof body?.id !== "string" || email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(email)) {
    return new NextResponse(null, { status: 400 });
  }
  const db = await getDb();
  const result = await db.query(`
    INSERT INTO app.video_notices(order_id,email)
    SELECT id,$3 FROM app.orders WHERE id=$1 AND session_id=$2 AND product_type='video'
      AND status IN ('generating','preview_ready') AND expires_at>NOW()
    ON CONFLICT (order_id) DO NOTHING RETURNING order_id`, [body.id, sessionId, email]);
  return new NextResponse(null, { status: result.rowCount ? 201 : 409 });
}

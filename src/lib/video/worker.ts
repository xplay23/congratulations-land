import { failOrderGeneration, getDb, updateOrderProgress } from "@/lib/db";
import { deleteVideoInputs, deleteVideoUploads } from "@/lib/storage";
import type { OrderStatus, VideoOrderPayload } from "@/lib/types";
import type { AlbumManifest } from "./album-render";
import { processAlbumAssembly } from "./album-queue";
import { readFile } from "node:fs/promises";

const MAX_ATTEMPTS = 2;

export async function processNextVideoJob(onPoll?: (id?: string) => Promise<void>): Promise<boolean> {
  const pool = await getDb();
  const client = await pool.connect();
  // Losing the session releases the lock. Exit so Docker stops any child renderer
  // before the worker restarts and resumes processing.
  const onConnectionError = (error: Error) => {
    console.error("[video-worker] Lost queue connection", error);
    process.exit(1);
  };
  client.on("error", onConnectionError);
  let locked = false;
  const kind = process.env.VIDEO_QUEUE_KIND;
  const lane = kind === "album" ? "photo_album" : kind === "video" ? "video" : null;
  const lockId = lane === "photo_album" ? 3 : 2;
  let rendering = false;
  let discardConnection = true;

  try {
    const lock = await client.query<{ acquired: boolean }>(
      "SELECT pg_try_advisory_lock(387214, $1) AS acquired", [lockId],
    );
    locked = lock.rows[0].acquired;
    if (!locked) {
      discardConnection = false;
      return false;
    }

    const { rows: [job] } = await client.query<{
      order_id: string;
      attempts: number;
      status: OrderStatus;
      product_type: string;
      progress_step: string;
      mono_status: string | null;
      album_manifest: AlbumManifest | null;
      payload_json: VideoOrderPayload;
      expires_at: Date;
    }>(`
      SELECT j.order_id, j.attempts, j.album_manifest, o.product_type, o.progress_step,
             o.mono_status, o.status, o.payload_json, o.expires_at
      FROM app.video_jobs j JOIN app.orders o ON o.id = j.order_id
      WHERE ($1::text IS NULL OR o.product_type=$1)
        AND NOT EXISTS (SELECT 1 FROM app.runtime_state WHERE key='deploy:drain' AND updated_at>NOW()-interval '15 minutes')
      ORDER BY j.enqueued_at, j.order_id
      LIMIT 1
    `, [lane]);
    await onPoll?.(job?.order_id);
    if (!job) return false;
    rendering = true;
    if (job.product_type === "photo_album") {
      await processAlbumAssembly(client, job, MAX_ATTEMPTS);
      return true;
    }

    const { order_id: orderId, payload_json: payload } = job;
    if (job.status === "generating") {
      if (job.expires_at.getTime() <= Date.now()) {
        await failOrderGeneration(orderId, "Video order expired in the queue");
      } else if (job.attempts >= MAX_ATTEMPTS) {
        await failOrderGeneration(orderId, "Video worker stopped during the final attempt");
      } else {
        await client.query("UPDATE app.video_jobs SET attempts = attempts + 1 WHERE order_id = $1", [orderId]);
        try {
          const { runVideoPipeline } = await import("./pipeline");
          await runVideoPipeline(orderId, payload);
        } catch (error) {
          console.error(`[video:${orderId}]`, error);
          const permanent = error instanceof Error && "permanentTtsFailure" in error && error.permanentTtsFailure;
          if (!permanent && job.attempts + 1 < MAX_ATTEMPTS) {
            await updateOrderProgress(orderId, "queued", 5);
            await client.query("UPDATE app.video_jobs SET enqueued_at = NOW() WHERE order_id = $1", [orderId]);
            return true;
          }
          await failOrderGeneration(orderId, error instanceof Error ? error.message : "Video assembly failed");
        }
      }
    }

    deleteVideoInputs(orderId);
    deleteVideoUploads(payload);
    await client.query("DELETE FROM app.video_jobs WHERE order_id = $1", [orderId]);
    return true;
  } finally {
    try {
      if (locked) {
        await client.query("SELECT pg_advisory_unlock(387214, $1)", [lockId]);
        discardConnection = false;
      }
    } finally {
      client.off("error", onConnectionError);
      client.release(discardConnection);
      if (rendering && process.platform === "linux") {
        const [peak, events] = await Promise.all(["memory.peak", "memory.events"].map(
          file => readFile("/sys/fs/cgroup/" + file, "utf8").catch(() => "")
        ));
        console.info("[render] Container memory", { lane, peakMiB: Math.ceil(Number(peak) / 1048576),
          oomKills: events.match(/oom_kill (\d+)/)?.[1] });
      }
    }
  }
}

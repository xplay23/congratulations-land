import type { PoolClient } from "pg";
import { getDb } from "../db";
import type { AlbumManifest } from "./album-render";
export type { AlbumManifest } from "./album-render";

export async function enqueueAlbumAssembly(orderId: string, manifest: AlbumManifest, client?: PoolClient) {
  const db = client ?? (await getDb());
  // The status update and the queue row become visible together.
  await db.query(
    `
    WITH eligible AS (
      UPDATE app.orders SET progress_step = 'album_queued', updated_at = NOW()
      WHERE id = $1 AND product_type = 'photo_album' AND status = 'generating'
        AND mono_status IN ('hold', 'success')
        AND progress_step IN ('album_assembling', 'album_queued')
      RETURNING id
    )
    INSERT INTO app.video_jobs (order_id, album_manifest)
    SELECT id, $2::jsonb FROM eligible ON CONFLICT (order_id) DO NOTHING
  `,
    [orderId, JSON.stringify(manifest)],
  );
}

export async function processAlbumAssembly(
  client: PoolClient,
  job: {
    order_id: string;
    attempts: number;
    album_manifest: AlbumManifest | null;
    expires_at: Date;
    status: string;
    progress_step: string;
    mono_status: string | null;
  },
  maxAttempts: number,
) {
  const id = job.order_id;
  if (
    job.status === "generating" &&
    job.progress_step === "album_queued" &&
    (job.mono_status === "hold" || job.mono_status === "success")
  ) {
    try {
      if (!job.album_manifest || job.attempts >= maxAttempts || job.expires_at.getTime() <= Date.now()) {
        throw new Error("Album assembly expired or exhausted its attempts");
      }
      await client.query("UPDATE app.video_jobs SET attempts = attempts + 1 WHERE order_id = $1", [id]);
      const { renderAlbum } = await import("./album-render");
      await renderAlbum(id, job.album_manifest);
      await client.query(
        `UPDATE app.orders SET progress_step = 'album_assembled', updated_at = NOW()
        WHERE id = $1 AND status = 'generating' AND progress_step = 'album_queued'`,
        [id],
      );
    } catch (error) {
      console.error("[album-worker]", id, error instanceof Error ? error.message : "Assembly failed");
      if (job.album_manifest && job.attempts + 1 < maxAttempts && job.expires_at.getTime() > Date.now()) {
        await client.query("UPDATE app.video_jobs SET enqueued_at = NOW() WHERE order_id = $1", [id]);
        return;
      }
      await client.query(
        `UPDATE app.orders SET status = 'failed', progress_step = 'album_assembly_failed',
        error_message = 'Album assembly failed', updated_at = NOW()
        WHERE id = $1 AND status = 'generating' AND progress_step = 'album_queued'`,
        [id],
      );
    }
  }
  await client.query("DELETE FROM app.video_jobs WHERE order_id = $1", [id]);
}

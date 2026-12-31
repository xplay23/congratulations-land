import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { copyFile, mkdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { Client } from "pg";
import { getDb } from "../src/lib/db";
import { enqueueAlbumAssembly } from "../src/lib/video/album-queue";
import { processNextVideoJob } from "../src/lib/video/worker";

// Our AVC MP4s use four-byte NAL lengths. A sync flag alone can be misleading
// after concatenation: Chrome needs an IDR slice to start decoding here.
async function checkSeekPoints(file: string, maxFrames: number) {
  const bytes = await readFile(file);
  const { packets } = JSON.parse(execFileSync("ffprobe", [
    // Read the container's actual sync flags without reclassifying I-frames.
    "-v", "error", "-fflags", "+noparse+nofillin", "-select_streams", "v:0", "-show_entries",
    "packet=pos,size,flags", "-of", "json", file,
  ], { encoding: "utf8" })) as { packets: { pos: string; size: string; flags: string }[] };
  assert.ok(packets.length && packets[0].flags.includes("K"));
  let last = 0;
  for (const [index, packet] of packets.entries()) {
    assert.ok(index - last <= maxFrames, `Long seek interval in ${file}`);
    if (!packet.flags.includes("K")) continue;
    let offset = Number(packet.pos);
    const end = offset + Number(packet.size);
    let idr = false;
    while (offset < end) {
      const size = bytes.readUInt32BE(offset);
      assert.ok(size && offset + 4 + size <= end);
      if ((bytes[offset + 4] & 31) === 5) idr = true;
      offset += 4 + size;
    }
    assert.ok(idr, `Invalid sync sample at frame ${index} in ${file}`);
    last = index;
  }
}

for (const demo of ["archive", "mom", "uk/mom"]) {
  await checkSeekPoints(`public/samples/photo-album/${demo}.mp4`, 96);
}

// Run with: node --env-file=.env.local --import tsx scripts/check-photo-album-queue.ts
// Use a throwaway database. Never consume real video jobs or contact paid services.
const server = new URL(process.env.DATABASE_URL || "");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(server.hostname), "A local database is required");
const control = new Client({ connectionString: server.toString() });
const suffix = randomBytes(8).toString("hex");
const database = "album_queue_test_" + suffix;
const albumId = "ord_" + suffix;
const nicholasId = "ord_" + randomBytes(8).toString("hex");
const root = path.resolve("storage/photo-albums", albumId);
await control.connect();
let createdDatabase = false;
try {
  await control.query(`CREATE DATABASE "${database}"`);
  createdDatabase = true;
  server.pathname = "/" + database;
  process.env.DATABASE_URL = server.toString();
  const db = await getDb();
  try {
    await mkdir(root, { recursive: true });
    const scenes = [];
    for (const sample of ["10954877", "15927094", "34193850", "5961557", "6712046"]) {
      const file = path.join(root, sample + ".mp4");
      await copyFile(path.resolve("public/samples/photo-animation", sample + ".mp4"), file);
      scenes.push({ file, caption: "Family album" });
    }
    const music = path.join(root, "music.mp3");
    await copyFile("public/samples/photo-album/music/gentle-piano.mp3", music);
    const manifest = { scenes, music, output: path.join(root, "album.mp4"), aspect: "9:16" as const };
    await db.query(
      `INSERT INTO app.orders (id, session_id, product_type, lang, status, progress_step,
      payload_json, price_kopiykas, expires_at, created_at, updated_at)
      VALUES ($1,'test','video','ru','generating','queued','{}',0,NOW()-interval '1 minute',NOW(),NOW()),
             ($2,'test','photo_album','ru','generating','album_assembling','{}',0,NOW()+interval '1 hour',NOW(),NOW())`,
      [nicholasId, albumId],
    );
    await db.query("INSERT INTO app.video_jobs (order_id) VALUES ($1)", [nicholasId]);
    await enqueueAlbumAssembly(albumId, manifest);
    assert.equal((await db.query("SELECT order_id FROM app.video_jobs")).rowCount, 1);
    await db.query("UPDATE app.orders SET mono_status='hold' WHERE id=$1", [albumId]);
    await Promise.all([enqueueAlbumAssembly(albumId, manifest), enqueueAlbumAssembly(albumId, manifest)]);
    assert.equal((await db.query("SELECT order_id FROM app.video_jobs")).rowCount, 2);
    // Expired Nicholas goes first, taking its normal cleanup branch without calling TTS.
    assert.equal(await processNextVideoJob(), true);
    assert.deepEqual((await db.query("SELECT order_id FROM app.video_jobs")).rows, [{ order_id: albumId }]);
    process.env.VIDEO_QUEUE_KIND = "album";
    const run = processNextVideoJob();
    try {
      for (let poll = 0; poll < 100; poll++) {
        const job = await db.query("SELECT attempts FROM app.video_jobs WHERE order_id=$1", [albumId]);
        if (job.rows[0]?.attempts === 1) break;
        if (poll === 99) assert.fail("Renderer did not start");
        await delay(25);
      }
      await db.query("INSERT INTO app.video_jobs (order_id) VALUES ($1)", [nicholasId]);
      assert.equal(await processNextVideoJob(), false, "Second worker started while album was running");
      process.env.VIDEO_QUEUE_KIND = "video";
      assert.equal(await processNextVideoJob(), true, "A busy album blocked the video queue");
    } finally {
      await run;
    }
    assert.equal(
      (await db.query("SELECT progress_step FROM app.orders WHERE id=$1", [albumId])).rows[0].progress_step,
      "album_assembled",
    );
    await checkSeekPoints(manifest.output, 48);
    assert.equal(await processNextVideoJob(), false);
    console.log(
      "PASS: payment gate, duplicate enqueue, FIFO, exclusive rendering, portrait MP4 and queue recovery",
    );
  } finally {
    await db.end();
    await rm(root, { recursive: true, force: true });
  }
} finally {
  if (createdDatabase) await control.query(`DROP DATABASE "${database}"`);
  await control.end();
}

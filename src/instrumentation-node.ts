export async function registerNodeWorkers() {
  const dedicatedVideoWorker = process.env.VIDEO_WORKER === "true";
  if (dedicatedVideoWorker) {
    const { getDb } = await import("./lib/db");
    // Docker may restart the worker before PostgreSQL is ready. A rejected
    // Next.js registration hook can leave the process alive without a poller.
    let delayMs = 1000;
    for (;;) {
      try {
        await getDb();
        break;
      } catch (error) {
        console.error(`[video-worker] Database initialization failed, retrying in ${delayMs}ms`, error);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        delayMs = Math.min(delayMs * 2, 15_000);
      }
    }
  }
  if (
    dedicatedVideoWorker ||
    (process.env.NODE_ENV === "development" && process.env.VIDEO_WORKER !== "false")
  ) {
    const runtime = globalThis as typeof globalThis & { videoWorkerTimer?: NodeJS.Timeout };
    if (!runtime.videoWorkerTimer) {
      const { processNextVideoJob } = await import("./lib/video/worker");
      const poll = async () => {
        let processed = false;
        try {
          processed = await processNextVideoJob();
        } catch (error) {
          console.error("[video-worker] Queue poll failed", error);
        } finally {
          runtime.videoWorkerTimer = setTimeout(poll, processed ? 0 : 2000);
          runtime.videoWorkerTimer.unref();
        }
      };
      runtime.videoWorkerTimer = setTimeout(poll, 0);
      runtime.videoWorkerTimer.unref();
    }
  }
  if (dedicatedVideoWorker) return;
  const { tickPhotoOrders } = await import("./lib/photo-animation/orders");
  const { tickPhotoAlbums } = await import("./lib/photo-album/orders");
  const runtime = globalThis as typeof globalThis & {
    photoOrderTimer?: NodeJS.Timeout;
    photoTelegramTimer?: NodeJS.Timeout;
  };
  runtime.photoOrderTimer ??= setInterval(() => {
    void tickPhotoOrders().catch((error) => console.error("[photo-animation] worker failure", error));
    void tickPhotoAlbums().catch((error) => console.error("[photo-album] worker failure", error));
  }, 5000);
  runtime.photoOrderTimer.unref();

  if (process.env.NODE_ENV === "development" && process.env.TELEGRAM_BOT_TOKEN) {
    const { hasPendingPhotoTelegram } = await import("./lib/photo-animation/telegram");
    const { syncPendingTelegramUpdates } = await import("./lib/telegram/bot");
    const { getAppBaseUrl } = await import("./lib/url");
    let polling = false;
    runtime.photoTelegramTimer ??= setInterval(async () => {
      if (polling) return;
      polling = true;
      try {
        if (await hasPendingPhotoTelegram()) await syncPendingTelegramUpdates(getAppBaseUrl());
      } catch (error) {
        console.warn("[photo-telegram] polling failed", error instanceof Error ? error.message : error);
      } finally {
        polling = false;
      }
    }, 3000);
    runtime.photoTelegramTimer.unref();
  }
}

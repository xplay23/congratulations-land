export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { tickPhotoOrders } = await import("./lib/photo-animation/orders");
  const runtime = globalThis as typeof globalThis & {
    photoOrderTimer?: NodeJS.Timeout;
    photoTelegramTimer?: NodeJS.Timeout;
  };
  runtime.photoOrderTimer ??= setInterval(() => {
    void tickPhotoOrders().catch(error => console.error("[photo-animation] worker failure", error));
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

// Independent of the Next.js event loop. Docker restarts the dedicated worker.
const { parentPort } = require("node:worker_threads");
let timer;
function arm(active) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    console.error("[video-watchdog] No queue progress, restarting worker");
    process.kill(process.pid, "SIGKILL");
  }, active ? 720000 : 90000);
}
parentPort.on("message", arm);
arm(false);

import { execFileSync } from "node:child_process";
import { mkdirSync, renameSync } from "node:fs";
import path from "node:path";

// Always encode both sizes from the master, never from another web rendition.
export function encodeDemo(master: string, output: string, kind: "greeting" | "album" | "background" | "animation" = "greeting") {
  const silent = kind === "background" || kind === "animation";
  for (const mobile of kind === "animation" ? [false] : [true, false]) {
    const destination = mobile ? output.replace(/\.mp4$/, ".mobile.mp4") : output;
    mkdirSync(path.dirname(destination), { recursive: true });
    const temp = destination + ".part.mp4";
    const maxRate = mobile ? (silent ? 1000 : kind === "album" ? 1800 : 1100)
      : kind === "album" ? 3600 : kind === "background" ? 1850 : kind === "greeting" ? 2200 : 2700;
    execFileSync("ffmpeg", [
      "-v", "error", "-y", "-i", master, "-map", "0:v:0",
      ...(mobile ? ["-vf", kind === "album" ? "scale=1280:720:flags=lanczos" : "scale=960:540:flags=lanczos"] : []),
      "-c:v", "libx264", "-preset", "slow", "-pix_fmt", "yuv420p",
      "-crf", kind === "greeting" ? (mobile ? "24" : "23") : silent ? "23" : "22", "-g", "48",
      "-maxrate", maxRate + "k", "-bufsize", maxRate * 2 + "k",
      ...(silent ? ["-an"] : ["-map", "0:a:0", "-c:a", "aac", "-b:a", mobile ? "96k" : "128k"]),
      "-movflags", "+faststart", temp,
    ]);
    renameSync(temp, destination);
  }
}

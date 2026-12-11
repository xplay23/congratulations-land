export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { registerNodeWorkers } = await import("./instrumentation-node");
    await registerNodeWorkers();
  }
}

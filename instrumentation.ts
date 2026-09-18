/**
 * Next.js instrumentation hook — runs once when the server boots
 * (not at build time). Validates environment configuration early so a
 * missing key is a five-second boot-log diagnosis, not a midnight mystery.
 * See lib/env.ts. Per-feature fail-safe behavior is unchanged.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { validateEnv } = await import("./lib/env");
    validateEnv();
  }
}

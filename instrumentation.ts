/**
 * Next.js instrumentation hook — runs once when the server boots
 * (not at build time). Validates environment configuration early so a
 * missing key is a five-second boot-log diagnosis, not a midnight mystery.
 * See lib/env.ts. Per-feature fail-safe behavior is unchanged.
 *
 * Tracing: @vercel/otel sets up OpenTelemetry (spans show in Vercel →
 * Observability, or any OTLP backend via OTEL_EXPORTER_OTLP_* env vars), and
 * the AI SDK integration adds a span per model call and tool call.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { validateEnv } = await import("./lib/env");
    validateEnv();

    const [{ registerOTel }, { OpenTelemetry }, { registerTelemetry }] = await Promise.all([
      import("@vercel/otel"),
      import("@ai-sdk/otel"),
      import("ai"),
    ]);
    registerOTel({ serviceName: "artispreneur" });
    registerTelemetry(new OpenTelemetry());
  }
}

/**
 * Next.js instrumentation hook — runs once when the server boots
 * (not at build time). Validates environment configuration early so a
 * missing key is a five-second boot-log diagnosis, not a midnight mystery.
 * See lib/env.ts. Per-feature fail-safe behavior is unchanged.
 *
 * Tracing: @vercel/otel sets up OpenTelemetry (spans show in Vercel →
 * Observability, or any OTLP backend via OTEL_EXPORTER_OTLP_* env vars), and
 * the AI SDK integration adds a span per model call and tool call. When
 * LANGFUSE_PUBLIC_KEY and LANGFUSE_SECRET_KEY are set, a Langfuse v4 span
 * processor is added on top ("auto" keeps the existing exporters), sending
 * those AI spans to the configured Langfuse project. BYOK calls stay
 * untraced by design (see app/api/chat/route.ts).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { validateEnv } = await import("./lib/env");
    validateEnv();

    const [{ registerOTel }, { OpenTelemetry }, { registerTelemetry }, { getLangfuseSpanProcessor }] = await Promise.all([
      import("@vercel/otel"),
      import("@ai-sdk/otel"),
      import("ai"),
      import("./lib/observability/langfuse"),
    ]);
    const langfuse = getLangfuseSpanProcessor();
    registerOTel({
      serviceName: "artispreneur",
      ...(langfuse ? { spanProcessors: ["auto" as const, langfuse] } : {}),
    });
    registerTelemetry(new OpenTelemetry());
  }
}

import "server-only";
import { LangfuseSpanProcessor } from "@langfuse/otel";

/**
 * Langfuse v4 tracing (optional LLM observability).
 *
 * One shared LangfuseSpanProcessor so the boot-time OpenTelemetry
 * registration (instrumentation.ts) and the request-time flush (API routes)
 * use the same exporter instance. The processor reads its project keys and
 * base URL from env (LANGFUSE_PUBLIC_KEY, LANGFUSE_SECRET_KEY and optional
 * LANGFUSE_BASE_URL) — never hardcode or commit keys.
 *
 * Off by default: without both keys there is no processor and nothing is
 * exported, so a missing config can never break a request.
 */
let processor: LangfuseSpanProcessor | null = null;

export function isLangfuseConfigured(): boolean {
  return Boolean(process.env.LANGFUSE_PUBLIC_KEY && process.env.LANGFUSE_SECRET_KEY);
}

export function getLangfuseSpanProcessor(): LangfuseSpanProcessor | null {
  if (!processor && isLangfuseConfigured()) {
    processor = new LangfuseSpanProcessor();
  }
  return processor;
}

/** Flush pending spans before a serverless function freezes. Safe no-op when unconfigured. */
export async function flushLangfuse(): Promise<void> {
  try {
    await getLangfuseSpanProcessor()?.forceFlush();
  } catch {
    // Observability must never fail a request.
  }
}

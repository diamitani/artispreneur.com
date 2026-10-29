import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("Langfuse stays optional: no keys means no processor and nothing exported", () => {
  const mod = readFileSync("lib/observability/langfuse.ts", "utf8");
  assert.match(mod, /LANGFUSE_PUBLIC_KEY/);
  assert.match(mod, /LANGFUSE_SECRET_KEY/);
  assert.match(mod, /forceFlush/);
  // Keys come from env only — never hardcode a Langfuse credential.
  assert.doesNotMatch(mod, /sk-lf-[A-Za-z0-9]|pk-lf-[A-Za-z0-9]/);
});

test("boot registration keeps existing exporters and adds Langfuse on top", () => {
  const boot = readFileSync("instrumentation.ts", "utf8");
  assert.match(boot, /registerOTel/);
  // "auto" preserves the Vercel/OTLP default processors alongside Langfuse.
  assert.match(boot, /"auto" as const, langfuse/);
  assert.match(boot, /registerTelemetry\(new OpenTelemetry\(\)\)/);
});

test("chat traces the paid path only, never BYOK or free tier, and always flushes safely", () => {
  const chat = readFileSync("app/api/chat/route.ts", "utf8");
  assert.match(chat, /propagateAttributes\(/);
  assert.match(chat, /userId: user\.id/);
  // The trace wrap skips both BYOK (onOwnKey) and the free daily-allowance
  // pool (isFreeTier): only platform-paid chats are traced. The free-routing
  // sprint (258b9ff9) widened the exclusion from `credential` alone; this
  // test tracks the current invariant, and the BYOK exclusion below is the
  // part that must never regress.
  assert.match(chat, /onOwnKey \|\| isFreeTier\s*\?\s*await streamOnce\(\)\s*:\s*await propagateAttributes/);
  // BYOK prompts, headers and credentials stay out of telemetry by design,
  // and free-pool chats stay out too.
  assert.match(chat, /telemetry: \{ functionId: deskKind, isEnabled: !onOwnKey && !isFreeTier \}/);
  assert.match(chat, /await flushLangfuse\(\);/);
  assert.doesNotMatch(chat, /sk-lf-[A-Za-z0-9]/);
});

test("Langfuse env is validated at boot and documented for setup", () => {
  const env = readFileSync("lib/env.ts", "utf8");
  assert.match(env, /LANGFUSE_PUBLIC_KEY/);
  assert.match(env, /LANGFUSE_SECRET_KEY/);
  const example = readFileSync(".env.example", "utf8");
  assert.match(example, /LANGFUSE_PUBLIC_KEY=/);
  assert.match(example, /LANGFUSE_SECRET_KEY=/);
  assert.match(example, /LANGFUSE_BASE_URL=/);
});

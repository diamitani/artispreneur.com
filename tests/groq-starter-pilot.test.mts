import { test, mock } from "node:test";
import assert from "node:assert/strict";

// free-pool imports "server-only"; stub it for the test runtime.
mock.module("server-only", { namedExports: {}, defaultExport: {} });

const pool = await import("../lib/ai/free-pool");

test("groq starter pilot is the default free-pool route when configured", () => {
  process.env.FREE_POOL_GROQ_API_KEY = "test-groq-pool-key";
  delete process.env.OPENROUTER_API_KEY;
  delete process.env.FREE_POOL_GROQ_MODEL;
  assert.equal(pool.freePoolConfigured(), true);
  const route = pool.getFreePoolRoute("simple" as never);
  assert.equal(route?.provider, "groq-free");
  assert.equal(route?.modelId, "groq/openai/gpt-oss-120b");
  assert.equal(route?.supportsTools, true);
});

test("groq pilot model override is honored", () => {
  process.env.FREE_POOL_GROQ_API_KEY = "test-groq-pool-key";
  process.env.FREE_POOL_GROQ_MODEL = "llama-3.3-70b-versatile";
  const route = pool.getFreePoolRoute("simple" as never);
  assert.equal(route?.modelId, "groq/llama-3.3-70b-versatile");
  delete process.env.FREE_POOL_GROQ_MODEL;
});

test("pool is unconfigured with no groq or openrouter key", () => {
  delete process.env.FREE_POOL_GROQ_API_KEY;
  delete process.env.OPENROUTER_API_KEY;
  assert.equal(pool.freePoolConfigured(), false);
  assert.equal(pool.getFreePoolRoute("simple" as never), null);
});

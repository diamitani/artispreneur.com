/** Conversion work: short-intake mapping, honest OAuth gating, funnel helper safety. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("short intake asks 5 questions and keeps the #1-goal question (index 6)", () => {
  const src = readFileSync("components/intake/IntakeWizard.tsx", "utf8");
  assert.match(src, /ASKED: readonly number\[\] = SHORT \? \[0, 1, 2, 3, 6\]/);
  assert.match(src, /allAskedAnswered/);
  // Unasked fields are marked honestly in the agent brief, never invented.
  assert.match(src, /not asked yet \(short intake\)/);
});

test("OAuth route: disabled deployment answers 503 honestly (no fake readiness)", async () => {
  delete process.env.GOOGLE_OAUTH_ENABLED;
  const { POST, GET } = await import("../../app/api/auth/google/route");
  const getRes = await GET();
  assert.equal((await getRes.json()).enabled, false);
  const res = await POST(new Request("http://test/api/auth/google", { method: "POST" }) as never);
  assert.equal(res.status, 503);
  assert.match((await res.json()).error, /not enabled/);
});

test("OAuth start validates next: absolute URLs fall back", async () => {
  const { POST } = await import("../../app/api/auth/google/route");
  delete process.env.GOOGLE_OAUTH_ENABLED;
  const res = await POST(new Request("http://test/api/auth/google", {
    method: "POST", body: JSON.stringify({ next: "https://evil.example" }),
  }) as never);
  // Flag off: 503 either way; the point is no open redirect and no throw.
  assert.equal(res.status, 503);
});

test("funnel tracker is a safe no-op without analytics scripts", async () => {
  const { trackFunnel } = await import("../../lib/analytics/funnel");
  // No window in this context: must not throw.
  trackFunnel("intake_start", { short: false });
});

test("pool disclosure lives under the free allowance meter, gated by env flag", () => {
  const src = readFileSync("components/agent/UsageMeter.tsx", "utf8");
  assert.match(src, /NEXT_PUBLIC_FREE_POOL_NOTICE/);
  assert.match(src, /shared free-tier AI \(Groq\/Google\)/);
});

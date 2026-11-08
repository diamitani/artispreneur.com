/** lib/studio/session.ts — the token artispreneur.com signs for Agent Studio. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { signStudioToken, STUDIO_TIERS, verifyStudioToken } from "../lib/studio/session";

const SECRET = "test-secret-0123456789abcdef0123456789abcdef";
const SUB = "3f0c9a52-6d8e-4a39-9a51-6b8f1f1d2c10";
const exp = () => Math.floor(Date.now() / 1000) + 600;

test("only paid tiers can open Agent Studio", () => {
  assert.deepEqual([...STUDIO_TIERS], ["all_access", "pro", "label"]);
});

test("a signed token verifies; a free-tier or forged one does not", async () => {
  const ok = await verifyStudioToken(await signStudioToken({ sub: SUB, tier: "all_access", exp: exp() }, SECRET), SECRET);
  assert.equal(ok.ok, true);
  const free = await verifyStudioToken(await signStudioToken({ sub: SUB, tier: "free" as never, exp: exp() }, SECRET), SECRET);
  assert.equal(free.ok, false);
  const other = await verifyStudioToken(await signStudioToken({ sub: SUB, tier: "pro", exp: exp() }, "x".repeat(40)), SECRET);
  assert.equal(other.ok, false);
});

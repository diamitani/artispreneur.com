import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CREDIT_PACKS,
  MARGIN,
  PLAN_MONTHLY_CREDITS,
  creditsForCost,
  creditsToUsd,
  freePoolDailyCredits,
  getCreditPack,
  planMonth,
} from "../lib/credits/pricing";

test("runs are charged real gateway cost at the margin, rounded up, never free", () => {
  assert.equal(MARGIN, 1.3, "model cost plus a 30% markup");
  assert.equal(creditsForCost(0), 0);
  assert.equal(creditsForCost(-1), 0);
  assert.equal(creditsForCost(Number.NaN), 0);
  assert.equal(creditsForCost(0.000001), 1);
  assert.equal(creditsForCost(0.01), 2);
  assert.equal(creditsForCost(0.1), 13);
  assert.equal(creditsForCost(0.0034), 1);
});

test("approved packs have no bonus and margin excludes processing fees", () => {
  for (const pack of CREDIT_PACKS) {
    const realCostOfCredits = pack.credits * 0.01 / MARGIN;
    const afterStripe = pack.priceCents / 100 - (pack.priceCents / 100 * 0.029 + 0.3);
    assert.equal(pack.credits, pack.priceCents);
    assert.ok(afterStripe < pack.priceCents / 100);
    assert.ok(Math.abs(realCostOfCredits / (pack.priceCents / 100) - 1 / 1.3) < 1e-9);
  }
  assert.equal(getCreditPack("pack-20")?.credits, 2000);
  assert.equal(getCreditPack("pack-999"), undefined);
});

test("plan grants and helpers", () => {
  assert.equal(PLAN_MONTHLY_CREDITS.free, 0);
  assert.equal(PLAN_MONTHLY_CREDITS.all_access, 0, "All-Access is platform upkeep: AI is BYOK or paid credits, not bundled");
  assert.equal(creditsToUsd(2100), 21);
  assert.equal(planMonth(new Date("2026-10-17T23:00:00Z")), "2026-10");
  assert.equal(freePoolDailyCredits({}), 3000);
  assert.equal(freePoolDailyCredits({ ARTISPRENEUR_FREE_POOL_DAILY_CREDITS: "500" }), 500);
  assert.equal(freePoolDailyCredits({ ARTISPRENEUR_FREE_POOL_DAILY_CREDITS: "-5" }), 3000);
});

test("credit packs are granted before webhook dedupe, only when paid, idempotent per session", () => {
  const hook = readFileSync("app/api/billing/webhook/route.ts", "utf8");
  const grant = hook.indexOf("grantCreditPack(");
  assert.ok(grant > 0, "webhook grants credit packs");
  assert.ok(grant < hook.indexOf('.from("stripe_events")'), "grant happens before the stripe_events dedupe");
  assert.match(hook, /payment_status !== "paid"/);
  const server = readFileSync("lib/credits/server.ts", "utf8");
  assert.match(server, /p_reason: "purchase", p_ref: sessionId/);
});

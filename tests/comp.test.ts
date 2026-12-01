import test from "node:test";
import assert from "node:assert/strict";
import {
  COMP_ACCOUNTS,
  compAccountFor,
  compModelId,
  resolveCompModelId,
  crossedCompAlert,
  buildCompReportText,
} from "../lib/comp";

test("compAccountFor matches the first customer, case- and space-insensitive", () => {
  assert.equal(compAccountFor("itswho401@gmail.com")?.ref, "comp-first-customer-2026-11-25");
  assert.equal(compAccountFor("  ItsWho401@Gmail.com ")?.grantUsd, 20);
  assert.equal(compAccountFor("someone@else.com"), undefined);
  assert.equal(compAccountFor(undefined), undefined);
  assert.equal(compAccountFor(null), undefined);
});

test("the comp list holds exactly the first customer at $20", () => {
  assert.equal(COMP_ACCOUNTS.length, 1);
  assert.equal(COMP_ACCOUNTS[0].grantUsd, 20);
});

test("compModelId defaults to the verified low-cost gateway model and honors env", () => {
  assert.equal(compModelId({}), "google/gemini-3.8-flash");
  assert.equal(compModelId({ ARTISPRENEUR_COMP_MODEL: "  qwen/qwen3-32b " }), "qwen/qwen3-32b");
});

test("crossedCompAlert fires once per mark, highest mark wins", () => {
  // Below 80%: nothing.
  assert.equal(crossedCompAlert(0, 15.99, 20), null);
  // Crossing 80% warns.
  assert.deepEqual(crossedCompAlert(15, 16.01, 20), { kind: "warning", atUsd: 16 });
  // Warning already sent: no repeat.
  assert.equal(crossedCompAlert(16.01, 19.5, 20), null);
  // Crossing 100% reports exhausted, even if the turn also passed 80%.
  assert.deepEqual(crossedCompAlert(15, 20.01, 20), { kind: "exhausted", atUsd: 20 });
  // Overage every $10 past the grant.
  assert.deepEqual(crossedCompAlert(20.01, 30.01, 20), { kind: "overage", atUsd: 30 });
  assert.deepEqual(crossedCompAlert(31, 41, 20), { kind: "overage", atUsd: 40 });
  // No movement, no alert.
  assert.equal(crossedCompAlert(25, 25, 20), null);
});

test("daily report text covers spend, remaining, overage and the process", () => {
  const text = buildCompReportText(
    [
      {
        email: "itswho401@gmail.com",
        label: "First customer comp",
        grantUsd: 20,
        totalUsd: 21.5,
        yesterdayUsd: 1.5,
        models: ["google/gemini-3.8-flash"],
      },
    ],
    "2026-11-26",
  );
  assert.match(text, /2026-11-26/);
  assert.match(text, /itswho401@gmail\.com/);
  assert.match(text, /Total: \$21\.5000 of \$20\.00/);
  assert.match(text, /Overage billed to the platform so far: \$1\.5000/);
  assert.match(text, /google\/gemini-3\.8-flash/);
  assert.match(text, /automatic email at 80%/);
  const clean = buildCompReportText(
    [{ email: "a@b.co", label: "L", grantUsd: 20, totalUsd: 3, yesterdayUsd: 0.5, models: [] }],
    "2026-11-26",
  );
  assert.match(clean, /Remaining on grant: \$17\.0000/);
  assert.match(clean, /no usage yet/);
});

test("resolveCompModelId: comp accounts keep their own pick, fall back to the comp model", () => {
  const comp = compAccountFor("itswho401@gmail.com");
  assert.ok(comp);
  // An explicit picker selection wins for comp accounts.
  assert.equal(resolveCompModelId(comp, "anthropic/claude-sonnet-4.5", {}), "anthropic/claude-sonnet-4.5");
  // Auto / no selection falls back to the pinned comp model.
  assert.equal(resolveCompModelId(comp, undefined, {}), "google/gemini-3.8-flash");
  assert.equal(resolveCompModelId(comp, null, {}), "google/gemini-3.8-flash");
  // Fallback honors ARTISPRENEUR_COMP_MODEL.
  assert.equal(resolveCompModelId(comp, undefined, { ARTISPRENEUR_COMP_MODEL: "qwen/qwen3-32b" }), "qwen/qwen3-32b");
});

test("resolveCompModelId: non-comp accounts get no override", () => {
  assert.equal(resolveCompModelId(undefined, "anthropic/claude-sonnet-4.5", {}), null);
  assert.equal(resolveCompModelId(undefined, undefined, {}), null);
});

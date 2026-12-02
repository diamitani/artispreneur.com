import test from "node:test";
import assert from "node:assert/strict";
import { ATTORNEY_NOTICE, CONTRACT_STEPS, RISK_RULES, contractStepIndex, reviewContractText } from "../lib/contracts/review";
import { getLibraryContract, listContracts } from "../lib/contracts/library";

const ids = (t: string) => reviewContractText(t).flags.map((f) => f.id);

test("red flags from the Contract Agent's review engine are caught", () => {
  const r = reviewContractText(
    "Artist hereby irrevocably assigns all right, title and interest in the Masters to Label in perpetuity throughout the universe.",
  );
  assert.ok(ids("in perpetuity").includes("perpetuity"));
  for (const id of ["perpetuity", "assignment", "worldwide"]) assert.ok(r.flags.some((f) => f.id === id), id);
  assert.equal(r.overall, "red");
  assert.ok(r.attorneyRecommended);
});

test("non-exclusive is not exclusivity, and 'in advance' is not an advance", () => {
  assert.ok(!ids("This is a non-exclusive license.").includes("exclusive"));
  assert.ok(!ids("This is a non exclusive license.").includes("exclusive"));
  assert.ok(!ids("A nonexclusive grant.").includes("exclusive"));
  assert.ok(ids("Artist grants Label the exclusive right to distribute.").includes("exclusive"));
  assert.ok(ids("Artist shall record exclusively for Label.").includes("exclusive"));
  assert.ok(!ids("Give 48 hours notice in advance.").includes("recoup"));
  assert.ok(ids("Label will pay an advance of $5,000, recoupable from royalties.").includes("recoup"));
  assert.ok(!ids("Minor changes to the set list are allowed.").includes("minor"));
  assert.ok(ids("If the Artist is a minor, a parent or guardian must sign.").includes("minor"));
});

test("overall risk follows the Contract Agent rule", () => {
  assert.equal(reviewContractText("").overall, "green");
  assert.equal(reviewContractText("").words, 0);
  assert.equal(reviewContractText("This agreement is governed by the laws of Georgia. Severability applies.").overall, "green");
  assert.equal(reviewContractText("Producer shall indemnify and hold harmless the Artist.").overall, "yellow");
  assert.equal(reviewContractText("A personal guarantee is required.").overall, "yellow");
  assert.equal(reviewContractText("A personal guarantee is required, granted in perpetuity.").overall, "red");
});

test("flags carry an excerpt and a count, and the scan is deterministic", () => {
  const text = "Section 4. Exclusive. Section 9. Exclusive again.";
  const a = reviewContractText(text);
  const b = reviewContractText(text);
  assert.deepEqual(a, b);
  const f = a.flags.find((x) => x.id === "exclusive")!;
  assert.equal(f.count, 2);
  assert.match(f.excerpt, /Exclusive/);
});

test("every rule explains why and what to ask for, and ids are unique", () => {
  assert.equal(new Set(RISK_RULES.map((r) => r.id)).size, RISK_RULES.length);
  for (const r of RISK_RULES) {
    assert.ok(r.why.length > 10 && r.ask.length > 5, r.id);
    assert.ok(!/guarantee(d)? (to be )?enforceable|not legal|illegal/i.test(r.why), `${r.id} must not give a legal verdict`);
  }
  assert.match(ATTORNEY_NOTICE, /not legal advice/);
  assert.match(ATTORNEY_NOTICE, /attorney/);
});

test("the scan runs over every template in the library without throwing", () => {
  for (const card of listContracts()) {
    const t = getLibraryContract(card.id)!;
    const r = reviewContractText(t.template);
    assert.ok(["red", "yellow", "green"].includes(r.overall));
    assert.ok(r.words > 50, `${card.id} should have real text`);
  }
});

test("the contract steps match the statuses, in order", () => {
  assert.deepEqual(CONTRACT_STEPS.map((s) => s.status), ["draft", "final", "sent", "signed"]);
  assert.equal(contractStepIndex("sent"), 2);
  assert.equal(contractStepIndex("archived"), -1);
});

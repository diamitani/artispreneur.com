import test from "node:test";
import assert from "node:assert/strict";
import { CONTRACT_COUNT, getLibraryContract, listContracts, CONTRACT_SUMMARIES } from "../lib/contracts/library";
import {
  asBusinessIdentity,
  buildContractDocument,
  defaultSide,
  defaultTerms,
  emptyIdentity,
  identityWithRecordDefaults,
  type DraftInput,
} from "../lib/contracts/prefill";

function input(over: Partial<DraftInput> = {}): DraftInput {
  const you = { ...emptyIdentity(), legalName: "Jordan Lee", stageName: "J. Lee", state: "Georgia", country: "United States", email: "j@example.com" };
  return {
    yourSide: 0,
    you,
    counterparty: { name: "Sam Beats", company: "", email: "", address: "" },
    terms: { ...defaultTerms(you, new Date("2026-10-06T00:00:00Z")), governingState: "Georgia", workTitle: "Night Drive" },
    answers: [],
    splits: [],
    ...over,
  };
}

test("library: all 30 contracts imported, each with a summary and two parties", () => {
  assert.equal(CONTRACT_COUNT, 30);
  const cards = listContracts();
  assert.equal(cards.length, 30);
  for (const c of cards) {
    assert.ok(CONTRACT_SUMMARIES[c.id], `missing summary for ${c.id}`);
    assert.ok(c.parties.length >= 2, `${c.id} needs two parties`);
    assert.ok(!("template" in c), "cards must not carry template text");
  }
});

test("identity: unknown input is coerced safely and record fills gaps", () => {
  const id = asBusinessIdentity({ legalName: "  A  ", ipi: 42, junk: "x" });
  assert.equal(id.legalName, "A");
  assert.equal(id.ipi, "");
  assert.equal((id as Record<string, string>).junk, undefined);
  const filled = identityWithRecordDefaults(id, { artistName: "Stage", city: "Atlanta", email: "e@x.com" });
  assert.equal(filled.stageName, "Stage");
  assert.equal(filled.city, "Atlanta");
  assert.equal(filled.email, "e@x.com");
  assert.equal(filled.country, "United States");
});

test("prefill: beat license fills producer and artist by role, state and effective date", () => {
  const c = getLibraryContract("non-exclusive-beat-license-agreement")!;
  const side = defaultSide(c.parties);
  assert.equal(c.parties[side], "Artist");
  const out = buildContractDocument(c, input({ yourSide: side }));
  assert.match(out.markdown, /by and between Sam Beats \("Producer"\) and\s+Jordan Lee \("Artist"\)/);
  assert.match(out.markdown, /"Night Drive" \(the "Beat"\)/);
  assert.match(out.markdown, /October 6, 2026/);
  assert.ok(!out.markdown.includes("[ARTIST NAME]"));
  assert.ok(out.filledTokens >= 4);
  assert.match(out.markdown, /not legal advice/);
});

test("prefill: split sheet carries catalog splits and warns when they don't total 100%", () => {
  const c = getLibraryContract("split-sheet")!;
  const ok = buildContractDocument(
    c,
    input({
      splits: [
        { name: "Jordan Lee", role: "Writer", publishingPct: 60, masterPct: 0, pro: "BMI", ipi: "123" },
        { name: "Sam Beats", role: "Producer", publishingPct: 40, masterPct: 0, pro: "", ipi: "" },
      ],
    }),
  );
  assert.match(ok.markdown, /Schedule A: Ownership Splits for "Night Drive"/);
  assert.match(ok.markdown, /\| Jordan Lee \| Writer \| 60\.00% \| BMI · 123 \|/);
  assert.deepEqual(ok.warnings, []);

  const bad = buildContractDocument(c, input({ splits: [{ name: "A", role: "Writer", publishingPct: 70, masterPct: 0, pro: "", ipi: "" }] }));
  assert.ok(bad.warnings.some((w) => w.includes("70.00%")));
});

test("prefill: deal answers go into a schedule; pipes can't break the cover table", () => {
  const c = getLibraryContract("artist-management-agreement")!;
  const out = buildContractDocument(
    c,
    input({ counterparty: { name: "Pat | Mgmt", company: "Top Co", email: "", address: "" }, answers: ["", "20% of gross"] }),
  );
  assert.match(out.markdown, /Schedule A: Deal Details/);
  assert.match(out.markdown, /20% of gross/);
  assert.match(out.markdown, /\| Name \| Pat \/ Mgmt \|/);
});

test("prefill: missing names and state produce warnings, not crashes", () => {
  const c = getLibraryContract("nda-non-circumvention-agreement")!;
  const out = buildContractDocument(c, {
    yourSide: 0,
    you: emptyIdentity(),
    counterparty: { name: "", company: "", email: "", address: "" },
    terms: { effectiveDate: "", governingState: "", workTitle: "", isrc: "", fee: "", term: "" },
    answers: [],
    splits: [],
  });
  assert.equal(out.warnings.length, 3);
  assert.ok(out.openBlanks > 0);
});

test("copy: home sections pluralize, take counts from code, and invent no numbers", async () => {
  const { HOME_CONTRACTS, APP_HOME_CONTRACTS } = await import("../lib/contracts/copy");
  assert.match(HOME_CONTRACTS.subhead(CONTRACT_COUNT), new RegExp(`${CONTRACT_COUNT} agreements`));
  assert.equal(HOME_CONTRACTS.secondaryCta(CONTRACT_COUNT), `Browse all ${CONTRACT_COUNT} templates`);
  assert.equal(HOME_CONTRACTS.benefits.length, 4);
  for (const r of HOME_CONTRACTS.mock.rows) assert.ok(!/\d/.test(r.label + r.source), `mock row "${r.label}" must not contain numbers`);
  assert.match(HOME_CONTRACTS.disclaimer, /not legal advice/);
  assert.equal(APP_HOME_CONTRACTS.summary(1), "1 contract in your Vault");
  assert.equal(APP_HOME_CONTRACTS.summary(3), "3 contracts in your Vault");
  assert.match(APP_HOME_CONTRACTS.nudge(1), /1 song in your catalog/);
  assert.match(APP_HOME_CONTRACTS.nudge(4), /4 songs in your catalog/);
});

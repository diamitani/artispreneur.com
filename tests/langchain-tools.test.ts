/**
 * agents/langchain/tools.ts must follow product rule #1: no mock data.
 * Every tool returns real data (directory), real computation on the
 * caller's input (split sheet), or an honest not_available result —
 * never fixed fixture names, invented counts, or fake "executed" states.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  ALL_LANGCHAIN_TOOLS,
  createDirectorySearchTool,
  splitSheetCalculatorTool,
} from "../agents/langchain/tools";
import { fakeSupabase } from "./helpers/fake-supabase";

/** Strings the old mock implementation returned regardless of input. */
const FIXTURE_STRINGS = [
  "Subterranean",
  "Schubas Tavern",
  "Fresh Finds",
  "Late Nights",
  "Jay Rivers",
  "US-AP1-26-00104",
  "41810",
  "41,810",
  "E minor",
  "Sync-Ready",
  "composio_connected",
  "firecrawl_scraped",
  "selenium_browser_opened",
  "canva_design_generated",
  "Handoff complete",
  "/api/documents/download",
];

function assertNoFixtures(output: string, label: string) {
  for (const s of FIXTURE_STRINGS) {
    assert.ok(!output.includes(s), `${label} returned fixture string "${s}": ${output}`);
  }
}

/** Plausible inputs for every registered tool. */
const SAMPLE_INPUTS: Record<string, Record<string, unknown>> = {
  directory_search: { query: "R&B venues", category: "venue", limit: 3 },
  create_document: { title: "Bio draft", type: "bio", content: "# Bio\n\nDraft text." },
  split_sheet_calculator: {
    collaborators: [
      { name: "Writer A", role: "writer", percentage: 50 },
      { name: "Writer B", role: "producer", percentage: 50 },
    ],
  },
  catalog_lookup: { title: "Any Title", isrc: "QZ-XXX-26-00001" },
  delegate_sub_agent: { subAgentId: "booking-manager", task: "Find rooms" },
  composio_integration: { integration: "spotify", action: "get_artist" },
  firecrawl_scrape: { url: "https://example.com", extract: "content" },
  selenium_browser: { command: "open", url: "https://example.com" },
  canva_design: { template: "epk_one_sheet" },
};

test("source file contains no hardcoded fixture names or counts", () => {
  const src = readFileSync(path.join(__dirname, "..", "agents", "langchain", "tools.ts"), "utf8");
  for (const s of FIXTURE_STRINGS) {
    assert.ok(!src.includes(s), `tools.ts still contains fixture string "${s}"`);
  }
});

test("every registered tool has sample input and returns no fixture data", async () => {
  // Make sure the default directory client sees no database (no network in tests).
  delete process.env.SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;

  for (const t of ALL_LANGCHAIN_TOOLS) {
    const input = SAMPLE_INPUTS[t.name];
    assert.ok(input, `no sample input for tool ${t.name}; add one so it is covered`);
    const out = String(await (t as any).invoke(input));
    assertNoFixtures(out, t.name);
    const parsed = JSON.parse(out);
    if (t.name !== "split_sheet_calculator") {
      assert.equal(parsed.status, "not_available", `${t.name} should say it is not available here`);
      assert.ok(typeof parsed.reason === "string" && parsed.reason.length > 0, `${t.name} must explain why`);
    }
  }
});

test("directory_search with no database returns not_available, not sample listings", async () => {
  const t = createDirectorySearchTool(() => null);
  const parsed = JSON.parse(String(await t.invoke({ query: "Chicago venues" })));
  assert.equal(parsed.status, "not_available");
  assert.equal(parsed.results, undefined);
  assert.equal(parsed.totalMatches, undefined);
});

test("directory_search returns only real rows from the public directory view", async () => {
  const db = fakeSupabase({
    directory_listings_public: [
      { id: "1", name: "Real Room One", category: "Venues", city: "Austin", state: "TX", url: "https://one.test", description: "A room", verified: true, genre: [] },
      { id: "2", name: "Real Room Two", category: "Venues", city: "Denver", state: "CO", url: null, description: null, verified: false, genre: [] },
    ],
    // The contacts table must never be read by this tool (no user, fail closed).
    directory_listings: [
      { id: "x", name: "Private Contact Row", category: "Venues", state: "TX", contact_email: "secret@example.com" },
    ],
  });
  const t = createDirectorySearchTool(() => db.client);
  const out = String(await t.invoke({ query: "room", category: "venue", limit: 5 }));
  assertNoFixtures(out, "directory_search");
  assert.ok(!out.includes("secret@example.com"), "public tier must not return contact emails");
  assert.ok(!out.includes("Private Contact Row"), "must read the public view, not the contacts table");

  const parsed = JSON.parse(out);
  assert.equal(parsed.status, "success");
  assert.equal(parsed.tier, "public");
  const names: string[] = parsed.results.map((r: { name: string }) => r.name);
  assert.ok(names.length > 0 && names.length <= 5);
  for (const n of names) assert.ok(["Real Room One", "Real Room Two"].includes(n), `unexpected listing ${n}`);
  assert.equal(typeof parsed.totalMatches, "number");
  for (const r of parsed.results) {
    assert.equal(r.contact_email, undefined);
    assert.equal(r.contact_phone, undefined);
  }
});

test("directory_search reports an empty result honestly", async () => {
  const db = fakeSupabase({ directory_listings_public: [] });
  const t = createDirectorySearchTool(() => db.client);
  const parsed = JSON.parse(String(await t.invoke({ query: "nothing here" })));
  assert.equal(parsed.status, "no_matches");
  assert.deepEqual(parsed.results, []);
  assert.equal(parsed.totalMatches, 0);
});

test("directory_search reports a database failure instead of inventing results", async () => {
  const db = fakeSupabase({}, ["directory_listings_public"]);
  const t = createDirectorySearchTool(() => db.client);
  const parsed = JSON.parse(String(await t.invoke({ query: "venues" })));
  assert.equal(parsed.status, "not_available");
  assert.match(parsed.reason, /query failed/);
});

test("split_sheet_calculator computes from the caller's input", async () => {
  const ok = JSON.parse(String(await splitSheetCalculatorTool.invoke(SAMPLE_INPUTS.split_sheet_calculator as any)));
  assert.equal(ok.status, "valid");
  assert.equal(ok.sumPercentage, 100);
  const bad = JSON.parse(
    String(
      await splitSheetCalculatorTool.invoke({
        collaborators: [{ name: "A", role: "writer", percentage: 60 }],
      } as any),
    ),
  );
  assert.equal(bad.status, "unbalanced");
  assert.equal(bad.sumPercentage, 60);
});

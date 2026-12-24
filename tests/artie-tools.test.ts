/**
 * Artie's read-only skill tools (lib/artie/tools.ts): the directory search a
 * skill runs before drafting. The draft may only name listings these return,
 * and contacts follow the artist's directory unlock.
 */
import test from "node:test";
import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import { directoryQueryFromMessage, runSkillTools, isArtieReadTool } from "../lib/artie/tools";
import type { DirectoryQuery } from "../lib/directory";

const sb = {} as SupabaseClient;

test("directoryQueryFromMessage reads category, state and city without a model", () => {
  assert.deepEqual(directoryQueryFromMessage("Find venues in Chicago, IL for my hip hop show"),
    { limit: 15, category: "Venues", state: "IL", q: "Chicago" });
  assert.deepEqual(directoryQueryFromMessage("I need college radio stations in Texas"),
    { limit: 15, category: "Radio", state: "TX" });
  assert.deepEqual(directoryQueryFromMessage("show me playlist curators for lo-fi"),
    { limit: 15, category: "Playlists" }, "'show me' is not a venue request");
  assert.deepEqual(directoryQueryFromMessage("music blogs near New Orleans"),
    { limit: 15, category: "Music Blogs", q: "New Orleans" });
  assert.equal(directoryQueryFromMessage("podcasts in California").q, undefined, "a state name is a state, not a place word");
  assert.equal(directoryQueryFromMessage("podcasts in California").state, "CA");
});

function fakeSearch(pages: Array<{ results: Record<string, unknown>[]; total: number }>) {
  const calls: Array<{ query: DirectoryQuery; authed: boolean }> = [];
  const search = (async (_sb: SupabaseClient, query: DirectoryQuery, opts: { authed: boolean }) => {
    calls.push({ query, authed: opts.authed });
    return pages.shift() ?? { results: [], total: 0 };
  }) as never;
  return { search, calls };
}

const row = { name: "The Empty Bottle", category: "Venues", city: "Chicago", state: "IL", url: "https://emptybottle.com", verified: false, verification_status: "unchecked", contact_email: "booking@example.com" };

test("search_directory hands real listings to the draft and withholds contacts without the unlock", async () => {
  const { search, calls } = fakeSearch([{ results: [row], total: 1 }]);
  const [r] = await runSkillTools(sb, "u1", ["search_directory"], "venues in Chicago, IL", { search, unlock: async () => false });
  assert.equal(calls[0].authed, false);
  assert.match(r.facts, /The Empty Bottle \| Venues \| Chicago, IL \| https:\/\/emptybottle\.com/);
  assert.doesNotMatch(r.facts, /booking@example\.com/, "no email without the unlock");
  assert.match(r.facts, /Use ONLY these listings/);
  assert.match(r.facts, /unverified/);
  assert.match(r.detail, /contacts withheld/);
});

test("search_directory includes contacts with the unlock, and widens once when a city has no rows", async () => {
  const { search, calls } = fakeSearch([{ results: [], total: 0 }, { results: [row], total: 40 }]);
  const [r] = await runSkillTools(sb, "u1", ["search_directory"], "venues in Smallville, IL", { search, unlock: async () => true });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].query.q, "Smallville");
  assert.equal(calls[1].query.q, undefined, "second search drops the place word");
  assert.equal(calls[1].authed, true);
  assert.match(r.facts, /email booking@example\.com/);
  assert.match(r.facts, /No listings matched "Smallville"/);
});

test("no results is said plainly; unknown or write tools never run", async () => {
  const { search } = fakeSearch([{ results: [], total: 0 }]);
  const [r] = await runSkillTools(sb, "u1", ["search_directory"], "radio stations", { search, unlock: async () => false });
  assert.match(r.facts, /No listings matched\. Say so plainly/);
  assert.deepEqual(await runSkillTools(sb, "u1", ["send_email", "update_profile"], "x", { search, unlock: async () => false }), []);
  assert.deepEqual(await runSkillTools(sb, "u1", undefined, "x"), []);
  assert.equal(isArtieReadTool("search_directory"), true);
  assert.equal(isArtieReadTool("send_email"), false);
});

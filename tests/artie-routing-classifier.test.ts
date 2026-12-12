import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  listenAndPlan,
  parseSkillClassification,
  type SkillClassification,
} from "../lib/artie/path";

// Chainable Supabase stub: artist_memory empty, agent_skills carries two
// skills whose keyword overlap reproduces the playlist/release misroute.
function stubSb() {
  const skills = [
    { id: "1", slug: "release-music-with-dsp", name: "Release plan", description: "Rollout plan and drop-week checklist.", spec: { keywords: ["track", "release"] }, enabled: true },
    { id: "2", slug: "playlist-outreach", name: "Playlist Curator Pitching", description: "Short pitches matched to playlist curators in your genre.", spec: { keywords: ["playlist"] }, enabled: true },
  ];
  const chain = (data: unknown) => {
    const c: Record<string, unknown> = {};
    for (const m of ["select", "eq", "order", "limit"]) c[m] = () => chain(data);
    c.then = (res: (v: { data: unknown }) => void) => res({ data });
    return c;
  };
  return {
    from: (t: string) => (t === "artist_memory" ? chain([]) : chain(skills)),
  } as never;
}

const MSG = "Research 5 country playlist curators with real submission links, then create a tracking sheet document and save it to my files. Do both steps without stopping.";

test("parseSkillClassification: strict JSON, registry-checked slug, multi flag", () => {
  const valid = new Set(["playlist-outreach", "release-music-with-dsp"]);
  assert.deepEqual(parseSkillClassification('{"skill":"playlist-outreach","multi":true}', valid), { slug: "playlist-outreach", multi: true });
  assert.deepEqual(parseSkillClassification('{"skill":null,"multi":false}', valid), { slug: null, multi: false });
  assert.deepEqual(parseSkillClassification('{"skill":"not-a-skill","multi":false}', valid), { slug: null, multi: false }, "unknown slugs never pass");
  assert.equal(parseSkillClassification("no json here", valid), null);
  assert.equal(parseSkillClassification('{"skill":"playlist-outreach"}', valid)?.multi, false);
});

test("classifier pick wins over the keyword near-miss (the playlist/release hijack)", async () => {
  // Keyword order matches Release plan first on the substring "track"; the
  // classifier routes by meaning instead.
  const classify = async (): Promise<SkillClassification> => ({ slug: "playlist-outreach", multi: true });
  const planned = await listenAndPlan(stubSb(), "u1", MSG, undefined, classify);
  assert.equal(planned.skill?.slug, "playlist-outreach");
  assert.equal(planned.multi, true, "multi-step/tool requests must be flagged for the agent loop");
});

test("keyword fallback runs when the classifier is unavailable or throws", async () => {
  const boom = async (): Promise<SkillClassification | null> => { throw new Error("model down"); };
  const planned = await listenAndPlan(stubSb(), "u1", "make me a release plan for my track", undefined, boom);
  assert.equal(planned.skill?.slug, "release-music-with-dsp", "keywords still route when the model is down");
  assert.equal(planned.multi, false);
});

test("classifier null-result (no fit, single step) still keyword-matches", async () => {
  const none = async (): Promise<SkillClassification> => ({ slug: null, multi: false });
  const planned = await listenAndPlan(stubSb(), "u1", "playlist pitching help", undefined, none);
  assert.equal(planned.skill?.slug, "playlist-outreach");
});

test("route falls multi-step requests through to the agent loop, and the classifier never touches the paid gateway", async () => {
  const route = readFileSync("app/api/artie/run/route.ts", "utf8");
  assert.match(route, /planned\.multi/);
  assert.match(route, /multi_step_routed_to_chat/);
  assert.match(route, /status: 404/, "the adapter already falls through on 404");
  const path = readFileSync("lib/artie/path.ts", "utf8");
  const fnStart = path.indexOf("export async function classifySkillFreeChain");
  const fnEnd = path.indexOf("export interface PathStep");
  const classifier = path.slice(fnStart, fnEnd);
  assert.doesNotMatch(classifier, /paidModel|AI_GATEWAY/, "classifier is free-chain only: no spend");
  assert.match(classifier, /AbortSignal\.timeout/, "classifier must not hang the reply path");
});

test("classifier down + multi-step message: never the keyword misroute, goes to the loop", async () => {
  const boom = async (): Promise<SkillClassification | null> => { throw new Error("pool down"); };
  const planned = await listenAndPlan(stubSb(), "u1", MSG, undefined, boom);
  assert.equal(planned.skill, null, "no keyword hijack on multi-step messages");
  assert.equal(planned.multi, true);
});

test("classifier down + simple single-skill message: keyword routing still serves it", async () => {
  const boom = async (): Promise<SkillClassification | null> => { throw new Error("pool down"); };
  const planned = await listenAndPlan(stubSb(), "u1", "make me a release plan for my track", undefined, boom);
  assert.equal(planned.skill?.slug, "release-music-with-dsp");
  assert.equal(planned.multi, false);
});

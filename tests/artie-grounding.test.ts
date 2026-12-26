import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildRoadmap, customStepsFromTasks, formatRoadmapForSystem } from "../lib/roadmap";
import { buildAccountContext, isSeparateArtistCase } from "../lib/agent/account-context";
import { SYSTEM_PROMPT } from "../lib/agent/system-prompt";
import type { IntakeProfile } from "../lib/intake";

// The audit's test user: Pop, Chicago, profile done, nothing else yet.
const facts = { einDone: true, hasProfile: true, trackCount: 0, contractCount: 0, epkCount: 0, hasReadyEpk: false, hasStripeConnect: false };
const profile: IntakeProfile = {
  artistName: "Test Artist", genre: "Pop", city: "Chicago", careerStage: "Emerging", proStatus: "Not registered",
  epkStatus: "No EPK", primaryGoal: "Release a debut single", bottleneck: "Marketing", dayToDayManager: "",
  priorityAreas: "", currentTools: "", artistType: "", completedAt: "2026-10-01T00:00:00Z", version: 1,
};

test("roadmap: 6 steps, EIN and profile done, next is the first master track", () => {
  const r = buildRoadmap(facts);
  assert.equal(r.total, 6);
  assert.equal(r.doneCount, 2);
  assert.equal(r.next?.n, 3);
  assert.equal(r.next?.title, "Upload your first Master Track to the Vault");
  assert.equal(r.next?.href, "/app/catalog/upload");
});

test("roadmap steps complete only from real records, including Stripe payouts", () => {
  const r = buildRoadmap({ ...facts, trackCount: 1, audioTrackCount: 1, contractCount: 2, epkCount: 1, hasReadyEpk: true, hasStripeConnect: true });
  assert.equal(r.doneCount, 6);
  assert.equal(r.next, null);
  assert.equal(buildRoadmap({ ...facts, epkCount: 1, hasReadyEpk: false }).steps[4].done, false, "a draft EPK isn't done");
});

test("added steps come only from project tasks with the step- prefix, sanitized", () => {
  const custom = customStepsFromTasks([
    { id: "step-1", title: "Book a Chicago show", description: "", status: "todo", due: "2026-11-01" },
    { id: "task-7", title: "Project task, not a roadmap step", status: "todo" },
    { id: "step-2", title: "Bad status", status: "weird", due: "next week" },
    null, "x",
  ]);
  assert.deepEqual(custom.map((c) => c.id), ["step-1", "step-2"]);
  assert.equal(custom[1].status, "todo");
  assert.equal(custom[1].due, undefined);
  assert.deepEqual(customStepsFromTasks("nope"), []);
});

test("the model sees the real roadmap, the profile, today's date and the grounding rule", () => {
  const ctx = buildAccountContext({ today: new Date("2026-10-19T12:00:00Z"), planName: "Free", profile, roadmap: buildRoadmap(facts) });
  assert.match(ctx, /Never invent the user's roadmap, profile/);
  assert.match(ctx, /Monday, 2026-10-19/);
  assert.match(ctx, /Progress: 2 of 6 done\. Next step: 3\. Upload your first Master Track to the Vault \(\/app\/catalog\/upload\)/);
  assert.match(ctx, /Genre \/ sound: Pop/);
  assert.match(ctx, /City: Chicago/);
  assert.match(ctx, /Plan: Free/);
});

test("missing data is stated, never filled in", () => {
  const ctx = buildAccountContext({ today: new Date("2026-10-19T12:00:00Z"), planName: "Free", profile: null, roadmap: null, unavailable: ["catalog"] });
  assert.match(ctx, /Profile: NOT COMPLETE/);
  assert.match(ctx, /ARTIST ROADMAP: unavailable/);
  assert.match(ctx, /Couldn't load right now: catalog/);
  assert.match(formatRoadmapForSystem(buildRoadmap(facts)), /Steps the artist added:\n- none yet/);
});

test("chat route: context comes before the skill index; roadmap/profile tools in both tool sets", () => {
  const src = readFileSync("app/api/chat/route.ts", "utf8");
  assert.ok(src.indexOf("system += buildAccountContext(") < src.indexOf("system += buildSkillIndex("));
  assert.equal((src.match(/\[GET_ROADMAP_TOOL_NAME\]: createGetRoadmapTool/g) ?? []).length, 2);
  assert.equal((src.match(/\[GET_PROFILE_TOOL_NAME\]: createGetProfileTool/g) ?? []).length, 2);
  assert.match(SYSTEM_PROMPT, /Never invent the user's roadmap, profile, or account data\. If data is missing, say so and point to where to add it\./);
});

test("Home and Artie share one roadmap source", () => {
  const home = readFileSync("app/(app)/app/home/page.tsx", "utf8");
  assert.match(home, /loadArtistState\(sb, user\.id\)/);
  assert.match(home, /<OnboardingChecklist roadmap=\{roadmap\}/);
  const checklist = readFileSync("components/home/OnboardingChecklist.tsx", "utf8");
  assert.ok(!checklist.includes("Upload your first Master Track"), "step text lives in lib/roadmap.ts only");
  const loader = readFileSync("lib/roadmap-server.ts", "utf8");
  assert.match(loader, /from\("connect_accounts"\)/);
});

test("catalog exact count is surfaced from live state, never from roadmap completion",()=>{const base={today:new Date("2026-11-19T00:00:00Z"),planName:"Free",profile,roadmap:buildRoadmap(facts),catalogTrackCount:1};assert.match(buildAccountContext(base),/Catalog: 1 saved track record/);assert.doesNotMatch(buildAccountContext({...base,unavailable:["catalog"]}),/Catalog: 1/);});

test("exact document body policy forbids embellishment in file content",()=>{assert.match(SYSTEM_PROMPT,/pass that body unchanged/);assert.match(readFileSync("app/api/chat/tools.ts","utf8"),/preserve that document body byte-for-byte/);});

test("master audio roadmap step excludes metadata-only catalog records and missing audio evidence",()=>{for(const audioTrackCount of [undefined,0]){const r=buildRoadmap({...facts,trackCount:3,audioTrackCount});assert.equal(r.steps[2].done,false);assert.equal(r.steps[2].ctaText,"Upload Audio");}assert.equal(buildRoadmap({...facts,trackCount:3,audioTrackCount:1}).steps[2].done,true);const source=readFileSync("lib/roadmap-server.ts","utf8");assert.ok(source.includes('.gt("audio_file_url", "").gt("audio_file_size", 0)'));});

test("catalog guidance separates observed tags, analysis and executed signatures", () => {
  assert.match(SYSTEM_PROMPT, /not a Spotify\/Apple Music page or metadata link/);
  assert.match(SYSTEM_PROMPT, /never from the sound itself/);
  assert.match(SYSTEM_PROMPT, /PCM WAV analysis can estimate BPM and key with uncertainty/);
  assert.match(SYSTEM_PROMPT, /Correct totals, typed names or a generated PDF do not prove ownership, consent or signatures/);
  assert.match(SYSTEM_PROMPT, /signed status requires retrievable executed evidence/);
  assert.doesNotMatch(SYSTEM_PROMPT, /extracts BPM, frequency, key, ISRC/);
});


test("chat tips cannot cover catalog editors, team chats or an active text field",()=>{
 const source=readFileSync("components/nudges/ArtieNudges.tsx","utf8");
 assert.match(source,/t.id !== "chat-idle" \|\| pathname === "\/app"/);
 assert.match(source,/document.querySelector\('\[role="dialog"\]'\)/);
 assert.match(source,/document.activeElement\?\.matches/);
});

test("relative planning uses browser local day, not tomorrow in UTC", () => {
 const base = {today:new Date("2026-11-20T01:15:00Z"),planName:"Free",profile:null,roadmap:null};
 assert.match(buildAccountContext({...base,timeZone:"America/Chicago"}),/Thursday, 2026-11-19 \(America\/Chicago\)/);
 assert.match(buildAccountContext({...base,timeZone:"Asia/Tokyo"}),/Friday, 2026-11-20 \(Asia\/Tokyo\)/);
 for (const timeZone of [undefined,"invalid-zone",42,"x".repeat(101)]) assert.match(buildAccountContext({...base,timeZone}),/Artist timezone is unknown/);
 assert.match(readFileSync("lib/agent/adapter.ts","utf8"),/timeZone: Intl.DateTimeFormat\(\).resolvedOptions\(\).timeZone/);
 assert.match(readFileSync("app/api/chat/route.ts","utf8"),/timeZone: body.timeZone/);
});


test("explicit fictional cases exclude automatic account facts and source assets", () => {
 for (const content of ["Run create-llc for fictional artist Low Meadow", "Separate client Rowan", "Hypothetical artist", "unrelated to this account"]) assert.equal(isSeparateArtistCase([{role:"user",content}]),true);
 assert.equal(isSeparateArtistCase([{role:"user",content:"Use my current artist profile"}]),false);
 assert.equal(isSeparateArtistCase([{role:"assistant",content:"fictional artist"}]),false);
 const route=readFileSync("app/api/chat/route.ts","utf8");
 assert.equal((route.match(/if \(!separateArtistCase && isSupabaseConfigured\(\)\)/g)??[]).length,3);
 assert.match(route,/Signed-in artist profile, catalog, roadmap, saved memory and uploaded reference assets have been excluded/);
});


test("explicit timezone can be resolved from an instant even when the browser uses UTC", () => {
 const ctx=buildAccountContext({today:new Date("2026-11-20T02:46:54Z"),timeZone:"UTC",planName:"Free",profile:null,roadmap:null});
 assert.match(ctx,/Current instant: 2026-11-20T02:46:54.000Z/);
 assert.match(ctx,/calculate its local date from this instant/);
});

/** EPK Section Build Spec v1.0 (Patrick, Oct 2026): formulas, bands, tiers and gates. */
import assert from "node:assert/strict";
import test from "node:test";
import {
  computeEngagementV1,
  computeSoundSummary,
  engagementSentence,
  engagementTier,
  feltTempo,
  questionSetsFor,
  roundHalfUp,
  runStatusFromGates,
  gate,
  scorePlatform,
  specArtistTypes,
  storylineAngle,
} from "../../lib/epk/spec-v1";
import { executeEpkBuilderPipeline } from "../../lib/epk/epk-builder-engine";
import { AGENT_WORKFLOWS, workflowBrief, workflowForSkill } from "../../lib/agents/workflows";

test("half-up rounding, not banker's", () => {
  assert.equal(roundHalfUp(72.5), 73);
  assert.equal(roundHalfUp(2.5), 3);
  assert.equal(roundHalfUp(2.4), 2);
});

test("Sound Summary: the spec's worked example (Pat Dia)", () => {
  const previews = [
    ...[78, 156, 76, 80, 78, 150, 79].map((t) => ({ mode: "minor" as const, keyConfidence: 0.8, tempoBpm: t, brightnessHz: 1897, durationSec: 114 })),
    { mode: "major" as const, keyConfidence: 0.7, tempoBpm: 78, brightnessHz: 1897, durationSec: 114 },
    { mode: "major" as const, keyConfidence: 0.4, tempoBpm: 78, brightnessHz: 1897, durationSec: 114 },
    { mode: null, keyConfidence: null, tempoBpm: 78, brightnessHz: 1897, durationSec: 114 },
  ];
  const s = computeSoundSummary(previews, ["Hip-Hop/Rap", "R&B", "Hip-Hop/Rap"]);
  assert.equal(s.status, "summarized");
  assert.equal(s.bands.mood, "minor-key"); // 7 of 8 confident keys minor; 0.4 excluded
  assert.equal(s.bands.tempo, "slow");
  assert.equal(s.bands.texture, "warm");
  assert.equal(s.bands.length, "compact");
  assert.equal(s.oneLiner, "Warm, minor-key Hip-Hop/Rap/R&B at a slow 78 BPM, mostly compact tracks.");
});

test("Sound Summary hides with fewer than 4 previews (Gate G4)", () => {
  const s = computeSoundSummary([{ tempoBpm: 90 }, { tempoBpm: 92 }, { tempoBpm: 91 }]);
  assert.equal(s.status, "hidden");
  assert.equal(s.oneLiner, null);
});

test("felt tempo halves only above 130", () => {
  assert.equal(feltTempo(130), 130);
  assert.equal(feltTempo(150), 75);
});

test("engagement_v1: per-platform parts and the 6% / 0.5% / 12-post anchors", () => {
  const p = scorePlatform({ platform: "Instagram", audience: 10000, avgLikes: 570, avgComments: 30, postsLast30Days: 12, growth30dPct: 5 });
  assert.ok(p);
  assert.equal(Math.round(p!.parts.E), 100); // 600/10000 = 6%
  assert.equal(Math.round(p!.parts.C!), 60); // 0.3% comments
  assert.equal(p!.parts.K, 100);
  assert.equal(p!.parts.G, 100); // 50 + 10 × 5
  assert.equal(Math.round(p!.score), 0.5 * 100 + 0.2 * 60 + 0.2 * 100 + 0.1 * 100);
});

test("engagement_v1: YouTube divides by views per video; Spotify is reach only", () => {
  const yt = scorePlatform({ platform: "YouTube", audience: 50000, avgLikes: 120, avgComments: 30, avgViews: 2500, postsLast30Days: 4 });
  assert.ok(yt && Math.abs(yt.engagementRate - 0.06) < 1e-9);
  assert.equal(scorePlatform({ platform: "Spotify", audience: 9000, avgLikes: 10 }), null);
});

test("engagement_v1: fewer than 2 platforms → Insufficient data; under 3 posts in 90 days excluded", () => {
  const one = computeEngagementV1([{ platform: "Instagram", audience: 1000, avgLikes: 50, avgComments: 5 }]);
  assert.equal(one.status, "insufficient_data");
  assert.equal(one.tier, "Insufficient data");
  const stale = computeEngagementV1([
    { platform: "Instagram", audience: 1000, avgLikes: 50, avgComments: 5 },
    { platform: "TikTok", audience: 1000, avgLikes: 50, avgComments: 5, postsLast90Days: 2 },
  ]);
  assert.equal(stale.status, "insufficient_data");
});

test("engagement_v1: audience-weighted overall, tier and fixed sentence", () => {
  const r = computeEngagementV1([
    { platform: "Instagram", audience: 12000, avgLikes: 600, avgComments: 40, postsLast30Days: 12 },
    { platform: "TikTok", audience: 30000, avgLikes: 900, avgComments: 30, avgShares: 50 },
  ]);
  assert.equal(r.status, "scored");
  assert.equal(r.version, "engagement_v1");
  assert.equal(r.score, 57);
  assert.equal(r.tier, "Engaged");
  assert.equal(r.strongest, "Instagram");
  assert.equal(engagementSentence("Pat Dia", r, "general"), "Pat Dia's audience interacts consistently: 5.3% engagement on Instagram.");
  assert.equal(engagementTier(80), "Highly engaged");
  assert.equal(engagementTier(10), "Emerging");
});

test("storyline angle (Table 4)", () => {
  assert.equal(storylineAngle(500, false).angle, "Story and sound");
  assert.equal(storylineAngle(12000, false).angle, "Momentum");
  assert.equal(storylineAngle(80000, false).angle, "Scale");
  assert.equal(storylineAngle(500, true).angle, "Proof");
});

test("artist type modules: producer + songwriter get both question sets, no rider", () => {
  const types = specArtistTypes("Producer, Songwriter");
  assert.deepEqual(types.sort(), ["producer", "songwriter"]);
  assert.deepEqual(questionSetsFor(types).sort(), ["Q-PROD", "Q-WRITE"]);
  assert.ok(specArtistTypes("Emcee/Rapper").includes("solo"));
});

test("gates decide run status: G1 → needs_input, G3 → needs_review, G7 → failed, G4/G5 degrade", () => {
  assert.equal(runStatusFromGates([gate("G1", false)]), "needs_input");
  assert.equal(runStatusFromGates([gate("G3", false)]), "needs_review");
  assert.equal(runStatusFromGates([gate("G7", false), gate("G1", false)]), "failed");
  assert.equal(runStatusFromGates([gate("G4", false), gate("G5", false)]), "ready");
});

test("pipeline exposes engagement_v1 tier, sound summary, G1–G7 and workflow status", async () => {
  const pkg = await executeEpkBuilderPipeline({
    artistName: "Solana Ray",
    emailAddress: "booking@example.com",
    genreMain: "R&B",
    artistType: ["Vocalist/Singer"],
    spotifyLink: "https://open.spotify.com/artist/abc",
    socialStats: [
      { platform: "Instagram", followers: 12000, avgLikes: 600, avgComments: 40, postsLast30Days: 12 },
      { platform: "TikTok", followers: 30000, avgLikes: 900, avgComments: 30, avgShares: 50 },
    ],
    soundPreviews: [1, 2, 3, 4].map(() => ({ mode: "minor" as const, keyConfidence: 0.8, tempoBpm: 96, brightnessHz: 2600, durationSec: 200 })),
  } as never);
  assert.equal(pkg.engagement?.tier, "Engaged");
  assert.equal(pkg.soundSummary?.status, "summarized");
  assert.match(pkg.soundSummary?.oneLiner ?? "", /Bright, minor-key R&B at a mid-tempo 96 BPM/);
  assert.equal(pkg.specGates?.length, 7);
  assert.deepEqual(pkg.specGates?.map((g) => g.id), ["G1", "G2", "G3", "G4", "G5", "G6", "G7"]);
  assert.ok(pkg.workflow?.some((s) => s.id === "music-theme" && s.status === "done"));
  assert.ok(["ready", "needs_input", "needs_review", "failed"].includes(pkg.runStatus ?? ""));
});

test("workflows: every agent has Patrick's steps and skills resolve to a workflow", () => {
  for (const kind of ["main", "business", "press", "release", "booking", "content", "outreach"]) {
    assert.ok(AGENT_WORKFLOWS.some((w) => w.agent === kind), kind);
  }
  for (const w of AGENT_WORKFLOWS) {
    assert.ok(w.steps.length >= 3, w.id);
    for (const s of w.steps) assert.ok(s.accept.length > 0 && s.outputs.length > 0, `${w.id}.${s.id}`);
    assert.ok(!/\bdesk/i.test(w.agentName + w.title), "never call agents desks");
  }
  assert.equal(workflowForSkill("register-with-pro")?.agent, "release");
  assert.equal(workflowForSkill("get-ein")?.agent, "business");
  assert.equal(workflowForSkill("create-an-epk")?.agent, "press");
  assert.match(workflowBrief("press"), /Engagement Score/);
  assert.ok(workflowBrief("release").length <= 3500);
  assert.match(workflowBrief("release"), /Artist confirms/);
});

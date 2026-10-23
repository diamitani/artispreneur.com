import { test } from "node:test";
import assert from "node:assert/strict";

const {
  detectIntents,
  compilePalPlan,
  compilePalPlanWithTieBreak,
  extractInputs,
  stepDisposition,
  INTENT_EVENT_TYPES,
} = await import("../lib/intent-router");

// Fixed clock so relative date extraction is deterministic.
const NOW = new Date(Date.UTC(2026, 9, 23)); // Friday 2026-10-23 UTC

type Single = { text: string; expect: string; group: "canonical" | "paraphrase" | "typo" };
const SINGLES: Single[] = [
  // Canonical: royalty_health_check (incl. Erin Label OS variants)
  { text: "Check my royalties, I think some are missing", expect: "royalty_health_check", group: "canonical" },
  { text: "Run a royalty health check on my catalog", expect: "royalty_health_check", group: "canonical" },
  { text: "Am I getting paid for all my streams?", expect: "royalty_health_check", group: "canonical" },
  { text: "Am I registered everywhere for royalties?", expect: "royalty_health_check", group: "canonical" },
  { text: "Look up my songs in the MLC", expect: "royalty_health_check", group: "canonical" },
  { text: "How much am I owed in unclaimed royalties?", expect: "royalty_health_check", group: "canonical" },
  // Canonical: register_and_splits
  { text: "Register my song with a PRO", expect: "register_and_splits", group: "canonical" },
  { text: "I need a split sheet for my new song", expect: "register_and_splits", group: "canonical" },
  { text: "Help me register my tracks and sort out splits", expect: "register_and_splits", group: "canonical" },
  { text: "Sign up with ASCAP and register my music", expect: "register_and_splits", group: "canonical" },
  { text: "Make me a registration plan for my songs", expect: "register_and_splits", group: "canonical" },
  // Canonical: release_checklist
  { text: "My song drops in 3 weeks, what am I missing?", expect: "release_checklist", group: "canonical" },
  { text: "Release checklist for my album please", expect: "release_checklist", group: "canonical" },
  { text: "My single drops Friday, am I ready to release it?", expect: "release_checklist", group: "canonical" },
  { text: "I want to release my song next month", expect: "release_checklist", group: "canonical" },
  { text: "Check my release readiness", expect: "release_checklist", group: "canonical" },
  // Canonical: epk_build
  { text: "Build my EPK", expect: "epk_build", group: "canonical" },
  { text: "I need a press kit for booking", expect: "epk_build", group: "canonical" },
  { text: "Make an EPK for my band", expect: "epk_build", group: "canonical" },
  { text: "Create an electronic press kit", expect: "epk_build", group: "canonical" },
  { text: "Build a press kit for my release", expect: "epk_build", group: "canonical" },
  // Canonical: contacts_pitch
  { text: "Pitch my music to playlists", expect: "contacts_pitch", group: "canonical" },
  { text: "Help me get booked at venues", expect: "contacts_pitch", group: "canonical" },
  { text: "Find contacts and pitch my song", expect: "contacts_pitch", group: "canonical" },
  { text: "I need booking outreach for my tour", expect: "contacts_pitch", group: "canonical" },
  { text: "Submit to playlists and pitch my track", expect: "contacts_pitch", group: "canonical" },
  // Canonical: contract_send (WS10 e-sign sender; variant slugs are the WS10 template slugs)
  { text: "Send the split sheet to my co-writers", expect: "contract_send", group: "canonical" },
  { text: "Send the producer agreement for signature", expect: "contract_send", group: "canonical" },
  { text: "Send the work for hire agreement to my contractor", expect: "contract_send", group: "canonical" },
  { text: "Get the split sheet signed by everyone", expect: "contract_send", group: "paraphrase" },
  { text: "Send the producer agrement for signatre", expect: "contract_send", group: "typo" },
  // Canonical: artist_news_check (Erin artist-news-check)
  { text: "Any news about my song?", expect: "artist_news_check", group: "canonical" },
  { text: "Check the news, any press about my album?", expect: "artist_news_check", group: "canonical" },
  { text: "What are people saying about my music?", expect: "artist_news_check", group: "canonical" },
  { text: "Any mentions of my latest single?", expect: "artist_news_check", group: "canonical" },
  // Paraphrase and slang
  { text: "Yo my streams are blowing up but I am not getting paid", expect: "royalty_health_check", group: "paraphrase" },
  { text: "Where is my money from my music?", expect: "royalty_health_check", group: "paraphrase" },
  { text: "Gotta get my splits sorted before this drops", expect: "register_and_splits", group: "paraphrase" },
  { text: "Splits for me and my producer, 60 percent me 40 percent him", expect: "register_and_splits", group: "paraphrase" },
  { text: "My tune comes out soon, need the rollout plan sorted", expect: "release_checklist", group: "paraphrase" },
  { text: "Press pack for the bookers please, the media kit thing", expect: "epk_build", group: "paraphrase" },
  { text: "Get my track in front of playlist curators", expect: "contacts_pitch", group: "paraphrase" },
  { text: "Sign me up with BMI so my songs earn", expect: "register_and_splits", group: "paraphrase" },
  { text: "Is this song in SoundExchange already?", expect: "royalty_health_check", group: "paraphrase" },
  { text: "Any buzz about my new track?", expect: "artist_news_check", group: "paraphrase" },
  { text: "Book me some shows this summer", expect: "contacts_pitch", group: "paraphrase" },
  { text: "Help me collect all my royalties from everywhere", expect: "royalty_health_check", group: "paraphrase" },
  { text: "I need to copyright my song and register it", expect: "register_and_splits", group: "paraphrase" },
  { text: "What do I still need before my release?", expect: "release_checklist", group: "paraphrase" },
  { text: "Need a one sheet for my artist profile", expect: "epk_build", group: "paraphrase" },
  // Typos
  { text: "Cheklist for my releae please", expect: "release_checklist", group: "typo" },
  { text: "My royality check is overdue, run it", expect: "royalty_health_check", group: "typo" },
  { text: "Build my EPK pls, need a pres kit", expect: "epk_build", group: "typo" },
  { text: "Pich my song to playlists", expect: "contacts_pitch", group: "typo" },
  { text: "Splt sheet for my track", expect: "register_and_splits", group: "typo" },
  { text: "Registar my song with ASCAP", expect: "register_and_splits", group: "typo" },
  { text: "My song drops fridy, what am I missing", expect: "release_checklist", group: "typo" },
  { text: "Royaties missing from my DSP payouts", expect: "royalty_health_check", group: "typo" },
  { text: "Get bokked for shows in my city", expect: "contacts_pitch", group: "typo" },
  { text: "Relese my song on Friday, need the checklist", expect: "release_checklist", group: "typo" },
];

const MULTI: { text: string; expect: string[] }[] = [
  { text: "Album drops Friday, need splits sorted and a press kit ready", expect: ["register_and_splits", "release_checklist", "epk_build"] },
  { text: "My song drops in 3 weeks, what am I missing, and I need a split sheet and an EPK", expect: ["release_checklist", "register_and_splits", "epk_build"] },
  { text: "Pitch my music to playlists and build my EPK first", expect: ["epk_build", "contacts_pitch"] },
  { text: "Register my song, check my royalties, any news about my last release?", expect: ["register_and_splits", "royalty_health_check", "artist_news_check"] },
  { text: "Am I registered everywhere, and can you pitch my song to curators?", expect: ["royalty_health_check", "contacts_pitch"] },
  { text: "Dropping Friday, still need splits and an EPK", expect: ["release_checklist", "register_and_splits", "epk_build"] },
  { text: "Send the split sheet to my co-writers and check my royalties", expect: ["contract_send", "royalty_health_check"] },
];

const NEGATIVES: string[] = [
  "Hi there",
  "Thanks for the help yesterday",
  "How much does All Access cost per year?",
  "What is the price of the EPK builder?",
  "Tell me a joke about drummers",
  "What is the weather today in Chicago?",
  "You are useless, this sucks",
  "How much do you charge for a consultation?",
  "Who are you and what can you do?",
  "I love this song, great vibes",
  "How much is a ticket to the show on Friday?",
  "Can you write me a poem about the moon?",
  "Can you sign me up for the newsletter?",
];

test("corpus bars: top-1, negatives, multi-intent recall", () => {
  const totalPhrases = SINGLES.length + MULTI.length + NEGATIVES.length;
  assert.ok(totalPhrases >= 60, `corpus must have at least 60 phrases, has ${totalPhrases}`);

  let top1Hits = 0;
  const misses: string[] = [];
  for (const s of SINGLES) {
    const d = detectIntents(s.text, { now: NOW });
    const top = d.matches[0];
    if (top && top.intentId === s.expect && top.score >= 0.62) top1Hits++;
    else misses.push(`${s.group}: "${s.text}" expected ${s.expect}, got ${top ? `${top.intentId}@${top.score.toFixed(2)}` : "none"}`);
  }
  const top1Rate = top1Hits / SINGLES.length;

  let negHits = 0;
  for (const n of NEGATIVES) {
    const r = compilePalPlan(n, { now: NOW });
    if (r.kind === "none") negHits++;
    else misses.push(`negative: "${n}" produced ${r.kind}`);
  }
  const negRate = negHits / NEGATIVES.length;

  let multiRecalled = 0;
  let multiTotal = 0;
  for (const m of MULTI) {
    const r = compilePalPlan(m.text, { now: NOW });
    const got = new Set(r.plan.steps.map((s) => s.intentId));
    for (const e of m.expect) {
      multiTotal++;
      if (got.has(e)) multiRecalled++;
      else misses.push(`multi: "${m.text}" missing ${e}, got ${[...got].join(",") || "none"} (${r.kind})`);
    }
  }
  const multiRate = multiRecalled / multiTotal;

  console.log(`WS7 corpus: ${totalPhrases} phrases`);
  console.log(`  top-1 (canonical+paraphrase+typo, n=${SINGLES.length}): ${(top1Rate * 100).toFixed(1)}%`);
  console.log(`  negatives correct (n=${NEGATIVES.length}): ${(negRate * 100).toFixed(1)}%`);
  console.log(`  multi-intent recall (${multiRecalled}/${multiTotal}): ${(multiRate * 100).toFixed(1)}%`);
  if (misses.length) console.log("  misses:\n    " + misses.join("\n    "));

  assert.ok(top1Rate >= 0.9, `top-1 bar 90 percent, measured ${(top1Rate * 100).toFixed(1)}`);
  assert.equal(negRate, 1, "negatives bar 100 percent");
  assert.equal(multiRate, 1, "multi-intent recall bar 100 percent on seeded cases");
});

test("Erin Label OS slugs resolve as canonical variant skills", () => {
  assert.equal(detectIntents("Am I registered everywhere for royalties?", { now: NOW }).matches[0].skillSlug, "royalty-coverage-audit");
  assert.equal(detectIntents("Look up my songs in the MLC", { now: NOW }).matches[0].skillSlug, "royalty-registry-lookups");
  assert.equal(detectIntents("How much am I owed in unclaimed royalties?", { now: NOW }).matches[0].skillSlug, "royalty-recovery-overview");
  assert.equal(detectIntents("Build my EPK", { now: NOW }).matches[0].skillSlug, "build-epk");
  assert.equal(detectIntents("Make me a registration plan for my songs", { now: NOW }).matches[0].skillSlug, "artist-registration-plan");
  assert.equal(detectIntents("I need a split sheet for my new song", { now: NOW }).matches[0].skillSlug, "create-split-sheet-agreement");
  assert.equal(detectIntents("Any news about my song?", { now: NOW }).matches[0].skillSlug, "artist-news-check");
});

test("input extraction: dates, percentages, quoted titles, PRO", () => {
  const a = extractInputs("My song drops in 3 weeks, what am I missing?", NOW);
  assert.equal(a.releaseDate, "2026-11-13");
  const b = extractInputs('Split sheet for "Midnight Run" with Jay Cole, 60% me and 40% him, ASCAP', NOW);
  assert.equal(b.songTitle, "Midnight Run");
  assert.equal(b.splitPercentages, "60% / 40%");
  assert.equal(b.collaborator, "Jay Cole");
  assert.equal(b.pro, "ASCAP");
  const c = extractInputs("Dropping Friday, still need splits", NOW);
  assert.equal(c.releaseDate, "2026-10-30");
  const plan = compilePalPlan('Split sheet for "Midnight Run", 50/50 with my producer', { now: NOW });
  assert.equal(plan.kind, "plan");
  const step = plan.plan.steps.find((s) => s.intentId === "register_and_splits");
  assert.ok(step);
  assert.equal(step.extractedInputs.songTitle, "Midnight Run");
  assert.equal(step.extractedInputs.splitPercentages, "50% / 50%");
  assert.deepEqual(step.missingInputs, []);
});

test("confirm rules: drafts run now, consequential steps wait for a tap", () => {
  const plan = compilePalPlan("Build my EPK and pitch my music to playlists", { now: NOW });
  assert.equal(plan.kind, "plan");
  assert.equal(plan.plan.needsConfirmation, true);
  const epk = plan.plan.steps.find((s) => s.intentId === "epk_build");
  const pitch = plan.plan.steps.find((s) => s.intentId === "contacts_pitch");
  assert.ok(epk && pitch);
  assert.equal(stepDisposition(epk, false), "execute_now");
  assert.equal(stepDisposition(pitch, false), "requires_confirmation");
  assert.equal(stepDisposition(pitch, true), "execute_now");
  const releaseOnly = compilePalPlan("My song drops in 3 weeks, what am I missing?", { now: NOW });
  assert.equal(releaseOnly.plan.needsConfirmation, false);
});

test("dependency ordering: registration before release, EPK before pitch", () => {
  const r = compilePalPlan("Pitch my music to playlists, build my EPK, and my album drops Friday with splits sorted", { now: NOW });
  assert.equal(r.kind, "plan");
  const ids = r.plan.steps.map((s) => s.intentId);
  assert.ok(ids.indexOf("epk_build") < ids.indexOf("contacts_pitch"), ids.join(","));
  assert.ok(ids.indexOf("register_and_splits") < ids.indexOf("release_checklist"), ids.join(","));
});

test("low confidence single intent clarifies instead of guessing", () => {
  const r = compilePalPlan("splits producer percentages", { now: NOW });
  assert.equal(r.kind, "clarification");
  assert.ok(r.plan.needsClarification);
  assert.ok(r.plan.needsClarification.choices.length >= 1);
  assert.equal(r.plan.steps.length, 0);
});

test("tie-break adjudicator is off by default and never runs for free tier", async () => {
  let calls = 0;
  const adjudicator = {
    adjudicate: async () => {
      calls++;
      return "register_and_splits";
    },
  };
  const free = await compilePalPlanWithTieBreak("splits producer percentages", { now: NOW, allowTieBreakLLM: true, tier: "free", adjudicator });
  assert.equal(calls, 0);
  assert.equal(free.kind, "clarification");
  const off = await compilePalPlanWithTieBreak("splits producer percentages", { now: NOW, tier: "all_access", adjudicator });
  assert.equal(calls, 0);
  assert.equal(off.kind, "clarification");
});

test("intent event types are the five WS7 types", () => {
  assert.deepEqual([...INTENT_EVENT_TYPES], [
    "intent_detected",
    "pal_plan_created",
    "skill_executed",
    "skill_confirmed",
    "skill_dismissed",
  ]);
});

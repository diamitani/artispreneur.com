import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { projectRoyalties, royaltyProjectionCsv, ROYALTY_STREAMS, type ProjectionInput } from "../lib/royalty-check/projection";
import { ARTIST_SPECIALISTS, CANONICAL_PRO_SKILLS, specialistBrief } from "../lib/agents/specialists";
import { getSkill, getSkills } from "../lib/skills/catalog";
const input = (): ProjectionInput => ({ streams: ROYALTY_STREAMS.map(s => ({ id: s.id, monthlyUses: 1000, ratePerUse: 0.01, ownershipPercent: 50 })), monthlyGrowthPercent: 0, months: 12 });
test("four distinct rights streams sum artist inputs with no invented benchmarks", () => {
 const p = projectRoyalties(input()); assert.equal(p.baselineMonthly,20); assert.equal(p.total,240); assert.equal(p.finalMonth,20); assert.equal(p.differenceFromFlat,0); assert.equal(p.monthly.length,12);
});
test("month one is baseline, compound use growth is summed rather than final month annualized", () => {
 const a=input(); a.monthlyGrowthPercent=10; a.months=3; const p=projectRoyalties(a);
 assert.ok(Math.abs(p.total-66.2)<1e-8);assert.ok(Math.abs(p.finalMonth-24.2)<1e-8); assert.equal(p.monthly[0].amount,20);
});
test("negative growth, zero inputs and zero shares never imply owed money", () => {
 const a=input();a.monthlyGrowthPercent=-100;assert.equal(projectRoyalties(a).total,20);
 for(const s of a.streams)s.ownershipPercent=0;assert.equal(projectRoyalties(a).total,0);
 assert.match(projectRoyalties(a).limitations,/not a royalty statement/);
});
test("reject invalid, missing, duplicate or unsupported rights streams and unsafe numeric inputs", () => {
 for (const change of [ (a: ProjectionInput)=>{a.streams.pop();}, (a: ProjectionInput)=>{a.streams[0].id=a.streams[1].id;}, (a: ProjectionInput)=>{a.streams[0].monthlyUses=NaN;}, (a: ProjectionInput)=>{a.streams[0].ratePerUse=Infinity;}, (a: ProjectionInput)=>{a.streams[0].ownershipPercent=101;}, (a: ProjectionInput)=>{a.monthlyGrowthPercent=-101;}, (a: ProjectionInput)=>{a.months=13;}, (a: ProjectionInput)=>{a.months=1.5;}, (a: ProjectionInput)=>{a.streams[0].monthlyUses=-1;} ]) {const a=input();change(a);assert.throws(()=>projectRoyalties(a));}
});
test("CSV preserves assumptions, each month, formula and limitations", () => {
 const csv=royaltyProjectionCsv(projectRoyalties(input()));assert.match(csv,/Monthly eligible uses/);assert.match(csv,/Month n = sum/);assert.match(csv,/"12","5.00","5.00","5.00","5.00","20.00"/);assert.match(csv,/"Total USD","240.00"/);assert.match(csv,/not royalties owed/);
});
test("seven named roles resolve real skills without duplicating the 49-product catalog", () => {
 assert.equal(ARTIST_SPECIALISTS.length,7);assert.equal(new Set(ARTIST_SPECIALISTS.map(s=>s.id)).size,7);
 for(const s of ARTIST_SPECIALISTS){assert.ok(s.href.startsWith('/'));assert.ok(s.limit);for(const slug of s.skills)assert.ok(getSkill(slug),slug);}
 for(const [alias,slug] of Object.entries(CANONICAL_PRO_SKILLS)) assert.equal(getSkill(alias)?.slug,slug);
 assert.equal(getSkills().length,49);
});
test("specialist role guidance never claims list length means execution or overrides approval", () => {
 const brief=specialistBrief('release');assert.match(brief,/step count is never evidence/);assert.match(brief,/signed split evidence/);assert.match(brief,/fully AI-generated/);assert.match(brief,/tool confirms/);
});


test("calculator result amounts wrap instead of overlapping adjacent totals", () => {
  const ui = readFileSync("components/tools/RoyaltyProjectionCalculator.tsx", "utf8");
  assert.match(ui, /key=\{String\(label\)\} className="min-w-0"/);
  assert.match(ui, /\[overflow-wrap:anywhere\]/);
});


test("immediate trial and key setup are reachable from the first-use screens", () => {
  const home=readFileSync("app/(marketing)/page.tsx","utf8");
  const chat=readFileSync("components/agent/AgentHomeClient.tsx","utf8");
  const keys=readFileSync("components/settings/ByokKeysManager.tsx","utf8");
  const guide=readFileSync("app/(marketing)/free-ai-key/page.tsx","utf8");
  assert.ok(!home.includes("TryArtie"));
  // The redesigned homepage sends first-time visitors straight into the intake flow (name, sound, stage, goal, then an account).
  assert.match(home, /href="\/intake"/);
  assert.match(chat, /<ArtieQuickStart usage=\{usage\}/);
  assert.match(chat, /Boolean\(conversationId\) && history.status === "loading"/);
  assert.match(keys, /id="add-key"/);
  assert.match(keys, /Google key quick setup/);
  assert.match(guide, /id="gemini-steps"/);
  assert.match(guide, /API key field/);
});

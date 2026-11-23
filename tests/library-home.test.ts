import test from "node:test";
import assert from "node:assert/strict";
import { buildLibrary, mapEpk } from "../lib/library/map";
import { buildHome, factsFromLibrary } from "../lib/home";
import { getSkill } from "../lib/skills/catalog";

test("library merges desk items and EPKs, newest first, without bodies", () => {
  const items = buildLibrary({
    deskItems: [
      { id: "a", desk_id: "d1", type: "bio", title: "Bio — Nova", status: "draft", updated_at: "2026-10-01T10:00:00Z" },
      { id: "b", desk_id: "d1", type: "rollout", title: " ", status: "final", updated_at: "2026-10-03T10:00:00Z" },
    ],
    epks: [{ id: "epk-1", created_at: "2026-10-02T00:00:00Z", updated_at: "2026-10-02T09:00:00Z",
      package: { templateType: "booking", generationVersion: 3, inputs: { artistName: "Nova Reyes" }, qa: { readiness: { score: 88 } }, htmlOutput: "<html>SECRET</html>" } }],
    deskNames: { d1: "Press Desk" },
  });
  assert.deepEqual(items.map((i) => i.id), ["desk:b", "epk:epk-1", "desk:a"]);
  assert.equal(items[0].title, "Untitled");
  assert.equal(items[0].kind, "plan");
  assert.equal(items[1].title, "Nova Reyes — booking EPK");
  assert.equal(items[1].readiness, 88);
  assert.equal(items[2].deskName, "Press Desk");
  assert.doesNotMatch(JSON.stringify(items), /SECRET/, "raw package must not leak into the list");
});

test("old EPKs are flagged and junk packages skipped", () => {
  const old = mapEpk({ id: "x", created_at: null, updated_at: null, package: { inputs: { artistName: "A" } } });
  assert.equal(old?.status, "needs regeneration");
  assert.equal(mapEpk({ id: "y", created_at: null, updated_at: null, package: null }), null);
});

test("home: a broken foundation suggests ONLY foundation actions (never multipliers)", () => {
  const v = buildHome({ hasRecord: true, hasBio: false, hasEpk: false, hasPlan: false, hasBusiness: false, outputCount: 0 });
  assert.equal(v.stage, "0");
  assert.equal(v.wholeness, 0.2);
  assert.deepEqual(v.nextActions.map((a) => a.skill), ["create-an-artist-bio", "create-an-epk", "artist-goals"]);
});

test("home: a whole foundation unlocks multiplier actions", () => {
  const v = buildHome({ hasRecord: true, hasBio: true, hasEpk: true, hasPlan: true, hasBusiness: true, outputCount: 4 });
  assert.equal(v.wholeness, 1);
  assert.notEqual(v.stage, "0");
  assert.deepEqual(v.nextActions.map((a) => a.skill), ["weekly-win-plan", "booking-outreach", "pr-campaign"]);
});

test("home: every suggested skill exists in the live catalog", () => {
  const empty = buildHome({ hasRecord: false, hasBio: false, hasEpk: false, hasPlan: false, hasBusiness: false, outputCount: 0 });
  const whole = buildHome({ hasRecord: true, hasBio: true, hasEpk: true, hasPlan: true, hasBusiness: true, outputCount: 9 });
  for (const s of [...empty.foundation.map((f) => f.skill), ...whole.nextActions.map((a) => a.skill), "playlist-outreach", "royalty-readiness"]) {
    assert.ok(getSkill(s), `${s} is not a catalog skill`);
  }
});

test("facts derive from library item types", () => {
  const f = factsFromLibrary([{ kind: "epk", typeLabel: "EPK", readiness: 80 }, { kind: "bio", typeLabel: "Bio" }, { kind: "plan", typeLabel: "Checklist" }], true);
  assert.equal(f.hasBio && f.hasEpk && f.hasBusiness, true);
  assert.equal(f.hasPlan, false);
});

test("saved but Not Ready EPK does not complete the foundation", () => {
 const item=mapEpk({id:"qa",created_at:null,updated_at:null,package:{generationVersion:3,inputs:{artistName:"QA"},qa:{readiness:{score:10}}}});
 assert.equal(item?.status,"saved draft");assert.equal(factsFromLibrary(item ? [item] : [],true).hasEpk,false);
 assert.equal(factsFromLibrary([{kind:"epk",typeLabel:"EPK",readiness:90,status:"needs regeneration"}],true).hasEpk,false);
});

test("source-backed readiness is shared by Home checklist", () => {
 const item=mapEpk({id:"draft",created_at:null,updated_at:null,package:{generationVersion:3,inputs:{artistName:"QA"},qa:{readiness:{score:10}}}});
 const home=buildHome(factsFromLibrary(item ? [item] : [],true));
 assert.equal(home.foundation.find(f=>f.key==="epk")?.done,false);
});

test("dashboard milestone count matches its roadmap and labels saved materials separately",async()=>{
 const {readFileSync}=await import("node:fs");const source=readFileSync("app/(app)/app/home/page.tsx","utf8");
 assert.match(source,/const doneCount = roadmap.doneCount/);assert.match(source,/roadmap.total/);assert.match(source,/roadmap milestones done/);assert.match(source,/Your saved business materials/);assert.doesNotMatch(source,/with splits, files and an export ready/);
});

test('library links select the exact saved EPK or desk output',()=>{
 const items=buildLibrary({deskItems:[{id:'doc-one',desk_id:'desk-one',type:'doc',title:'one',status:'draft',updated_at:null}],epks:[{id:'epk-one',created_at:null,updated_at:null,package:{inputs:{artistName:'QA'}}}]});
 assert.equal(items.find(i=>i.source==='desk')?.href,'/app/desks/desk-one?item=doc-one');assert.equal(items.find(i=>i.source==='epk')?.href,'/app/epk?epk=epk-one');
});
test('Outputs never silently labels generated EPKs final or promises nonexistent version history',async()=>{
 const {readFileSync}=await import('node:fs');const source=readFileSync('app/(app)/app/library/page.tsx','utf8');assert.doesNotMatch(source,/status: "final"|versioned by date/);assert.match(source,/An update date is not version history or approval/);
 const desk=readFileSync('components/desks/DeskWorkspace.tsx','utf8');assert.match(desk,/data.items.some\(item => item.id === initialItem\)/);assert.match(desk,/No other output was opened/);
});

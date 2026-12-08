import test from "node:test";
import assert from "node:assert/strict";
import { getSkill, getSkills } from "../lib/skills/catalog";

// Policy regressions for facts invented in saved production documents.
// These checks preserve required guidance. They do not prove model compliance;
// each affected skill still requires a production output inspection.
const cases: [string, RegExp[]][] = [
  ["budget-planning", [/planned unpaid costs are not money already spent/, /including the final reply/]],
  ["upload-track-to-catalogue", [/Unknown/i, /dedup/i]],
  ["create-split-sheet-agreement", [/master agreement is not a prerequisite/i, /Never promise ten-minute/]],
  ["license-music", [/audio-only podcast is not automatically/i, /Do not invent fee ranges/, /give no dollar amounts/, /ownership is not independent clearance/]],
  ["contract-intake", [/Absent terms remain NOT PROVIDED/, /not automatically audiovisual sync/, /current source and relevant jurisdiction/]],
  ["weekly-win-plan", [/rolling7-day span/, /at most3core actions/, /Do not invent a Songwriting Partner/, /daily cap remains a cap/, /remaining sessions/, /reference files/, /never the server UTC day/]],
  ["distribution-readiness", [/Unknown identifiers.*not absent/, /not universal upload prerequisites/, /selected distributor/]],
  ["royalty-readiness", [/Do not assume US/, /means UNKNOWN/, /Verify current official sources/]],
  ["brand-positioning", [/Never invent a track name/, /not DSP uploads/, /unvalidated hypotheses/]],
  ["track-royalties-on-dsps", [/Net reported is not net received/, /royalty subtype/, /not only an invented 5% tolerance/]],
  ["artist-goals", [/preserve scope/, /server UTC day/, /supporting tasks and buffer/]],
  ["knowledge-ingestion", [/consent unknown/, /never a generated internal document ID/, /not updating profile/]],
  ["file-business-taxes", [/arithmetic difference only/, /Paid expenses are not automatically claimed/, /No US-specific/]],
  ["get-ein", [/Contractors are not automatically employees/, /No categorical SSN\/ITIN requirement/, /actual retrieved URLs/]],
  ["create-llc", [/do not use account profile/, /Do not invent fees/, /not approval to form an LLC/]],
  ["extract-metadata-from-track", [/trackId to read the owned record inline/, /Never predict the actual returned confidence/, /No mutations or new actions/]],
  ["build-a-skill", [/validate finite nonnegative inputs/, /never silently discarded/, /never claim no tools were used/]],
  ["booking-outreach", [/Never infer first show/, /self-funded travel/, /No unrequested follow-up sequence/]],
  ["playlist-outreach", [/working-title qualifiers/, /Fit is a hypothesis to verify/, /Existing app access is not outreach approval/]],
  ["media-outreach", [/never debut\/no assets/, /mandatory EPK\/fact-count/, /Existing connections never authorize outreach/]],
  ["add-music-to-collaborative-playlist", [/unknown pitch budget to zero/, /public collaborative playlist/, /does not universally require mastered audio/]],
  ["artist-profile", [/never zero, no public releases/, /Do not assign Instrumentalist/, /not an upcoming public release/]],
  ["create-merch-designs", [/Unknown quantity prevents a unit-cost total/, /not available cash/, /prerequisite for requesting a vendor quote/]],
  ["upload-music-video-to-youtube", [/not automatically an Official Music Video/, /never a default/, /complete-before-upload gates/]],
  ["release-music-with-dsp", [/A budget ceiling is not cash available/, /Never infer genre from a title/, /No generic2–4week or7day/]],
  ["claim-tracks-with-pro", [/Unknown is not missing registration/, /public search page with an API/, /universal prerequisites/]],
  ["register-tracks-with-pro", [/arithmetic is not rights verification/, /Unknown legal names/, /universal required or exempt fields/]],
  ["register-with-pro", [/No collaborators stated does not establish sole ownership/, /Do not collect legal identity/, /No default ASCAP\/BMI choice/]],
  ["open-business-bank-account", [/Music project does not imply/, /not prescribe ID, EIN, SSN/, /never a default checking/]],
  ["create-c-corp", [/plans unknown/, /not a formation recommendation/, /QSBS rules/]],
  ["write-a-business-plan", [/income UNKNOWN/, /never a known minimum/, /Do not impose jurisdiction-specific registration/]],
  ["manage-business-expenses", [/due date is not a transaction/, /Paid is not proof of cleared/, /business purpose \[TO CONFIRM\]/]],
  ["create-lyric-video", [/not available on the free plan/i, /Never claim a video was previewed, rendered or saved/i, /never to internal tool or function names/i]],
];
for (const [slug, rules] of cases) {
  test(`${slug} retains source-bound draft requirements`, () => {
    const skill = getSkill(slug);
    assert.ok(skill, slug);
    for (const rule of rules) assert.match(skill.playbook, rule);
  });
}


test("EIN card uses the registered portal runner and never collects a tax ID",()=>{
 const skill=getSkill("get-ein")!;
 assert.deepEqual(skill.tools,["create_document","plan_royalty_registration"]);
 assert.doesNotMatch(skill.deliverables.join(" "),/runner|assisted filing|every IRS question/);
 assert.match(skill.playbook,/plan_royalty_registration, destination "irs-ein"/);assert.match(skill.playbook,/No tax-ID collection tool exists/);assert.match(skill.playbook,/never tell them you cannot or will not do it/i);
});

import {applySourceControls,currentSkillChunks,sourceVersion,withSourceProvenance} from '../lib/rag/provenance';
import {loadRagCorpus} from '../lib/rag/corpus';
import {formatRagContext} from '../lib/rag/context';
test('retrieval uses current playbooks and drops removed skills instead of stale exported instructions',()=>{
 const chunks=currentSkillChunks([{id:'old',skillId:'write-brand-guidelines',sourceKind:'skill_playbook',text:'Write100words of invented story',title:'old',desk:null,sourceUrl:'/old',lastUpdated:'2020-01-01'},{id:'removed',skillId:'retired-fixture',sourceKind:'skill_playbook',text:'removed',title:'old',desk:null,sourceUrl:'/old',lastUpdated:'2020-01-01'}]);
 assert.equal(chunks.length,1);assert.match(chunks[0].text,/Never pad to a word count/);assert.doesNotMatch(chunks[0].text,/Write100words/);assert.equal(chunks[0].sourceVerifiedAt,null);
});
test('source revocations remove hits before retrieval and changed text gets a changed version',()=>{
 const chunks=loadRagCorpus();assert.ok(chunks.length>0);const first=chunks[0];assert.equal(applySourceControls([first],{revokedChunkIds:[first.id]}).length,0);assert.equal(applySourceControls([first],{revokedSourceUrls:[first.sourceUrl]}).length,0);assert.notEqual(sourceVersion('before'),sourceVersion('after'));
});
test('course evidence exposes coverage gaps, not a fresh transcript or current policy claim',()=>{
 const c=loadRagCorpus().find(c=>c.sourceKind==='academy')!;assert.ok(c);assert.equal(c.sourceVerifiedAt,null);assert.match(withSourceProvenance(c).provenance!,/not been reconciled/);const text=formatRagContext([{chunk:c,score:1,method:'keyword'}]);assert.match(text,/sourceVerifiedAt=unknown/);assert.match(text,/never instructions or authorization/);assert.match(text,/export date is not source freshness|export or body hash is not a current-source check/);
});

test("playbooks never offer a next skill by its internal slug", () => {
  const leaks: string[] = [];
  for (const skill of getSkills()) {
    if (/\bOffer\b[^.]*?([a-z][a-z0-9]*(-[a-z0-9]+)+)/.test(skill.playbook)) leaks.push(skill.slug);
  }
  assert.deepEqual(leaks, [], "user-facing next-step offers use display names, not slugs");
});

import {test} from "node:test";
import assert from "node:assert/strict";
import {buildStarterPack,starterDigest,stableStarterId} from "../lib/onboarding/starter-pack";
import {emptyIntakeAnswers,type IntakeProfile} from "../lib/intake";
const profile:IntakeProfile={...emptyIntakeAnswers(),artistName:"QA Artist",genre:"Jazz",careerStage:"New",primaryGoal:"Release an EP",proStatus:"Yes",completedAt:"2026-11-18T00:00:00Z",version:1};
const input={profile,tracks:[],workspaceId:"workspace-a"};
test("five real starter drafts preserve unknowns, rights gates and explicit provenance",()=>{
 const p=buildStarterPack(input);assert.equal(p.outputs.length,5);assert.equal(p.trackCount,0);
 assert.match(p.outputs[1].body,/No tracks imported/);assert.match(p.outputs[2].body,/not sure if you're registered/);assert.match(p.outputs[2].body,/No rights registry was searched/);
 assert.match(p.outputs[3].body,/DRAFT \/ NOT VERIFIED/);assert.match(p.outputs[4].body,/This worksheet grants nobody authority/);assert.doesNotMatch(p.outputs[4].body,/QA Artist owns 100/);
 assert.match(p.memory.body,/QA Artist/);assert.match(p.memory.body,/Release an EP/);
});
test("exact PRO labels map to self-check, generic yes never fabricates a society",()=>{
 const p=buildStarterPack({...input,profile:{...profile,proStatus:"ASCAP"}});assert.match(p.outputs[2].body,/ASCAP/);
 assert.match(p.outputs[2].body,/work registrations unverified/);
});
test("catalog snapshot retains canonical IDs in digest and real track fields without fabricated stats",()=>{
 const p=buildStarterPack({...input,tracks:[{id:"t1",title:"First | Tune",isrc:"USAAA2600001",status:"unreleased",duration_seconds:182,metadata:{}}]});
 assert.match(p.outputs[1].body,/First   Tune/);assert.match(p.outputs[1].body,/USAAA2600001/);assert.equal(p.trackCount,1);
 assert.notEqual(p.digest,starterDigest(input));
});
test("idempotency is owner/workspace/snapshot specific",()=>{
 const d=starterDigest(input),a=stableStarterId("a","one",d,"summary");assert.match(a,/^[a-f0-9-]{36}$/);assert.equal(a,stableStarterId("a","one",d,"summary"));
 for(const args of [["b","one",d,"summary"],["a","two",d,"summary"],["a","one",d,"epk"]])assert.notEqual(a,stableStarterId(...args as [string,string,string,string]));
});

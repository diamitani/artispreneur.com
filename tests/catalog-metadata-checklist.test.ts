import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {catalogMetadataChecklist} from "../lib/catana/metadata-checklist";
const publishing=[{contributor_name:"QA Writer",role:"Writer",writer_share_percent:100,publisher_share_percent:0,total_composition_share_percent:100,status:"signed" as const}];
const master=[{contributor_name:"QA Artist",role:"Artist",ownership_percent:100,revenue_share_percent:100,status:"signed" as const}];
test("the metadata checklist scores supplied fields without granting clearance",()=>{
 const result=catalogMetadataChecklist({title:"QA",artist:"Artist",isrc:"USABC2600001",hasAudio:true,lyrics:"Lyrics",bpm:120,musicalKey:"C",publishing,master});
 assert.equal(result.completeness,100);assert.equal(result.validation.is_complete,true);
 assert.match(result.recommendations.join(" "),/do not verify rights/);
 assert.equal("isSyncReady" in result,false);assert.equal("hasProOpportunity" in result,false);
});
test("metadata checklist uses both actual rights pools and leaves missing data missing",()=>{
 const result=catalogMetadataChecklist({title:"QA",hasAudio:false,publishing,master:[]});
 assert.equal(result.validation.is_complete,false);assert.equal(result.completeness,0);assert.match(result.recommendations.join(" "),/Master ownership/);
});
test("routine catalog saving cannot invoke a model or manufacture a clearance flag",()=>{
 const route=readFileSync("app/api/catalog/[id]/route.ts","utf8");
 assert.doesNotMatch(route,/evaluateCatanaTrack|generateObject|AI_GATEWAY|typesafe/);
 assert.match(route,/updates.sync_ready = false/);assert.match(route,/updates.copyright_alert = null/);
 assert.match(route,/parsed.data.publishing_splits \?\?/);assert.match(route,/parsed.data.master_splits \?\?/);
});

test("catalog evaluation cannot promote model analysis or self-declared signatures into clearance",async()=>{
 const priorTypeSafe=process.env.TYPESAFE_API_KEY,priorGateway=process.env.AI_GATEWAY_API_KEY;
 delete process.env.TYPESAFE_API_KEY;delete process.env.AI_GATEWAY_API_KEY;
 try {
  const {evaluateCatanaTrack}=await import("../lib/catana/typesafe");
  const result=await evaluateCatanaTrack({title:"QA",artist:"QA Artist",hasAudioFile:true,isrc:"USABC2600001",lyrics:"QA test lyrics supplied for the completeness checklist",bpm:120,musicalKey:"C",splits:[{name:"QA Artist",role:"Artist",publishing:100,master:100,signed:true}],status:"released"});
  assert.equal(result.isSyncReady,false);assert.equal(result.rightsStatus,"unverified");assert.equal(result.primaryGenre,"");
  assert.doesNotMatch(result.completenessTier,/Sync-Ready|Label-Grade/);assert.match(result.recommendations.join(" "),/not a registry search or rights clearance/);
 } finally {
  if(priorTypeSafe===undefined)delete process.env.TYPESAFE_API_KEY;else process.env.TYPESAFE_API_KEY=priorTypeSafe;
  if(priorGateway===undefined)delete process.env.AI_GATEWAY_API_KEY;else process.env.AI_GATEWAY_API_KEY=priorGateway;
 }
});
test("audio catalog writes do not save inferred genre or clearance as facts",()=>{
 for(const path of ["lib/catana/finalize-upload.ts","lib/catana/ingest.ts"]){
  const source=readFileSync(path,"utf8");assert.match(source,/sync_ready: false/);assert.match(source,/copyright_alert: null/);
  assert.doesNotMatch(source,/primary_genre:.*aiEval/);assert.match(source,/rights: \{status: "unverified"\}/);
 }
});

test("legacy malformed ownership data does not crash a metadata save or earn completeness points",()=>{
 for(const invalid of [{artist:100},[null],[{total_composition_share_percent:100}]]){
  const result=catalogMetadataChecklist({title:"QA",artist:"QA Artist",hasAudio:false,publishing:invalid as any,master:[]});
  assert.equal(result.validation.is_complete,false);assert.equal(result.completeness,15);assert.match(result.recommendations.join(" "),/Existing split details need review/);
 }
});

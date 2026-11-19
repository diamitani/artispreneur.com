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

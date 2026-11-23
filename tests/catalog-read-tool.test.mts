import test, {mock} from "node:test";
import assert from "node:assert/strict";
mock.module("server-only", {namedExports:{}});
const {createCatalogueExportTool}=await import("../app/api/chat/tools");
import {fakeSupabase} from "./helpers/fake-supabase";
type Executable={execute?:(value:never,options:never)=>unknown};
const run=(tool:unknown,value:Record<string,unknown>)=>(tool as Executable).execute!(value as never,{toolCallId:"qa",messages:[]} as never) as Promise<Record<string,any>>;
test("JSON catalog reads return owned source metadata inline, not another owner's record",async()=>{
 const db=fakeSupabase({catalog_tracks:[{id:"owned",user_id:"owner",title:"Fixture",metadata:{rights:{status:"unverified"},extraction:{sources:{sampleRate:"container"},analysis:{keyConfidence:0.68}}}},{id:"foreign",user_id:"other",metadata:{private:"do not return"}}]});
 const tool=createCatalogueExportTool({sb:db.client,userId:"owner",access:{} as never});
 const result=await run(tool,{format:"json",trackId:"owned"});
 assert.equal(result.track_count,1);assert.equal(result.records[0].id,"owned");
 assert.equal(result.records[0].metadata.extraction.analysis.keyConfidence,0.68);
 assert.equal(result.records[0].metadata.rights.status,"unverified");
 assert.equal(result.records_truncated,false);
 const missing=await run(tool,{format:"json",trackId:"foreign"});
 assert.match(missing.error,/not found/);assert.equal(missing.records,undefined);
 const signedOut=await run(createCatalogueExportTool(),{format:"json"});assert.ok(signedOut.error);
});

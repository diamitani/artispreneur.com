import test,{mock} from "node:test";
import assert from "node:assert/strict";
import {NextRequest} from "next/server";
let owner="qa",signedIn=true,writeError=false,emptyWrite=false;let writes:any[]=[];let scopes:any[]=[];
const track={id:"d015e0d9-18f7-562f-ac2f-4c39ee548dfc",get user_id(){return owner},title:"QA",audio_file_url:null,metadata:{artist:"QA Artist",source:{kind:"test"},ai_evaluation:{sync_suitability:1}},status:"draft"};
const sb={from(table:string){let update:any;const q:any={select(){return q},eq(k:string,v:unknown){scopes.push([table,k,v]);return q},update(value:any){update=value;writes.push(value);return q},async single(){return update?{data:emptyWrite?null:{...track,...update},error:writeError?{message:"not saved"}:null}:{data:track,error:null}}};return q}};
// Model a successful owner-scoped legacy workspace read, not a guard bypass.
const originalFrom=sb.from.bind(sb);
sb.from=((table:string)=>table==="project_workspaces"?{select:()=>({eq:()=>({maybeSingle:async()=>({data:null,error:null})})})}:originalFrom(table)) as typeof sb.from;
mock.module("../lib/supabase/server.ts",{namedExports:{createServiceClient:()=>sb,getRequestUser:async()=>signedIn?{id:"qa"}:null,isSupabaseConfigured:()=>true}});
mock.module("../lib/catana/storage.ts",{namedExports:{adjustUserStorageUsed:async()=>0,CATALOG_AUDIO_BUCKET:"test"}});
const {PATCH}=await import("../app/api/catalog/[id]/route.ts");
const req=(body:any)=>new NextRequest("https://example.com/api/catalog/"+track.id,{method:"PATCH",body:JSON.stringify(body)});
const call=(body:any)=>PATCH(req(body),{params:{id:track.id}});
test("an actual catalog edit uses current dual splits, confirms a saved row and never infers rights",async()=>{
 const response=await call({title:"QA edited",artist:"QA edited Artist",publishing_splits:[{contributor_name:"QA Writer",role:"Writer",writer_share_percent:100,publisher_share_percent:0,total_composition_share_percent:100}],master_splits:[{contributor_name:"QA Artist",role:"Artist",ownership_percent:100,revenue_share_percent:100}]});
 assert.equal(response.status,200);const data=await response.json();const saved=writes.at(-1);
 assert.equal(data.metadataChecklist.validation.is_complete,true);assert.equal(saved.sync_ready,false);assert.equal(saved.copyright_alert,null);assert.equal(saved.metadata.ai_evaluation,undefined);assert.deepEqual(saved.metadata.source,{kind:"test"});assert.equal(saved.metadata.rights.status,"unverified");assert.equal(saved.completeness_score,35);assert.ok(scopes.some(s=>s[1]==="user_id"&&s[2]==="qa"));
});
test("invalid edits, foreign rows, signed-out sessions and missing confirmations cannot report saved",async()=>{
 const before=writes.length;assert.equal((await call({publishing_splits:[{contributor_name:"bad"}]})).status,422);assert.equal(writes.length,before);
 owner="other";assert.equal((await call({title:"Not yours"})).status,404);owner="qa";
 signedIn=false;assert.equal((await call({title:"Anonymous"})).status,401);signedIn=true;
 emptyWrite=true;assert.equal((await call({title:"No result"})).status,502);emptyWrite=false;
 writeError=true;assert.equal((await call({title:"DB error"})).status,502);writeError=false;
});

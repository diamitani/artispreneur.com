import test,{mock} from "node:test";
import assert from "node:assert/strict";
import {NextRequest} from "next/server";
let emptyInsert=false,insertError=false,owner="qa",uploads=0,removals=0,quotaUpdates=0;const scopes:any[]=[];
const sb={storage:{from(){return{async upload(){uploads++;return{error:null}},async remove(){removals++;return{error:null}}}}},from(table:string){const q:any={select(){return q},eq(k:string,v:string){scopes.push([k,v]);return q},insert(){return q},async single(){return table==="catalog_tracks"?{data:{id:"track",user_id:owner,title:"QA"},error:null}:{data:emptyInsert?null:{id:"asset"},error:insertError?{message:"not saved"}:null}}};return q}};
class AudioStorageUnavailableError extends Error{}
// Model a successful owner-scoped legacy workspace read, not a guard bypass.
const originalFrom=sb.from.bind(sb);
sb.from=((table:string)=>table==="project_workspaces"?{select:()=>({eq:()=>({maybeSingle:async()=>({data:null,error:null})})})}:originalFrom(table)) as typeof sb.from;
mock.module("../lib/supabase/server.ts",{namedExports:{createServiceClient:()=>sb,getRequestUser:async()=>({id:"qa"}),isSupabaseConfigured:()=>true}});
mock.module("../lib/catana/storage.ts",{namedExports:{AudioStorageUnavailableError,ensureAudioBucket:async()=>"catalog-audio",getUserStorageQuota:async()=>({usedBytes:0,limitBytes:1000}),adjustUserStorageUsed:async()=>{quotaUpdates++;return 0}}});
const {POST}=await import("../app/api/catalog/[id]/assets/route.ts");
const call=(size=4)=>{const body=new FormData();body.set("file",new Blob(["x".repeat(size)],{type:"application/pdf"}),"qa.pdf");body.set("asset_type","contract_pdf");return POST(new NextRequest("https://example.com/api/catalog/track/assets",{method:"POST",body}),{params:{id:"track"}})};
test("failed or unconfirmed asset records roll back uploaded storage without claiming success",async()=>{
 emptyInsert=true;assert.equal((await call()).status,502);emptyInsert=false;
 insertError=true;assert.equal((await call()).status,502);insertError=false;
 assert.equal(uploads,2);assert.equal(removals,2);assert.equal(quotaUpdates,0);
 assert.equal((await call()).status,201);assert.equal(quotaUpdates,1);
});
test("empty files and foreign tracks cannot upload assets",async()=>{
 const before=uploads;assert.equal((await call(0)).status,422);owner="other";assert.equal((await call()).status,404);owner="qa";assert.equal(uploads,before);assert.ok(scopes.some(([k,v])=>k==="user_id"&&v==="qa"));
});

import test,{mock} from "node:test";
import assert from "node:assert/strict";
import {NextRequest} from "next/server";
let owner="qa",signedIn=true,storageError=false,storageThrows=false,emptyDelete=false,dbError=false;
let deleteCount=0,quotaCount=0;const scopes:any[]=[];
const track={id:"track",get user_id(){return owner},audio_file_url:"qa/audio.wav",audio_file_size:100,metadata:{}};
const sb={storage:{from(){return{async remove(){if(storageThrows)throw Error("offline");return{error:storageError?{message:"no"}:null}}}}},from(table:string){let deleting=false;const q:any={select(){return q},eq(k:string,v:unknown){scopes.push([k,v]);return q},delete(){deleting=true;deleteCount++;return q},async single(){return deleting?{data:emptyDelete?null:{id:"track"},error:dbError?{message:"db"}:null}:{data:track,error:null}}};return q}};
// Model a successful owner-scoped legacy workspace read, not a guard bypass.
const originalFrom=sb.from.bind(sb);
sb.from=((table:string)=>table==="project_workspaces"?{select:()=>({eq:()=>({maybeSingle:async()=>({data:null,error:null})})})}:originalFrom(table)) as typeof sb.from;
mock.module("../lib/supabase/server.ts",{namedExports:{createServiceClient:()=>sb,getRequestUser:async()=>signedIn?{id:"qa"}:null,isSupabaseConfigured:()=>true}});
mock.module("../lib/catana/storage.ts",{namedExports:{adjustUserStorageUsed:async()=>{quotaCount++;return 0},CATALOG_AUDIO_BUCKET:"catalog-audio"}});
const {DELETE}=await import("../app/api/catalog/[id]/route.ts");
const call=()=>DELETE(new NextRequest("https://example.com/api/catalog/track",{method:"DELETE"}),{params:{id:"track"}});
test("storage failures retain the catalog row and do not change quota",async()=>{
 storageError=true;assert.equal((await call()).status,502);storageError=false;
 storageThrows=true;assert.equal((await call()).status,502);storageThrows=false;
 assert.equal(deleteCount,0);assert.equal(quotaCount,0);
});
test("delete needs owner authority and a returned deletion confirmation",async()=>{
 signedIn=false;assert.equal((await call()).status,401);signedIn=true;
 owner="other";assert.equal((await call()).status,404);owner="qa";
 emptyDelete=true;assert.equal((await call()).status,502);emptyDelete=false;
 dbError=true;assert.equal((await call()).status,502);dbError=false;
 assert.equal(quotaCount,0);
 const res=await call();assert.equal(res.status,200);assert.deepEqual(await res.json(),{success:true,deletedId:"track"});assert.equal(quotaCount,1);
 assert.ok(scopes.filter(([k,v])=>k==="user_id"&&v==="qa").length>=5);
});

test("a corrupted cross-owner audio reference cannot remove storage or the record",async()=>{
 const before=deleteCount;track.audio_file_url="other/audio.wav";assert.equal((await call()).status,409);assert.equal(deleteCount,before);track.audio_file_url="qa/audio.wav";
});

import test,{mock} from "node:test";
import assert from "node:assert/strict";
import {NextRequest} from "next/server";
let owner="qa",path:string|null="qa/song.wav",bucket="catalog-audio",signCalls=0,primaryFails=false;const scopes:any[]=[];
const sb={from(){const q:any={select(){return q},eq(k:string,v:string){scopes.push([k,v]);return q},async single(){return{data:{id:"track",user_id:owner,audio_file_url:path,metadata:{storage_bucket:bucket}},error:null}}};return q},storage:{from(selectedBucket:string){return{async createSignedUrl(){signCalls++;if(primaryFails&&selectedBucket==="catalog-audio")return{data:null,error:{message:"missing"}};return{data:{signedUrl:"https://example.com/signed-audio"},error:null}}}}}};
// Model a successful owner-scoped legacy workspace read, not a guard bypass.
const originalFrom=sb.from.bind(sb);
sb.from=((table:string)=>table==="project_workspaces"?{select:()=>({eq:()=>({maybeSingle:async()=>({data:null,error:null})})})}:originalFrom(table)) as typeof sb.from;
mock.module("../lib/supabase/server.ts",{namedExports:{createServiceClient:()=>sb,getRequestUser:async()=>({id:"qa"}),isSupabaseConfigured:()=>true}});
mock.module("../lib/catana/storage.ts",{namedExports:{CATALOG_AUDIO_BUCKET:"catalog-audio"}});
const {GET}=await import("../app/api/catalog/audio/[id]/route.ts");const call=(query="")=>GET(new NextRequest("https://example.com/api/catalog/audio/track"+query),{params:{id:"track"}});
test("audio signing refuses foreign records, foreign paths and unsupported buckets",async()=>{
 owner="other";assert.equal((await call()).status,403);owner="qa";
 path="other/song.wav";assert.equal((await call()).status,409);path="qa/song.wav";
 bucket="private-documents";assert.equal((await call()).status,409);bucket="catalog-audio";
 assert.equal(signCalls,0);
 const res=await call();assert.equal(res.status,200);assert.equal(signCalls,1);assert.ok(scopes.some(([k,v])=>k==="user_id"&&v==="qa"));
});

test("a fallback audio bucket preserves direct playback and download redirects",async()=>{
 primaryFails=true;const stream=await call("?stream=1");assert.equal(stream.status,307);assert.equal(stream.headers.get("location"),"https://example.com/signed-audio");
 const json=await call();assert.equal(json.status,200);assert.deepEqual(await json.json(),{signedUrl:"https://example.com/signed-audio"});primaryFails=false;
});

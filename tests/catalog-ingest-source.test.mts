import test, {mock} from "node:test";
import assert from "node:assert/strict";
import type {SupabaseClient} from "@supabase/supabase-js";
let body=Buffer.from('<html><title>A streaming page, not audio</title></html>');
mock.module("../lib/catana/safe-remote-fetch.ts",{namedExports:{safeRemoteFetch:async()=>({status:200,headers:{"content-type":"text/html"},body})}});
mock.module("../lib/catana/typesafe.ts",{namedExports:{evaluateCatanaTrack:async()=>{throw Error("must not evaluate non-audio")}}});
mock.module("../lib/catana/storage.ts",{namedExports:{ALLOWED_AUDIO_MIMES:[],getUserStorageQuota:async()=>{throw Error("must not check storage for non-audio")},ensureAudioBucket:async()=>{throw Error("must not create storage for non-audio")},adjustUserStorageUsed:async()=>{throw Error("must not change quota for non-audio")}}});
const {ingestCatalogueFileByUrl,IngestInputError}=await import("../lib/catana/ingest");
const sb={from:()=>{throw Error("must not write non-audio")}} as unknown as SupabaseClient;
// Model a successful owner-scoped legacy workspace read, not a guard bypass.
const originalFrom=sb.from.bind(sb);
sb.from=((table:string)=>table==="project_workspaces"?{select:()=>({eq:()=>({maybeSingle:async()=>({data:null,error:null})})})}:originalFrom(table)) as typeof sb.from;
test("a successful HTML response is rejected before storage, rights evaluation or catalog writes",async()=>{
 await assert.rejects(()=>ingestCatalogueFileByUrl(sb,"qa",{file_url:"https://example.com/track"}),e=>e instanceof IngestInputError && /did not return supported audio/.test(e.message));
});
test("unsupported text with an audio filename is still rejected",async()=>{
 body=Buffer.from('not an audio master');
 await assert.rejects(()=>ingestCatalogueFileByUrl(sb,"qa",{file_url:"https://example.com/master.mp3"}),e=>e instanceof IngestInputError && /did not return supported audio/.test(e.message));
});

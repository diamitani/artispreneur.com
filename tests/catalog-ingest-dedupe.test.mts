import test, {mock} from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {makeWav} from "./helpers/wav-fixtures";
import {fakeSupabase} from "./helpers/fake-supabase";
let body=makeWav(()=>0,{seconds:3}), status=200, adjusts=0, uploads=0, removes=0, evaluations=0, webhooks=0;
mock.module("../lib/catana/safe-remote-fetch.ts",{namedExports:{safeRemoteFetch:async()=>({status,headers:{"content-type":"audio/wav"},body})}});
mock.module("../lib/catana/typesafe.ts",{namedExports:{evaluateCatanaTrack:async()=>{evaluations++;return {completenessScorePercent:25,completenessTier:"Draft",recommendations:[],isMock:false}}}});
mock.module("../lib/catana/storage.ts",{namedExports:{ALLOWED_AUDIO_MIMES:[],getUserStorageQuota:async()=>({usedBytes:0,limitBytes:9999999}),ensureAudioBucket:async()=>"audio",adjustUserStorageUsed:async()=>{adjusts++;return body.length}}});
mock.module("../lib/catana/webhook.ts",{namedExports:{dispatchCatalogueWebhook:async()=>{webhooks++}}});
const {ingestCatalogueFileByUrl}=await import("../lib/catana/ingest");
const {digestTrackId}=await import("../lib/catana/read-digest");
function database(){const db=fakeSupabase();(db.client as any).storage={from:()=>({upload:async()=>{uploads++;return{error:null}},remove:async()=>{removes++;return{error:null}}})};return db;}
test("URL ingestion shares direct-upload canonical full-byte IDs, preserves saved context and avoids repeat effects",async()=>{
 const db=database(), input={file_url:"https://example.com/master.wav",song_context:{recording_title:"Original title",primary_artist:"Original artist"},destination:{webhook_url:"https://example.com/hook"}};
 const before=[uploads,adjusts,evaluations,webhooks];const a=await ingestCatalogueFileByUrl(db.client,"owner",input);
 const b=await ingestCatalogueFileByUrl(db.client,"owner",{...input,song_context:{recording_title:"Do not overwrite",primary_artist:"Do not overwrite"}});
 assert.equal(a.catalogue_match?.match_status,"created_new");assert.equal(b.catalogue_match?.match_status,"matched");assert.equal(a.track?.id,digestTrackId("owner",createHash("sha256").update(body).digest("hex")));assert.equal(b.track?.title,"Original title");assert.equal(b.extracted_metadata.artist.value,"Original artist");assert.equal(db.tables.catalog_tracks.length,1);assert.deepEqual([uploads,adjusts,evaluations,webhooks],before.map(n=>n+1));
 // A different owner cannot reuse this owner's row.
 const c=await ingestCatalogueFileByUrl(db.client,"other-owner",input);assert.notEqual(c.track?.id,a.track?.id);assert.equal(db.tables.catalog_tracks.length,2);
});
test("a dry run creates no storage, row, quota or webhook effects",async()=>{
 const db=database(), before=[uploads,adjusts,webhooks];await ingestCatalogueFileByUrl(db.client,"owner",{file_url:"https://example.com/master.wav",options:{dry_run:true}});assert.equal(db.tables.catalog_tracks.length,0);assert.deepEqual([uploads,adjusts,webhooks],before);
});
test("a partial response cannot be registered as a complete-file hash",async()=>{
 status=206;await assert.rejects(()=>ingestCatalogueFileByUrl(database().client,"owner",{file_url:"https://example.com/master.wav"}),/HTTP 206/);status=200;
});
test("concurrent canonical insert conflict reads only owner winner and removes only newly staged bytes",async()=>{
 const hash=createHash("sha256").update(body).digest("hex"),winner={id:digestTrackId("owner",hash),user_id:"owner",title:"Winner",audio_file_size:body.length,metadata:{artist:"Saved artist"}};
 let lookups=0;const db=database(), original=db.client.from.bind(db.client);
 db.client.from=((table:string)=>{if(table!=="catalog_tracks")return original(table);const q:any={select(){return q},eq(){return q},insert(){return q},async maybeSingle(){return{data:++lookups===1?null:winner,error:null}},async single(){return{data:null,error:{code:"23505",message:"duplicate"}}}};return q;}) as any;
 const before=[adjusts,webhooks,removes];const result=await ingestCatalogueFileByUrl(db.client,"owner",{file_url:"https://example.com/master.wav"});assert.equal(result.track?.title,"Winner");assert.equal(result.catalogue_match?.match_status,"matched");assert.deepEqual([adjusts,webhooks,removes],[before[0],before[1],before[2]+1]);
});

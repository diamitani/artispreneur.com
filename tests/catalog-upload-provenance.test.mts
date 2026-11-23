import {createHash} from "node:crypto";
import test,{mock} from "node:test";
import assert from "node:assert/strict";
mock.module("server-only",{namedExports:{}});
mock.module("../lib/catana/typesafe.ts",{namedExports:{evaluateCatanaTrack:async()=>({completenessScorePercent:25,completenessTier:"Draft",recommendations:[],isMock:false})}});
mock.module("../lib/catana/storage.ts",{namedExports:{adjustUserStorageUsed:async()=>100,formatBytes:(n:number)=>`${n} bytes`}});
const {finalizeCatalogUpload}=await import("../lib/catana/finalize-upload");
import {makeWav} from "./helpers/wav-fixtures";
import {fakeSupabase} from "./helpers/fake-supabase";
test("upload form overrides retain artist provenance and remove stale missing fields",async()=>{
 const db=fakeSupabase();const head=makeWav(()=>0,{seconds:3});
 const result=await finalizeCatalogUpload({sb:db.client,userId:"owner",bucketName:"test",storagePath:"owner/fixture.wav",fileName:"original.wav",mimeType:"audio/wav",sizeBytes:head.length,head,sha256:createHash("sha256").update(head).digest("hex"),title:"Confirmed title",artist:"Confirmed artist",isrc:"USAAA2600001",status:"draft",quota:{usedBytes:0,limitBytes:999999} as never});
 assert.equal(result.ok,true);
 const row:any=db.tables.catalog_tracks[0];
 assert.equal(row.metadata.extraction.sources.title,"artist");assert.equal(row.metadata.extraction.sources.artist,"artist");assert.equal(row.metadata.extraction.sources.isrc,"artist");
 assert.equal(row.metadata.extraction.missing.includes("artist"),false);assert.equal(row.metadata.extraction.missing.includes("ISRC"),false);
 assert.equal(row.metadata.rights.status,"unverified");assert.equal(row.sync_ready,false);
 if(result.ok){assert.equal(result.storage.formattedUsed,"100 bytes");assert.equal(result.storage.formattedRemaining,"999899 bytes");assert.equal(result.storage.percentUsed,0);assert.equal(result.storage.isOverLimit,false);}
 if(result.ok)assert.doesNotMatch(result.extraction.nextFixes.join(" "),/primary artist|Get the ISRC/);
});

test("identical full bytes return the existing row without replacing metadata or increasing count",async()=>{
 const db=fakeSupabase();const head=makeWav(()=>0,{seconds:3});const hash=createHash("sha256").update(head).digest("hex");
 const input={sb:db.client,userId:"owner",bucketName:"test",storagePath:"owner/fixture.wav",fileName:"original.wav",mimeType:"audio/wav",sizeBytes:head.length,head,sha256:hash,status:"draft" as const,quota:{usedBytes:0,limitBytes:999999} as never};
 const a=await finalizeCatalogUpload({...input,title:"original"});const b=await finalizeCatalogUpload({...input,title:"must not overwrite"});
 assert.equal(a.ok,true);assert.equal(b.ok,true);assert.equal(db.tables.catalog_tracks.length,1);assert.equal(db.tables.catalog_tracks[0].title,"original");
 assert.equal((db.tables.catalog_tracks[0].metadata as any).hash_scope,"full-file-sha256");
});
test("a concurrent duplicate insert reuses the owner-scoped primary-key winner",async()=>{
 const head=makeWav(()=>0,{seconds:3}),hash=createHash("sha256").update(head).digest("hex");let reads=0,removed=0;
 const winner={id:"winner",user_id:"owner",audio_file_url:"owner/winner.wav"};
 const sb={storage:{from:()=>({remove:async()=>{removed++;return{error:null}}})},from(){let insertion=false;const q:any={select(){return q},eq(){return q},insert(){insertion=true;return q},async maybeSingle(){reads++;return{data:reads===1?null:winner,error:null}},async single(){return{data:null,error:insertion?{code:"23505"}:null}}};return q}} as any;
 const result=await finalizeCatalogUpload({sb,userId:"owner",bucketName:"test",storagePath:"owner/loser.wav",fileName:"same.wav",mimeType:"audio/wav",sizeBytes:head.length,head,sha256:hash,status:"draft",quota:{usedBytes:0,limitBytes:999999} as never});
 assert.equal(result.ok,true);if(result.ok)assert.equal(result.track.id,"winner");assert.equal(removed,1);assert.equal(reads,2);
});

import test,{mock} from "node:test";
import assert from "node:assert/strict";
mock.module("server-only",{namedExports:{}});
mock.module("../lib/catana/typesafe.ts",{namedExports:{evaluateCatanaTrack:async()=>({completenessScorePercent:25,completenessTier:"Draft",recommendations:[],isMock:false})}});
mock.module("../lib/catana/storage.ts",{namedExports:{adjustUserStorageUsed:async()=>100}});
const {finalizeCatalogUpload}=await import("../lib/catana/finalize-upload");
import {makeWav} from "./helpers/wav-fixtures";
import {fakeSupabase} from "./helpers/fake-supabase";
test("upload form overrides retain artist provenance and remove stale missing fields",async()=>{
 const db=fakeSupabase();const head=makeWav(()=>0,{seconds:3});
 const result=await finalizeCatalogUpload({sb:db.client,userId:"owner",bucketName:"test",storagePath:"owner/fixture.wav",fileName:"original.wav",mimeType:"audio/wav",sizeBytes:head.length,head,title:"Confirmed title",artist:"Confirmed artist",isrc:"USAAA2600001",status:"draft",quota:{limitBytes:999999} as never});
 assert.equal(result.ok,true);
 const row:any=db.tables.catalog_tracks[0];
 assert.equal(row.metadata.extraction.sources.title,"artist");assert.equal(row.metadata.extraction.sources.artist,"artist");assert.equal(row.metadata.extraction.sources.isrc,"artist");
 assert.equal(row.metadata.extraction.missing.includes("artist"),false);assert.equal(row.metadata.extraction.missing.includes("ISRC"),false);
 assert.equal(row.metadata.rights.status,"unverified");assert.equal(row.sync_ready,false);
 if(result.ok)assert.doesNotMatch(result.extraction.nextFixes.join(" "),/primary artist|Get the ISRC/);
});

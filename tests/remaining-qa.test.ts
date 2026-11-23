import {directoryIdentitySafe} from "../lib/directory-identity";
import test from "node:test";
import assert from "node:assert/strict";
import {readObjectDigest,digestTrackId} from "../lib/catana/read-digest";
import {catalogScopeError} from "../lib/catana/workspace-safety";
import {fakeSupabase} from "./helpers/fake-supabase";
import {catalogReadFile,sourceBoundCatalogRead} from "../lib/catana/source-bound-read";
test("full digest distinguishes equal-length equal-header files by their last byte",async()=>{
 const old=global.fetch;
 try{
  global.fetch=async()=>new Response(Buffer.from([1,2,3,4]),{headers:{"content-length":"4"}});
  const a=await readObjectDigest("https://example.com/audio",10,2);
  global.fetch=async()=>new Response(Buffer.from([1,2,3,5]),{headers:{"content-length":"4"}});
  const b=await readObjectDigest("https://example.com/audio",10,2);
  assert.deepEqual(a.head,b.head);assert.equal(a.size,b.size);assert.notEqual(a.sha256,b.sha256);
  assert.equal(digestTrackId("a",a.sha256),digestTrackId("a",a.sha256));assert.notEqual(digestTrackId("a",a.sha256),digestTrackId("b",a.sha256));
  for(const response of [new Response("abcd",{status:206}),new Response("abcd",{headers:{"content-length":"9"}}),new Response("abcdefghijk"),new Response("")]){
   global.fetch=async()=>response;await assert.rejects(()=>readObjectDigest("https://example.com/audio",10,2));
  }
 }finally{global.fetch=old;}
});
test("catalog guard checks only the owner workspace and fails closed on ambiguity and errors",async()=>{
 const db=fakeSupabase({project_workspaces:[{user_id:"other",agent_setup:{rostrRuntime:{workspaces:[{},{}]}}}]});
 assert.equal(await catalogScopeError(db.client,"owner"),null);
 for(const workspaces of [[{},{}],[{mode:"enterprise"}],[{rosterArtists:[{},{}]}],[{rosterSeats:2}]]){
  db.tables.project_workspaces=[{user_id:"owner",agent_setup:{rostrRuntime:{workspaces}}}];assert.equal((await catalogScopeError(db.client,"owner"))?.status,409);
 }
 const missing=fakeSupabase({},["project_workspaces"]);assert.equal((await catalogScopeError(missing.client,"owner"))?.status,503);
 assert.equal((await catalogScopeError({from(){throw Error("offline")}} as any,"owner"))?.status,503);
});
test("saved catalog reads separate fields from fresh analysis and cannot assign unknown rights",()=>{
 assert.equal(catalogReadFile("Read QA-Tone-Nov19.wav from my catalog"),"QA-Tone-Nov19.wav");
 assert.equal(catalogReadFile("Upload QA-Tone-Nov19.wav to my catalog"),null);
 const text=sourceBoundCatalogRead([{id:"a",title:"QA Tone Nov19",audio_file_size:123,metadata:{}}],"QA-Tone-Nov19.wav");
 assert.match(text,/not a fresh audio analysis/);assert.match(text,/not supplied\/unknown/);assert.match(text,/no master percentage/);assert.match(text,/One pitch does not establish major\/minor/);
 assert.doesNotMatch(text,/master: 100%/);assert.match(sourceBoundCatalogRead([],"missing.wav"),/No saved catalog record/);
});

test("conflicting imports never expose mismatched contact or location as an outreach target",()=>{
 const source={id:"8ac66dfd-6d7d-4065-bee9-476d65ee0cfa",city:"wrong",contact_email:"wrong@example.com",verified:true};
 const safe=directoryIdentitySafe(source);assert.equal(safe.contact_email,null);assert.equal(safe.city,null);assert.equal(safe.verified,false);assert.equal(source.city,"wrong");
 assert.equal(directoryIdentitySafe({...source,id:"ordinary"}).contact_email,"wrong@example.com");
});

import test, {mock} from "node:test";
import assert from "node:assert/strict";
mock.module("server-only", {namedExports:{}});
const {createSplitSheetTool}=await import("../app/api/chat/tools");
import {fakeSupabase} from "./helpers/fake-supabase";
const input={workTitle:"QA unsigned review",publishingSplits:[{contributor_name:"QA Writer",role:"Songwriter",total_composition_share_percent:100}],masterSplits:[{contributor_name:"QA Artist",role:"Artist",ownership_percent:100}]};
type Executable={execute?:(value:never,options:never)=>unknown};
const run=(tool:unknown,value:Record<string,unknown>)=>(tool as Executable).execute!(value as never,{toolCallId:"qa",messages:[]} as never) as Promise<Record<string,any>>;
test("generate_document returns the actual unsigned HTML and no unpersisted catalog link",async()=>{
 const result=await run(createSplitSheetTool(),{...input,trackId:"not-saved",action:"generate_document"});
 assert.equal(result.action_completed,"generate_document");assert.equal(result.signed,false);
 assert.equal(result.catalog_saved,false);assert.equal(result.library_saved,false);assert.equal(result.view_url,undefined);
 assert.match(result.document_markdown,/# QA unsigned review/);assert.doesNotMatch(result.document_markdown,/<!DOCTYPE/);
 assert.match(result.document_html,/QA unsigned review/);assert.match(result.document_html,/unsigned review draft/);assert.match(result.document_html,/Not supplied/);
 assert.match(result.next_steps.join(" "),/no envelope has been sent/);
});
test("save_draft without authenticated catalog storage fails rather than claiming success",async()=>{
 const result=await run(createSplitSheetTool(),{...input,action:"save_draft"});
 assert.equal(result.status,"failed");assert.equal(result.action_completed,null);
});
test("save_draft confirms an owned row and cannot write another artist's row",async()=>{
 const db=fakeSupabase({catalog_tracks:[{id:"track-a",user_id:"owner",metadata:{keep:"yes"}},{id:"track-b",user_id:"other",metadata:{keep:"foreign"}}]});
 const gate={sb:db.client,userId:"owner",access:{} as never};
 const ok=await run(createSplitSheetTool(undefined,gate),{...input,trackId:"track-a",action:"save_draft"});
 assert.equal(ok.catalog_saved,true);assert.equal(ok.view_url,"/api/catalog/splits/track-a/document");
 assert.equal(db.tables.catalog_tracks[0].metadata.keep,"yes");
 const blocked=await run(createSplitSheetTool(undefined,gate),{...input,trackId:"track-b",action:"save_draft"});
 assert.equal(blocked.action_completed,null);assert.equal(blocked.status,"failed");
 assert.deepEqual(db.tables.catalog_tracks[1].metadata,{keep:"foreign"});
});
test("validate_only distinguishes correct totals from ownership and signature evidence",async()=>{
 const result=await run(createSplitSheetTool(),{...input,action:"validate_only"});
 assert.equal(result.valid,true);assert.match(result.recommendation,/does not verify ownership/);assert.ok(result.missing_signers.length);
});

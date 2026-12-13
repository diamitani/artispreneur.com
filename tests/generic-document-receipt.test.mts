import test, {mock} from "node:test";
import assert from "node:assert/strict";
mock.module("server-only", {namedExports:{}});
const chatTools = import("../app/api/chat/tools");
import {fakeSupabase} from "./helpers/fake-supabase";
const input = { title:"QA calendar", type:"doc", format:"markdown", content:"# June posting schedule\n\nJune 2: share the studio photo. June 5: share the confirmed title. Do not publish without review." } as const;
const execute=(tool:unknown)=>(tool as {execute: (i:unknown, opts:unknown)=>Promise<Record<string,unknown>>}).execute(input,{toolCallId:"qa",messages:[]});

test("the generic document tool explicitly reports a persisted draft only after an owned item is saved", async()=>{
  const db=fakeSupabase();
  const desk={sb:db.client,userId:"qa-owner",deskId:"desk",deskName:"Manager",conversationId:null};
  const result=await execute((await chatTools).createDocumentTool(desk,undefined,{costFree:true}));
  assert.equal(result.saved,true);
  assert.equal(result.item_id,db.tables.desk_items[0].id);
  assert.equal(db.tables.desk_items[0].user_id,"qa-owner");
  assert.equal(db.tables.desk_items[0].body,input.content);
});

test("a generated document card with no Library write is not reported as saved", async()=>{
  const result=await execute((await chatTools).createDocumentTool(undefined,undefined,{costFree:true}));
  assert.equal(result.saved,false);
  assert.equal(result.item_id,undefined);
  assert.ok(result.document_id);
});

test("a failed Library write still returns the draft for this chat, without a save claim", async()=>{
  const db=fakeSupabase({},["desk_items"]);
  const desk={sb:db.client,userId:"qa-owner",deskId:"desk",deskName:"Manager",conversationId:null};
  const result=await execute((await chatTools).createDocumentTool(desk,undefined,{costFree:true}));
  assert.equal(result.saved,false);
  assert.equal(result.item_id,undefined);
  assert.match(String(result.note),/No Library save was confirmed/);
  assert.equal(result.content,input.content);
});

test("the final-answer stream says saved only when the actual generic tool confirms its write", async()=>{
  const {withEmptyReplyNotice}=await import('../lib/agent/empty-reply');
  const db=fakeSupabase();
  const desk={sb:db.client,userId:"qa-owner",deskId:"desk",deskName:"Manager",conversationId:null};
  for(const saving of [true,false]){
    const output=await execute((await chatTools).createDocumentTool(saving?desk:undefined,undefined,{costFree:true}));
    const source=new ReadableStream<import('ai').UIMessageChunk>({start(c){
      c.enqueue({type:'tool-output-available',toolCallId:'fixture-save',output});
      c.enqueue({type:'finish'}); c.close();
    }});
    let text='';
    const r=source.pipeThrough(withEmptyReplyNotice()).getReader();
    for(;;){const {done,value}=await r.read();if(done)break;if(value.type==='text-delta')text+=value.delta;}
    assert.equal(text.includes('Saved "QA calendar" as a draft.'),saving);
  }
});

import test,{mock} from 'node:test';
import assert from 'node:assert/strict';
mock.module('server-only',{namedExports:{}});
const {createBioDocumentTool}=await import('../app/api/chat/tools');
const {fakeSupabase}=await import('./helpers/fake-supabase');
const source='Vale Circuit is a songwriter and producer in Chicago making instrumental electronic music.';
const run=(tool:any,value:any)=>tool.execute(value,{toolCallId:'qa',messages:[],context:{}});
test('compact bio completes one actual save without model-generated document JSON',async()=>{
 const db=fakeSupabase();
 const tool=createBioDocumentTool(source,{sb:db.client,userId:'qa-owner',deskId:'qa-desk',deskName:'Manager',conversationId:null});
 const result=await run(tool,{artistName:'Vale Circuit',roles:'songwriter and producer',city:'Chicago',genre:'instrumental electronic music'});
 assert.ok(result.item_id);assert.equal(db.tables.desk_items.length,1);assert.equal(db.tables.desk_items[0].user_id,'qa-owner');
 assert.match(result.content,/shorter factual draft/);assert.match(result.content,/## Press bio/);
});
test('unsupported biography does not save or claim success',async()=>{
 const db=fakeSupabase();
 const result=await run(createBioDocumentTool(source,{sb:db.client,userId:'qa-owner',deskId:'qa-desk',deskName:'Manager',conversationId:null}),{artistName:'Vale Circuit',city:'Paris'});
 assert.equal(result.saved,false);assert.ok(result.error);assert.equal(db.tables.desk_items?.length??0,0);
});

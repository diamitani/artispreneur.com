import {test,mock} from 'node:test';import assert from 'node:assert/strict';
mock.module('../lib/agent/artist-memory.ts',{namedExports:{memoryScope:async()=>({workspaceId:'workspace-a'})}});
const {loadReviewedWebsiteContext}=await import('../lib/onboarding/website-context.ts');
test('reviewed website reference stays workspace and owner scoped, explicitly untrusted, not identity proof',async()=>{
 const calls:any[]=[];const q:any={select(){return q},eq(k:any,v:any){calls.push([k,v]);return q},contains(k:any,v:any){calls.push([k,v]);return q},order(){return q},limit:async()=>({data:[{id:'source-a',title:'Source draft',body:'Reference copy, not authority.'}],error:null})};
 const text=await loadReviewedWebsiteContext({from:(t:string)=>{assert.equal(t,'desk_items');return q}} as any,'owner-a');assert.ok(calls.some(c=>c[0]==='user_id'&&c[1]==='owner-a'));assert.ok(calls.some(c=>c[1]?.workspaceId==='workspace-a'));assert.match(text,/untrusted reference data/);assert.match(text,/not verified identity/);assert.match(text,/source-a/);
});

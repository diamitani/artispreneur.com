import {test,mock} from 'node:test';
import assert from 'node:assert/strict';
import {NextResponse} from 'next/server';
import {emptyIntakeAnswers} from '../lib/intake.ts';
let signedIn=true,multi=false;
const saved=new Map<string,any>();const filters:any[]=[];
const profile={...emptyIntakeAnswers(),artistName:'QA artist',genre:'Jazz',careerStage:'New',primaryGoal:'Release EP',version:1,completedAt:'2026-11-18'};
const sb={from(table:string){let mode='read',rows:any[]=[];const q:any={select(){return q;},eq(k:string,v:unknown){filters.push([table,k,v]);return q;},order(){return q;},limit(){return q;},upsert(r:any[]){mode='write';rows=r;return q;},maybeSingle:async()=>({data:table==='profiles'?{intake:profile}:{id:'desk-a'},error:null}),then(resolve:any){if(mode==='write'){const inserted=rows.filter(r=>!saved.has(r.id));inserted.forEach(r=>saved.set(r.id,r));resolve({data:inserted.map(r=>({id:r.id})),error:null});}else resolve({data:[],error:null});}};return q;}};
mock.module('../lib/desks/server.ts',{namedExports:{deskContext:async()=>signedIn?{user:{id:'artist-a'},sb}:NextResponse.json({error:'Sign in'},{status:401}),ensureDefaultDesks:async()=>null,dbError:()=>NextResponse.json({error:'db'},{status:503})}});
mock.module('../lib/agent/artist-memory.ts',{namedExports:{memoryScope:async()=>({workspaceId:'workspace-a',workspaceName:'QA workspace'})}});
mock.module('../lib/rostr/workspaces.ts',{namedExports:{loadUserWorkspaces:async()=>({workspaces:multi?[{mode:'independent'},{mode:'independent'}]:[{mode:'independent'}]})}});
const {GET,POST}=await import('../app/api/onboarding/starter-pack/route.ts');
const request=(body:unknown)=>new Request('https://example.com/api/onboarding/starter-pack',{method:'POST',body:JSON.stringify(body)});
test('preview is read-only; save creates five outputs and scoped reviewed memory atomically and is idempotent',async()=>{
 const preview=await(await GET()).json();assert.equal(saved.size,0);assert.equal(preview.outputs.length,5);
 assert.equal((await POST(request({digest:preview.digest,reviewed:false}))).status,400);
 assert.equal((await POST(request({digest:'stale',reviewed:true}))).status,409);assert.equal(saved.size,0);
 const result=await(await POST(request({digest:preview.digest,reviewed:true}))).json();assert.equal(result.created,6);assert.equal(saved.size,6);
 assert.ok([...saved.values()].every(r=>r.user_id==='artist-a'&&r.payload.workspaceId==='workspace-a'));
 const memory=[...saved.values()].find(r=>r.payload.memoryKind);assert.equal(memory.payload.memoryWorkspaceId,'workspace-a');
 assert.equal((await(await POST(request({digest:preview.digest,reviewed:true}))).json()).created,0);
 assert.ok(filters.some(f=>f[0]==='catalog_tracks'&&f[1]==='user_id'&&f[2]==='artist-a'));
});
test('anonymous and multi-workspace callers cannot generate or save a shared-catalog snapshot',async()=>{
 signedIn=false;assert.equal((await GET()).status,401);signedIn=true;multi=true;assert.equal((await GET()).status,409);multi=false;
});

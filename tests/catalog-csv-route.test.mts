import {test,mock} from 'node:test';import assert from 'node:assert/strict';import {NextResponse} from 'next/server';
let signed=true,multi=false;const saved=new Map<string,any>();const scopes:any[]=[];
const sb={from(table:string){let mode='read',rows:any[]=[];const q:any={select(){return q;},eq(k:string,v:unknown){scopes.push([table,k,v]);return q;},order(){return q;},limit(){return q;},upsert(r:any[]){mode='write';rows=r;return q;},then(resolve:any){if(mode==='write'){const added=rows.filter(r=>!saved.has(r.id));added.forEach(r=>saved.set(r.id,r));resolve({data:added.map(r=>({id:r.id})),error:null});}else resolve({data:[...saved.values()].map(({id,title,isrc,duration_seconds})=>({id,title,isrc,duration_seconds})),error:null});}};return q;}};
mock.module('../lib/desks/server.ts',{namedExports:{deskContext:async()=>signed?{user:{id:'artist-a'},sb}:NextResponse.json({error:'auth'},{status:401})}});
mock.module('../lib/rostr/workspaces.ts',{namedExports:{loadUserWorkspaces:async()=>({activeWorkspaceId:'workspace-a',workspaces:multi?[{mode:'independent'},{mode:'independent'}]:[{mode:'independent'}]})}});
const {POST}=await import('../app/api/catalog/import-csv/route.ts');
const req=(b:any)=>new Request('https://example.com/api/catalog/import-csv',{method:'POST',body:JSON.stringify(b)});
const csv='title,isrc,duration,artist,status\nQA actual source,USAAA2600001,180,QA Artist,unreleased';
// Model a successful owner-scoped legacy workspace read, not a guard bypass.
const originalFrom=sb.from.bind(sb);
sb.from=((table:string)=>table==="project_workspaces"?{select:()=>({eq:()=>({maybeSingle:async()=>({data:null,error:null})})})}:originalFrom(table)) as typeof sb.from;
test('preview no writes, reviewed commit real rows, subsequent preview matched no duplicate, owner scoped',async()=>{
 const p=await(await POST(req({csv}))).json();assert.equal(p.counts.create,1);assert.equal(saved.size,0);
 assert.equal((await POST(req({csv,mode:'commit',digest:p.digest,reviewed:false}))).status,409);
 assert.equal((await POST(req({csv,mode:'commit',digest:'stale',reviewed:true}))).status,409);
 const done=await(await POST(req({csv,mode:'commit',digest:p.digest,reviewed:true}))).json();assert.equal(done.imported,1);const row=[...saved.values()][0];assert.equal(row.user_id,'artist-a');assert.equal(row.metadata.source.workspaceId,'workspace-a');assert.equal(row.primary_genre,null);assert.equal(row.sync_ready,false);
 const again=await(await POST(req({csv}))).json();assert.equal(again.counts.create,0);assert.equal(again.counts.matched,1);
 const retry=await(await POST(req({csv,mode:'commit',digest:again.digest,reviewed:true}))).json();assert.equal(retry.imported,0);assert.equal(saved.size,1);assert.ok(scopes.some(s=>s[1]==='user_id'&&s[2]==='artist-a'));
});
test('invalid rows block entire batch and anonymous/multi-workspace access denied',async()=>{
 const bad='title,isrc\nUnknown,';const p=await(await POST(req({csv:bad}))).json();assert.equal(p.counts.errors,1);
 assert.equal((await POST(req({csv:bad,mode:'commit',digest:p.digest,reviewed:true}))).status,422);
 signed=false;assert.equal((await POST(req({csv}))).status,401);signed=true;multi=true;assert.equal((await POST(req({csv}))).status,409);multi=false;
});

import {test,mock} from 'node:test';import assert from 'node:assert/strict';import {NextResponse} from 'next/server';
let signed=true,multi=false;const saved:any[]=[];let fetches:string[]=[];const scopes:any[]=[];
process.env.SUPABASE_SERVICE_ROLE_KEY='test-review-secret';
const sb={from(table:string){const q:any={select(){return q;},eq(k:string,v:unknown){scopes.push([table,k,v]);return q;},upsert(row:any){saved.push(row);return q;},maybeSingle:async()=>({data:{id:'desk-a'},error:null}),then(resolve:any){resolve({data:[],count:2,error:null});}};return q;}};
mock.module('../lib/desks/server.ts',{namedExports:{deskContext:async()=>signed?{sb,user:{id:'owner-a'}}:NextResponse.json({error:'auth'},{status:401}),ensureDefaultDesks:async()=>null}});
mock.module('../lib/rostr/workspaces.ts',{namedExports:{loadUserWorkspaces:async()=>({activeWorkspaceId:'workspace-a',workspaces:multi?[{mode:'independent'},{mode:'independent'}]:[{mode:'independent'}]})}});
mock.module('../lib/rate-limit.ts',{namedExports:{takeToken:async()=>({allowed:true})}});
mock.module('../lib/catana/safe-remote-fetch.ts',{namedExports:{safeRemoteFetch:async(url:string)=>{fetches.push(url);return {status:200,finalUrl:url.replace('artist.example/','www.artist.example/'),headers:{'content-type':'text/html'},body:Buffer.from('<title>QA source</title><meta name="description" content="An actual source description of QA music and the artist, not invented by an AI."><a href="/about">About</a>')};}}});
const {POST}=await import('../app/api/onboarding/website/route.ts');
const req=(body:unknown)=>new Request('https://example.com/api/onboarding/website',{method:'POST',body:JSON.stringify(body)});
test('scan reads bounded pages, returns source-bound review token, no save until exact preview approved',async()=>{
 const scan=await(await POST(req({mode:'scan',url:'https://artist.example/'}))).json();assert.equal(saved.length,0);assert.ok(fetches.length<=4);assert.equal(scan.snapshot.url,'https://www.artist.example/');assert.equal(scan.snapshot.fields.bio[0].sourceUrl,'https://www.artist.example/');
 assert.equal((await POST(req({mode:'save',...scan,reviewed:false}))).status,400);
 assert.equal((await POST(req({mode:'save',...scan,snapshot:{...scan.snapshot,title:'tampered'},reviewed:true}))).status,409);assert.equal(saved.length,0);
 assert.equal((await POST(req({mode:'save',...scan,reviewed:true}))).status,200);assert.equal(saved.length,1);assert.equal(saved[0].user_id,'owner-a');assert.equal(saved[0].payload.workspaceId,'workspace-a');assert.equal(saved[0].payload.memoryKind,undefined);assert.match(saved[0].body,/untrusted source data/);assert.ok(scopes.some(s=>s[1]==='user_id'&&s[2]==='owner-a'));
});
test('anonymous and multiple-workspace scans refused; invalid scheme has no network effect',async()=>{
 signed=false;assert.equal((await POST(req({mode:'scan',url:'https://artist.example'}))).status,401);signed=true;multi=true;assert.equal((await POST(req({mode:'scan',url:'https://artist.example'}))).status,409);multi=false;const before=fetches.length;assert.equal((await POST(req({mode:'scan',url:'http://artist.example'}))).status,422);assert.equal(fetches.length,before);
});

test('social intake reads one public profile only and rejects unsupported hosts',async()=>{const before=fetches.length;const r=await POST(req({mode:'scan',sourceType:'social',url:'https://instagram.com/qaartist'}));assert.equal(r.status,200);assert.equal(fetches.length,before+1);const d=await r.json();assert.equal(d.snapshot.sourceType,'social');assert.equal(d.snapshot.pages.length,1);assert.equal((await POST(req({mode:'scan',sourceType:'social',url:'https://other.test/qaartist'}))).status,422);});

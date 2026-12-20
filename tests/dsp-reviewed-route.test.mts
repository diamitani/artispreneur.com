import {test,mock} from 'node:test';import assert from 'node:assert/strict';import {NextResponse} from 'next/server';
process.env.SUPABASE_SERVICE_ROLE_KEY='test-signing';let signed=true,multi=false;const saved=new Map<string,any>();const scopes:any[]=[];const updates:any[]=[];let fetches=0,crawls=0;
const sb={from(table:string){let write:any,patch:any;const where:Record<string,unknown>={};const q:any={
 select(){return q},eq(k:any,v:any){scopes.push([k,v]);where[k]=v;return q},order(){return q},limit(){return q},
 upsert(r:any){write=Array.isArray(r)?r:[r];return q},update(p:any){patch=p;return q},
 then(resolve:any){
  if(write){const added=write.filter((w:any)=>!saved.has(w.id));for(const w of added)saved.set(w.id,structuredClone(w));resolve({data:added.map((w:any)=>({id:w.id})),error:null});}
  else if(patch){const row=saved.get(String(where.id));if(!row||row.user_id!==where.user_id){resolve({data:[],error:null});return;}updates.push({id:where.id,patch});Object.assign(row,structuredClone(patch));resolve({data:[{id:row.id}],error:null});}
  else resolve({data:[...saved.values()].map(r=>structuredClone(r)),error:null});
 }};assert.equal(table,'catalog_tracks');return q}};
mock.module('../lib/desks/server.ts',{namedExports:{deskContext:async()=>signed?{sb,user:{id:'owner-a'}}:NextResponse.json({error:'auth'},{status:401})}});
mock.module('../lib/rostr/workspaces.ts',{namedExports:{loadUserWorkspaces:async()=>({activeWorkspaceId:'workspace-a',workspaces:multi?[{mode:'independent'},{mode:'independent'}]:[{mode:'independent'}]})}});
mock.module('../lib/rate-limit.ts',{namedExports:{takeToken:async()=>({allowed:true})}});
mock.module('../lib/catana/dsp-extractor.ts',{namedExports:{extractDspMetadata:async(url:string)=>{fetches++;
 if(url.includes('spotify'))return {platform:'spotify',url,title:'QA Link Recording',artist:'Me',platformTrackId:url.split('/').pop(),durationSeconds:200,coverArtUrl:'https://img/spotify'};
 return {platform:'youtube',url,title:'QA Link Recording',artist:'Source Channel',platformTrackId:'abcdefghijk',embedHtml:'<script>bad</script>'}}}});
const T=(c:string)=>c.repeat(22);
class CollectionError extends Error{constructor(m:string,readonly status=422){super(m)}}
mock.module('../lib/catana/dsp-collection.ts',{namedExports:{CollectionError,fetchCollection:async(ref:any)=>{crawls++;return {ref,title:'Debut LP',artist:'Me',via:'spotify-embed',complete:true,notes:['note'],tracks:[
 {platform:'spotify',url:`https://open.spotify.com/track/${T('a')}`,platformTrackId:T('a'),title:'Album Opener',artist:'Me',durationSeconds:180,albumTitle:'Debut LP'},
 {platform:'spotify',url:`https://open.spotify.com/track/${T('b')}`,platformTrackId:T('b'),title:'Second Song',artist:'Me',durationSeconds:150,albumTitle:'Debut LP'},
 {platform:'spotify',url:`https://open.spotify.com/track/${T('c')}`,platformTrackId:T('c'),title:'Existing Song',artist:'Me',durationSeconds:210,albumTitle:'Debut LP',coverArtUrl:'https://img/lp'},
 {platform:'spotify',url:`https://open.spotify.com/track/${T('d')}`,platformTrackId:T('d'),title:'Ambiguous',artist:'Me',durationSeconds:100,albumTitle:'Debut LP'},
]}}}});
const {POST}=await import('../app/api/catalog/import-dsp/route.ts');const req=(b:any)=>new Request('https://example.com/api/catalog/import-dsp',{method:'POST',body:JSON.stringify(b)});

test('no mode cannot bypass review; signed exact preview required; repeat source creates no duplicates',async()=>{
 assert.equal((await POST(req({url:'https://youtu.be/abcdefghijk'}))).status,400);assert.equal(saved.size,0);
 const p=await(await POST(req({mode:'preview',url:'https://youtu.be/abcdefghijk'}))).json();assert.equal(p.kind,'track');assert.equal(p.plan.decision,'create');assert.equal(saved.size,0);assert.equal(p.snapshot.source.embedHtml,undefined);
 assert.equal((await POST(req({mode:'commit',...p,reviewed:false}))).status,400);assert.equal((await POST(req({mode:'commit',...p,snapshot:{...p.snapshot,status:'unreleased'},reviewed:true}))).status,409);
 const done=await(await POST(req({mode:'commit',...p,reviewed:true}))).json();assert.equal(done.imported,1);const row=[...saved.values()][0];assert.equal(row.primary_genre,null);assert.equal(row.audio_file_url,null);assert.equal(row.metadata.rights.status,'unverified');assert.equal(row.metadata.source.workspaceId,'workspace-a');assert.equal(row.sync_ready,false);
 const again=await(await POST(req({mode:'preview',url:'https://youtube.com/watch?v=abcdefghijk&t=30'}))).json();assert.equal(again.plan.decision,'matched');const confirm=await(await POST(req({mode:'commit',...again,reviewed:true}))).json();assert.equal(confirm.imported,0);assert.equal(confirm.linked,0);assert.match(confirm.note,/already has this link/);assert.equal(saved.size,1);assert.ok(scopes.some(c=>c[0]==='user_id'&&c[1]==='owner-a'));
});

test('confirming a match on another platform really links it: adds the link and art, keeps the title',async()=>{
 const row=[...saved.values()][0];row.duration_seconds=200;
 const url=`https://open.spotify.com/track/${T('s')}`;
 const p=await(await POST(req({mode:'preview',url}))).json();assert.equal(p.plan.decision,'matched');assert.equal(p.plan.matchedId,row.id);
 const before=updates.length;const done=await(await POST(req({mode:'commit',...p,reviewed:true}))).json();
 assert.equal(done.linked,1);assert.equal(done.imported,0);assert.equal(updates.length,before+1);
 const after=saved.get(row.id);assert.equal(after.dsp_links.spotify,url);assert.equal(after.dsp_links.youtube,'https://www.youtube.com/watch?v=abcdefghijk');assert.equal(after.cover_art_url,'https://img/spotify');assert.equal(after.title,'QA Link Recording');assert.equal(after.metadata.platform_ids.spotify,T('s'));assert.equal(after.metadata.rights.status,'unverified');
 // Confirming again is a no-op.
 const p2=await(await POST(req({mode:'preview',url}))).json();const again=await(await POST(req({mode:'commit',...p2,reviewed:true}))).json();assert.equal(again.linked,0);assert.equal(updates.length,before+1);
});

test('whole album: preview lists every track with a plan; confirm imports the picked ones, links matches, holds ambiguous',async()=>{
 saved.set('existing',{id:'existing',user_id:'owner-a',title:'Existing Song',duration_seconds:210,primary_genre:'Afrobeats',cover_art_url:null,dsp_links:{},metadata:{rights:{status:'verified'}}});
 saved.set('ambig',{id:'ambig',user_id:'owner-a',title:'Ambiguous',duration_seconds:300,dsp_links:{},metadata:{}});
 const p=await(await POST(req({mode:'preview',url:`https://open.spotify.com/album/${T('L')}`}))).json();
 assert.equal(p.kind,'collection');assert.equal(crawls,1);assert.deepEqual(p.summary,{total:4,create:2,matched:1,needs_review:1});
 assert.deepEqual(p.plans.map((x:any)=>x.decision),['create','create','matched','needs_review']);
 // Tampering with the signed list is refused.
 assert.equal((await POST(req({mode:'commit-collection',...p,snapshot:{...p.snapshot,tracks:p.snapshot.tracks.slice(1)},selected:[T('b')],reviewed:true}))).status,409);
 assert.equal((await POST(req({mode:'commit-collection',...p,selected:[],reviewed:true}))).status,400);
 const size=saved.size;
 const done=await(await POST(req({mode:'commit-collection',...p,selected:[T('a'),T('c'),T('d'),'not-in-preview'],reviewed:true}))).json();
 assert.equal(done.imported,1);assert.equal(done.linked,1);assert.equal(done.skipped.length,1);assert.equal(done.skipped[0].title,'Ambiguous');
 assert.equal(saved.size,size+1);
 const created=[...saved.values()].find(r=>r.title==='Album Opener');assert.equal(created.metadata.source.kind,'reviewed-dsp-collection-v1');assert.equal(created.metadata.source.collection.title,'Debut LP');assert.equal(created.metadata.rights.status,'unverified');assert.equal(created.audio_file_url,null);
 assert.equal([...saved.values()].some(r=>r.title==='Second Song'),false,'unticked track not saved');
 const existing=saved.get('existing');assert.equal(existing.dsp_links.spotify,`https://open.spotify.com/track/${T('c')}`);assert.equal(existing.cover_art_url,'https://img/lp');assert.equal(existing.primary_genre,'Afrobeats');assert.equal(existing.metadata.rights.status,'verified');
 // Re-running the same import adds nothing.
 const p2=await(await POST(req({mode:'preview',url:`https://open.spotify.com/album/${T('L')}`}))).json();const again=await(await POST(req({mode:'commit-collection',...p2,selected:[T('a'),T('c')],reviewed:true}))).json();
 assert.equal(again.imported,0);assert.equal(again.linked,0);assert.equal(again.unchanged,2);assert.equal(saved.size,size+1);
});

test('anonymous/multiworkspace/unsupported profile URLs refused before any fetch',async()=>{signed=false;assert.equal((await POST(req({mode:'preview',url:'https://youtu.be/abcdefghijk'}))).status,401);signed=true;multi=true;assert.equal((await POST(req({mode:'preview',url:'https://youtu.be/abcdefghijk'}))).status,409);multi=false;const before=fetches,crawlsBefore=crawls;assert.equal((await POST(req({mode:'preview',url:'https://youtube.com/@artist'}))).status,422);assert.equal((await POST(req({mode:'preview',url:'https://soundcloud.com/artist/sets/album'}))).status,422);assert.equal(fetches,before);assert.equal(crawls,crawlsBefore);});

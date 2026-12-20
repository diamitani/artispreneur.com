import {NextResponse} from 'next/server';
import {z} from 'zod';
import {deskContext} from '@/lib/desks/server';
import {loadUserWorkspaces} from '@/lib/rostr/workspaces';
import {takeToken} from '@/lib/rate-limit';
import {extractDspMetadata} from '@/lib/catana/dsp-extractor';
import {canonicalDspUrl,planDspImport,buildLinkMerge,buildDspTrackRow,type DspExisting,type DspLinkSource} from '@/lib/catana/dsp-import-plan';
import {parseCollectionUrl,describeCollection,MAX_COLLECTION_TRACKS} from '@/lib/catana/dsp-collection-parse';
import {fetchCollection,CollectionError} from '@/lib/catana/dsp-collection';
import {stableStarterId} from '@/lib/onboarding/starter-pack';
import {signSourceSnapshot,verifySourceSnapshot} from '@/lib/onboarding/source-snapshot';

export const runtime='nodejs';
export const maxDuration=60;

/*
 * Streaming-link import, in two steps so nothing is saved without the artist seeing it:
 *   preview  → read the link (one track, or every track on an album / artist profile / playlist),
 *              match each track against the catalog, and return a signed snapshot.
 *   commit / commit-collection → the artist confirmed; save exactly what they saw.
 * A matched track is never overwritten: confirming adds the link and fills empty fields only.
 */

const Status=z.enum(['draft','unreleased','released']);
const Platform=z.enum(['soundcloud','youtube','spotify','apple_music','bandcamp','other']);
const TrackSource=z.object({platform:Platform,url:z.string().max(2000),title:z.string().min(1).max(500),artist:z.string().max(500),coverArtUrl:z.string().max(2000).optional(),durationSeconds:z.number().optional(),platformTrackId:z.string().max(100).optional()});
const CollectionTrack=z.object({platform:z.enum(['spotify','apple_music']),url:z.string().max(2000),platformTrackId:z.string().min(1).max(100),title:z.string().min(1).max(500),artist:z.string().max(500),durationSeconds:z.number().optional(),isrc:z.string().max(20).optional(),explicit:z.boolean().optional(),albumTitle:z.string().max(500).optional(),albumId:z.string().max(100).optional(),upc:z.string().max(20).optional(),label:z.string().max(200).optional(),releaseDate:z.string().max(20).optional(),trackNumber:z.number().int().optional(),discNumber:z.number().int().optional(),genre:z.string().max(80).optional(),coverArtUrl:z.string().max(2000).optional()});
const CollectionSnapshot=z.object({collection:z.object({platform:z.enum(['spotify','apple_music']),kind:z.enum(['album','artist','playlist']),url:z.string().max(2000),title:z.string().max(500),artist:z.string().max(500),coverArtUrl:z.string().max(2000).optional(),via:z.string().max(40),complete:z.boolean()}),tracks:z.array(CollectionTrack).min(1).max(MAX_COLLECTION_TRACKS),status:Status});
const TrackSnapshot=z.object({source:TrackSource,status:Status});
const Body=z.discriminatedUnion('mode',[
 z.object({mode:z.literal('preview'),url:z.string().url().max(2000),status:Status.default('released')}),
 z.object({mode:z.literal('commit'),snapshot:TrackSnapshot,expires:z.number(),signature:z.string(),reviewed:z.literal(true)}),
 z.object({mode:z.literal('commit-collection'),snapshot:CollectionSnapshot,expires:z.number(),signature:z.string(),selected:z.array(z.string().max(100)).min(1).max(MAX_COLLECTION_TRACKS),reviewed:z.literal(true)}),
]);

const COLUMNS='id,title,isrc,duration_seconds,dsp_links,metadata,cover_art_url,release_date,primary_genre';
const NO_STORE={'Cache-Control':'private, no-store'};

export async function POST(req:Request){
 const ctx=await deskContext();if(ctx instanceof NextResponse)return ctx;
 let b:z.infer<typeof Body>;
 try{b=Body.parse(await req.json());}catch{return NextResponse.json({error:'Preview a public link first, then confirm that exact preview.'},{status:400});}
 const rate=await takeToken({key:`dsp-import:${ctx.user.id}`,capacity:8,refillPerSecond:1/30});
 if(!rate.allowed)return NextResponse.json({error:'Please wait a moment before another link import.'},{status:429});
 const bundle=await loadUserWorkspaces(ctx.sb,ctx.user.id);
 if(bundle.workspaces.length!==1||bundle.workspaces[0].mode!=='independent')return NextResponse.json({error:'Link import currently supports one independent workspace. Workspace-isolated catalog migration is pending.'},{status:409});
 const workspaceId=bundle.activeWorkspaceId;
 const secret=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!secret)return NextResponse.json({error:'Review signing unavailable. Nothing saved.'},{status:503});
 const userId=ctx.user.id;const sb=ctx.sb;

 async function loadCatalog():Promise<DspExisting[]|NextResponse>{
  const current=await sb.from('catalog_tracks').select(COLUMNS).eq('user_id',userId).order('id').limit(10001);
  if(current.error)return NextResponse.json({error:'Could not match your catalog. Nothing saved.'},{status:503});
  if((current.data?.length??0)>10000)return NextResponse.json({error:'Catalog requires database-assisted matching. Nothing saved.'},{status:422});
  return (current.data??[]) as DspExisting[];
 }
 async function applyMerge(row:DspExisting,source:DspLinkSource){
  const merge=buildLinkMerge(row,source);if(!merge)return {linked:false,added:[] as string[],error:false};
  const res=await sb.from('catalog_tracks').update(merge.patch).eq('id',row.id).eq('user_id',userId).select('id');
  if(res.error)return {linked:false,added:[] as string[],error:true};
  Object.assign(row,merge.patch);return {linked:true,added:merge.added,error:false};
 }

 // ── Preview ───────────────────────────────────────────────────────────────
 if(b.mode==='preview'){
  const trackUrl=canonicalDspUrl(b.url);
  if(!trackUrl){
   const ref=parseCollectionUrl(b.url);
   if(!ref)return NextResponse.json({error:'Paste a public track link, or a Spotify album / artist / playlist link, or an Apple Music album / artist link. YouTube channels and SoundCloud profiles: paste one track at a time.'},{status:422});
   const crawlRate=await takeToken({key:`dsp-collection:${userId}`,capacity:4,refillPerSecond:1/60});
   if(!crawlRate.allowed)return NextResponse.json({error:'Whole-release imports are limited to a few per minute. Try again shortly.'},{status:429});
   let found;
   try{found=await fetchCollection(ref);}
   catch(err){const status=err instanceof CollectionError?err.status:502;return NextResponse.json({error:`Could not read that ${describeCollection(ref)}. ${err instanceof CollectionError?err.message:'The platform did not answer.'} Nothing saved.`},{status:status>=500?502:status});}
   const snapshot=CollectionSnapshot.parse({collection:{platform:ref.platform,kind:ref.kind,url:ref.url,title:found.title.slice(0,500),artist:found.artist.slice(0,500),...(found.coverArtUrl?{coverArtUrl:found.coverArtUrl}:{}),via:found.via,complete:found.complete},tracks:found.tracks,status:b.status});
   const rows=await loadCatalog();if(rows instanceof NextResponse)return rows;
   const plans=snapshot.tracks.map(t=>({platformTrackId:t.platformTrackId,...planDspImport(t,rows)}));
   const summary={total:plans.length,create:plans.filter(p=>p.decision==='create').length,matched:plans.filter(p=>p.decision==='matched').length,needs_review:plans.filter(p=>p.decision==='needs_review').length};
   const expires=Date.now()+30*60000;
   return NextResponse.json({kind:'collection',snapshot,plans,summary,notes:found.notes,expires,signature:signSourceSnapshot(secret,userId,workspaceId,snapshot,expires)},{headers:NO_STORE});
  }
  const d=await extractDspMetadata(trackUrl);
  if(!d?.title)return NextResponse.json({error:'Public metadata could not be read. No sign-in bypass or paid fallback used. Try your distributor CSV.'},{status:422});
  const snapshot=TrackSnapshot.parse({source:{platform:d.platform,url:trackUrl,title:d.title.slice(0,500),artist:d.artist.slice(0,500),...(d.coverArtUrl?{coverArtUrl:d.coverArtUrl}:{}),...(d.durationSeconds?{durationSeconds:d.durationSeconds}:{}),...(d.platformTrackId?{platformTrackId:d.platformTrackId}:{})},status:b.status});
  const rows=await loadCatalog();if(rows instanceof NextResponse)return rows;
  const plan=planDspImport(snapshot.source,rows);
  const expires=Date.now()+30*60000;
  return NextResponse.json({kind:'track',snapshot,plan,expires,signature:signSourceSnapshot(secret,userId,workspaceId,snapshot,expires)},{headers:NO_STORE});
 }

 if(!verifySourceSnapshot(secret,userId,workspaceId,b.snapshot,b.expires,b.signature))return NextResponse.json({error:'Preview changed or expired. Preview again.'},{status:409});
 const rows=await loadCatalog();if(rows instanceof NextResponse)return rows;

 // ── Confirm one track ─────────────────────────────────────────────────────
 if(b.mode==='commit'){
  const source=b.snapshot.source;const plan=planDspImport(source,rows);
  if(plan.decision==='needs_review')return NextResponse.json({error:plan.reason,plan},{status:409});
  if(plan.decision==='matched'){
   const row=rows.find(r=>r.id===plan.matchedId)!;const merged=await applyMerge(row,source);
   if(merged.error)return NextResponse.json({error:'Could not update the existing track. Nothing changed.'},{status:503});
   return NextResponse.json({success:true,imported:0,linked:merged.linked?1:0,matched:true,id:row.id,added:merged.added,
    note:merged.linked?`Linked to "${row.title}": added ${merged.added.join(', ')}. Title, genre and rights unchanged.`:`"${row.title}" already has this link. Nothing new to add.`,catalog:'/app/catalog'});
  }
  const id=stableStarterId(userId,workspaceId,canonicalDspUrl(source.url)??source.url,'dsp-track');
  const row=buildDspTrackRow({id,userId,workspaceId,status:b.snapshot.status,source,kind:'reviewed-dsp-link-v1'});
  const saved=await ctx.sb.from('catalog_tracks').upsert(row,{onConflict:'id',ignoreDuplicates:true}).select('id');
  if(saved.error)return NextResponse.json({error:'Could not save metadata record.'},{status:503});
  return NextResponse.json({success:true,imported:saved.data?.length??0,linked:0,id,catalog:'/app/catalog',note:'Saved as a metadata record. No audio, rights or royalties verified — upload the master to analyse it.'},{status:201});
 }

 // ── Confirm a whole album / profile / playlist ────────────────────────────
 const {collection,tracks,status}=b.snapshot;
 const wanted=new Set(b.selected);const chosen=tracks.filter(t=>wanted.has(t.platformTrackId));
 if(!chosen.length)return NextResponse.json({error:'Pick at least one track from the preview.'},{status:400});
 const creates:ReturnType<typeof buildDspTrackRow>[]=[];const toLink:{row:DspExisting;source:DspLinkSource}[]=[];const skipped:{title:string;reason:string}[]=[];
 for(const t of chosen){
  const plan=planDspImport(t,rows);
  if(plan.decision==='needs_review'){skipped.push({title:t.title,reason:plan.reason});continue;}
  if(plan.decision==='matched'){toLink.push({row:rows.find(r=>r.id===plan.matchedId)!,source:t});continue;}
  const id=stableStarterId(userId,workspaceId,canonicalDspUrl(t.url)??t.url,'dsp-track');
  const row=buildDspTrackRow({id,userId,workspaceId,status,source:t,kind:'reviewed-dsp-collection-v1',collection:{url:collection.url,title:collection.title,kind:collection.kind}});
  creates.push(row);rows.push(row as DspExisting); // later tracks in this batch now see it, so no double-create
 }
 let imported=0;
 for(let i=0;i<creates.length;i+=100){
  const saved=await ctx.sb.from('catalog_tracks').upsert(creates.slice(i,i+100),{onConflict:'id',ignoreDuplicates:true}).select('id');
  if(saved.error)return NextResponse.json({error:`Saved ${imported} of ${creates.length} new tracks, then the database refused the rest. Preview again to finish.`,imported},{status:503});
  imported+=saved.data?.length??0;
 }
 let linked=0,linkErrors=0;
 for(let i=0;i<toLink.length;i+=8){
  const results=await Promise.all(toLink.slice(i,i+8).map(x=>applyMerge(x.row,x.source)));
  for(const r of results){if(r.linked)linked++;if(r.error)linkErrors++;}
 }
 const unchanged=toLink.length-linked-linkErrors;
 const parts=[imported?`Added ${imported} new track${imported===1?'':'s'}`:'',linked?`linked ${linked} existing track${linked===1?'':'s'}`:'',unchanged?`${unchanged} already up to date`:'',skipped.length?`${skipped.length} held for you to check`:'',linkErrors?`${linkErrors} could not be updated`:''].filter(Boolean);
 return NextResponse.json({success:true,imported,linked,unchanged,skipped,linkErrors,catalog:'/app/catalog',
  note:`${parts.join(', ')}. Metadata only: no audio, rights or royalties verified.`.replace(/^./,c=>c.toUpperCase())},{status:imported?201:200});
}

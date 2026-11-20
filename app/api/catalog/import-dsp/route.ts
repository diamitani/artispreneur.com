import {NextResponse} from 'next/server';import {z} from 'zod';
import {deskContext} from '@/lib/desks/server';import {loadUserWorkspaces} from '@/lib/rostr/workspaces';import {takeToken} from '@/lib/rate-limit';
import {extractDspMetadata,type ExtractedDspMetadata} from '@/lib/catana/dsp-extractor';import {canonicalDspUrl,planDspImport} from '@/lib/catana/dsp-import-plan';import {stableStarterId} from '@/lib/onboarding/starter-pack';import {signSourceSnapshot,verifySourceSnapshot} from '@/lib/onboarding/source-snapshot';
export const runtime='nodejs';export const maxDuration=60;
const Body=z.discriminatedUnion('mode',[
 z.object({mode:z.literal('preview'),url:z.string().url().max(2000),status:z.enum(['draft','unreleased','released']).default('released')}),
 z.object({mode:z.literal('commit'),snapshot:z.object({source:z.object({platform:z.enum(['soundcloud','youtube','spotify','apple_music','bandcamp','other']),url:z.string(),title:z.string().min(1).max(500),artist:z.string().max(500),coverArtUrl:z.string().optional(),durationSeconds:z.number().optional(),platformTrackId:z.string().optional()}),status:z.enum(['draft','unreleased','released'])}),expires:z.number(),signature:z.string(),reviewed:z.literal(true)})]);
export async function POST(req:Request){
 const ctx=await deskContext();if(ctx instanceof NextResponse)return ctx;
 let b;try{b=Body.parse(await req.json());}catch{return NextResponse.json({error:'Preview a public track link, then review that exact preview before saving.'},{status:400});}
 const rate=await takeToken({key:`dsp-import:${ctx.user.id}`,capacity:8,refillPerSecond:1/30});if(!rate.allowed)return NextResponse.json({error:'Please wait before another link import.'},{status:429});
 const bundle=await loadUserWorkspaces(ctx.sb,ctx.user.id);if(bundle.workspaces.length!==1||bundle.workspaces[0].mode!=='independent')return NextResponse.json({error:'Link import currently supports one independent workspace. Workspace-isolated catalog migration is pending.'},{status:409});const workspaceId=bundle.activeWorkspaceId;
 const secret=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!secret)return NextResponse.json({error:'Review signing unavailable. Nothing saved.'},{status:503});
 let snapshot:{source:ExtractedDspMetadata;status:'draft'|'unreleased'|'released'};
 if(b.mode==='preview'){
 const url=canonicalDspUrl(b.url);if(!url)return NextResponse.json({error:'Use one public track/video HTTPS link, not an artist, album, channel or playlist.'},{status:422});
 const d=await extractDspMetadata(url);if(!d?.title)return NextResponse.json({error:'Public metadata could not be read. No sign-in bypass or paid fallback used. Try your distributor CSV.'},{status:422});
 snapshot={source:{platform:d.platform,url,title:d.title.slice(0,500),artist:d.artist.slice(0,500),...(d.coverArtUrl?{coverArtUrl:d.coverArtUrl}:{}),...(d.durationSeconds?{durationSeconds:d.durationSeconds}:{}),...(d.platformTrackId?{platformTrackId:d.platformTrackId}:{})},status:b.status};
 }else{snapshot=b.snapshot;if(!verifySourceSnapshot(secret,ctx.user.id,workspaceId,snapshot,b.expires,b.signature))return NextResponse.json({error:'Preview changed or expired. Preview again.'},{status:409});}
 const current=await ctx.sb.from('catalog_tracks').select('id,title,isrc,duration_seconds,dsp_links,metadata').eq('user_id',ctx.user.id).order('id').limit(10001);if(current.error)return NextResponse.json({error:'Could not match your catalog. Nothing saved.'},{status:503});if((current.data?.length??0)>10000)return NextResponse.json({error:'Catalog requires database-assisted matching. Nothing saved.'},{status:422});
 const plan=planDspImport(snapshot.source,current.data??[]);
 if(b.mode==='preview'){const expires=Date.now()+30*60000;return NextResponse.json({snapshot,plan,expires,signature:signSourceSnapshot(secret,ctx.user.id,workspaceId,snapshot,expires)},{headers:{'Cache-Control':'private, no-store'}});}
 if(plan.decision==='needs_review')return NextResponse.json({error:plan.reason,plan},{status:409});
 if(plan.decision==='matched')return NextResponse.json({success:true,imported:0,matched:true,id:plan.matchedId,note:plan.reason,catalog:'/app/catalog'});
 const source=snapshot.source,id=stableStarterId(ctx.user.id,workspaceId,source.url,'dsp-track');
 const row={id,user_id:ctx.user.id,title:source.title,status:snapshot.status,isrc:null,duration_seconds:source.durationSeconds??null,primary_genre:null,audio_file_url:null,sync_ready:false,cover_art_url:source.coverArtUrl??null,dsp_links:{[source.platform]:source.url},metadata:{artist:source.artist||null,platform:source.platform,source:{kind:'reviewed-dsp-link-v1',url:source.url,platformTrackId:source.platformTrackId??null,workspaceId,importedAt:new Date().toISOString(),verification:'artist-reviewed-source'},rights:{status:'unverified',aiDisclosure:'unknown'}}};
 const saved=await ctx.sb.from('catalog_tracks').upsert(row,{onConflict:'id',ignoreDuplicates:true}).select('id');if(saved.error)return NextResponse.json({error:'Could not save metadata record.'},{status:503});return NextResponse.json({success:true,imported:saved.data?.length??0,id,catalog:'/app/catalog',note:'Metadata only. No audio, royalty lookup, rights clearance or platform ownership verified.'},{status:201});
}

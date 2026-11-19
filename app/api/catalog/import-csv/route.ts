import {NextResponse} from "next/server";
import {z} from "zod";
import {deskContext} from "@/lib/desks/server";
import {loadUserWorkspaces} from "@/lib/rostr/workspaces";
import {planCsvImport,csvCanonicalId,csvTrackKey} from "@/lib/catana/csv-import";
export const runtime="nodejs";
const Body=z.object({csv:z.string().min(1).max(500000),filename:z.string().max(160).default("distributor.csv"),mode:z.enum(["preview","commit"]).default("preview"),digest:z.string().optional(),reviewed:z.boolean().optional()});
export async function POST(req:Request){
 const ctx=await deskContext();if(ctx instanceof NextResponse)return ctx;
 let body;try{body=Body.parse(await req.json());}catch{return NextResponse.json({error:"Supply CSV text up to 500 KB and preview or commit mode."},{status:400});}
 const bundle=await loadUserWorkspaces(ctx.sb,ctx.user.id);
 if(bundle.workspaces.length!==1||bundle.workspaces[0].mode!=="independent")return NextResponse.json({error:"CSV import currently supports one independent artist workspace; workspace-isolated catalog migration is pending."},{status:409});
 const workspaceId=bundle.activeWorkspaceId;
 const current=await ctx.sb.from("catalog_tracks").select("id,title,isrc,duration_seconds").eq("user_id",ctx.user.id).order("id").limit(10001);
 if(current.error)return NextResponse.json({error:"Could not read your catalog. Nothing imported."},{status:503});
 if((current.data?.length??0)>10000)return NextResponse.json({error:"Large catalog imports need a database-assisted match pass; nothing imported."},{status:422});
 let plan;try{plan=planCsvImport(body.csv,current.data??[]);}catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Invalid CSV."},{status:422});}
 if(body.mode==="preview")return NextResponse.json(plan,{headers:{"Cache-Control":"private, no-store"}});
 if(!body.reviewed||body.digest!==plan.digest)return NextResponse.json({error:"Review the current preview before importing. Catalog or CSV may have changed."},{status:409});
 if(plan.counts.errors||plan.counts.needsReview)return NextResponse.json({error:"Resolve invalid rows and ambiguous matches before importing.",...plan},{status:422});
 const create=plan.rows.filter(r=>r.decision==="create");
 if(!create.length)return NextResponse.json({imported:0,matched:plan.counts.matched,duplicates:plan.counts.duplicates,catalog:"/app/catalog"});
 const rows=create.map(t=>({id:csvCanonicalId(ctx.user.id,workspaceId,csvTrackKey(t)),user_id:ctx.user.id,title:t.title,isrc:t.isrc,status:t.status,duration_seconds:t.duration_seconds,primary_genre:null,sync_ready:false,metadata:{artist:t.artist,source:{kind:"distributor-csv-v1",filename:body.filename,row:t.row,workspaceId,importedAt:new Date().toISOString(),verification:"artist-reviewed-source",sourceKey:csvTrackKey(t)},rights:{status:"unverified",aiDisclosure:"unknown"}}}));
 const save=await ctx.sb.from("catalog_tracks").upsert(rows,{onConflict:"id",ignoreDuplicates:true}).select("id");
 if(save.error)return NextResponse.json({error:"Catalog import failed. No batch was saved."},{status:503});
 return NextResponse.json({imported:save.data?.length??0,matched:plan.counts.matched,duplicates:plan.counts.duplicates,catalog:"/app/catalog",starterPack:"/app/onboarding"},{status:201});
}

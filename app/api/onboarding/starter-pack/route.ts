import { NextResponse } from "next/server";
import { deskContext, ensureDefaultDesks, dbError } from "@/lib/desks/server";
import { asIntakeProfile } from "@/lib/intake";
import { memoryScope } from "@/lib/agent/artist-memory";
import { loadUserWorkspaces } from "@/lib/rostr/workspaces";
import { buildStarterPack, stableStarterId, STARTER_VERSION, type StarterInput } from "@/lib/onboarding/starter-pack";
export const dynamic="force-dynamic";
async function prepare() {
  const ctx=await deskContext(); if(ctx instanceof NextResponse)return ctx;
  const scope=await memoryScope(ctx.sb,ctx.user.id);
  const workspaces=await loadUserWorkspaces(ctx.sb,ctx.user.id);
  if(workspaces.workspaces.length!==1 || workspaces.workspaces[0].mode!=="independent") return NextResponse.json({error:"Starter snapshots currently support one independent artist workspace. Shared-catalog isolation for multiple workspaces is not enabled yet."},{status:409});
  const [profile,catalog]=await Promise.all([
    ctx.sb.from("profiles").select("intake").eq("user_id",ctx.user.id).maybeSingle(),
    ctx.sb.from("catalog_tracks").select("id,title,isrc,status,duration_seconds,metadata").eq("user_id",ctx.user.id).order("id").limit(1001),
  ]);
  if(profile.error||catalog.error)return NextResponse.json({error:"Could not read your intake and catalog. No pack was created."},{status:503});
  if((catalog.data?.length??0)>1000)return NextResponse.json({error:"This starter snapshot supports up to 1,000 tracks; use the Catana exporter for a larger catalog."},{status:422});
  const intake=asIntakeProfile(profile.data?.intake);
  if(!intake)return NextResponse.json({error:"Complete and save your artist intake first.",intake:"/intake"},{status:409});
  const input:StarterInput={profile:intake,tracks:catalog.data??[],workspaceId:scope.workspaceId};
  return {ctx,scope,pack:buildStarterPack(input)};
}
export async function GET(){const result=await prepare();if(result instanceof NextResponse)return result;return NextResponse.json({...result.pack,workspace:result.scope},{headers:{"Cache-Control":"private, no-store"}});}
export async function POST(req:Request){
  let body;try{body=await req.json();}catch{return NextResponse.json({error:"Invalid JSON"},{status:400});}
  if(body?.reviewed!==true||typeof body?.digest!=="string")return NextResponse.json({error:"Review the preview before saving."},{status:400});
  const result=await prepare();if(result instanceof NextResponse)return result;
  const {ctx,scope,pack}=result;
  if(body.digest!==pack.digest)return NextResponse.json({error:"Your intake or catalog changed. Refresh and review the current preview."},{status:409});
  const setup=await ensureDefaultDesks(ctx.sb,ctx.user.id);if(setup)return dbError(setup,"prepare your starter workspace");
  const desk=await ctx.sb.from("desks").select("id").eq("user_id",ctx.user.id).eq("kind","main").maybeSingle();
  if(!desk.data)return NextResponse.json({error:"Manager workspace unavailable."},{status:503});
  const slots=await ctx.sb.from("desk_items").select("id",{count:"exact",head:true}).eq("user_id",ctx.user.id).eq("desk_id",desk.data.id);
  if(slots.error)return dbError(slots.error,"read your workspace layout");
  const start=slots.count??0;
  const base={user_id:ctx.user.id,desk_id:desk.data.id,status:"draft",source:"agent"};
  const rows=pack.outputs.map((o,i)=>({...base,id:stableStarterId(ctx.user.id,scope.workspaceId,pack.digest,o.key),type:o.type,title:o.title,body:o.body,canvas_x:32+((start+i)%4)*292,canvas_y:80+Math.floor((start+i)/4)*212,payload:{kind:STARTER_VERSION,workspaceId:scope.workspaceId,digest:pack.digest,output:o.key}}));
  rows.push({...base,id:stableStarterId(ctx.user.id,scope.workspaceId,pack.digest,"memory"),type:"note",title:pack.memory.title,body:pack.memory.body,canvas_x:32+((start+5)%4)*292,canvas_y:80+Math.floor((start+5)/4)*212,payload:{kind:STARTER_VERSION,workspaceId:scope.workspaceId,digest:pack.digest,output:"memory",memoryKind:"artist-memory-v1",memoryWorkspaceId:scope.workspaceId} as any});
  const saved=await ctx.sb.from("desk_items").upsert(rows,{onConflict:"id",ignoreDuplicates:true}).select("id");
  if(saved.error)return dbError(saved.error,"save your starter pack");
  return NextResponse.json({saved:true,created:saved.data?.length??0,outputs:rows.slice(0,5).map(r=>({id:r.id,title:r.title})),memorySaved:true,workspaceId:scope.workspaceId,library:"/app/library",memory:"/app/settings/memory"});
}

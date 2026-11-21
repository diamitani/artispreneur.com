import test,{mock} from "node:test";
import assert from "node:assert/strict";
import {NextRequest} from "next/server";
let metadata:any={},owner="qa",signedIn=true;const scopes:any[]=[];
const sb={from(){const q:any={select(){return q},eq(k:string,v:string){scopes.push([k,v]);return q},async single(){return{data:{id:"track",title:"QA draft",user_id:owner,isrc:null,metadata,created_at:"2026-11-19T12:00:00Z"},error:null}}};return q}};
// Model a successful owner-scoped legacy workspace read, not a guard bypass.
const originalFrom=sb.from.bind(sb);
sb.from=((table:string)=>table==="project_workspaces"?{select:()=>({eq:()=>({maybeSingle:async()=>({data:null,error:null})})})}:originalFrom(table)) as typeof sb.from;
mock.module("../lib/supabase/server.ts",{namedExports:{createServiceClient:()=>sb,getRequestUser:async()=>signedIn?{id:"qa"}:null,isSupabaseConfigured:()=>true}});
const {GET}=await import("../app/api/catalog/splits/[id]/document/route.ts");const call=()=>GET(new NextRequest("https://example.com/api/catalog/splits/track/document"),{params:{id:"track"}});
test("malformed legacy split rows produce an actionable error rather than crashing or rendering false shares",async()=>{
 for(const meta of [{publishing_splits:{}},{publishing_splits:[null]},{master_splits:[{ownership_percent:150}]},{agreements:[null]}]){metadata=meta;assert.equal((await call()).status,422);}
 metadata={};const result=await call();assert.equal(result.status,200);assert.match(await result.text(),/Publishing ownership has not been supplied/);
 assert.ok(scopes.some(([k,v])=>k==="user_id"&&v==="qa"));
});
test("foreign rows and signed-out requests do not get a split document",async()=>{
 owner="other";assert.equal((await call()).status,404);owner="qa";signedIn=false;assert.equal((await call()).status,401);signedIn=true;
});

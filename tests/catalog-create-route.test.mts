import test,{mock} from "node:test";
import assert from "node:assert/strict";
let signed=true,empty=false;const inserted:any[]=[];
const sb={from(){const q:any={insert(row:any){inserted.push(row);return q},select(){return q},async single(){return {data:empty?null:{id:"qa",...inserted.at(-1)},error:null}}};return q}};
// Model a successful owner-scoped legacy workspace read, not a guard bypass.
const originalFrom=sb.from.bind(sb);
sb.from=((table:string)=>table==="project_workspaces"?{select:()=>({eq:()=>({maybeSingle:async()=>({data:null,error:null})})})}:originalFrom(table)) as typeof sb.from;
mock.module("../lib/supabase/server.ts",{namedExports:{createServiceClient:()=>sb,getRequestUser:async()=>signed?{id:"qa"}:null,isSupabaseConfigured:()=>true}});
mock.module("../lib/catana/storage.ts",{namedExports:{getUserStorageQuota:async()=>({})}});
const {POST}=await import("../app/api/catalog/route.ts");
const req=(body:any)=>new Request("https://example.com/api/catalog",{method:"POST",body:JSON.stringify(body)});
test("new catalog rows preserve unknown genre and unverified rights rather than defaulting facts",async()=>{
 const response=await POST(req({title:"QA supplied title"}));assert.equal(response.status,201);
 const row=inserted.at(-1);assert.equal(row.primary_genre,null);assert.equal(row.sync_ready,false);assert.equal(row.copyright_alert,null);assert.deepEqual(row.metadata.rights,{status:"unverified"});assert.equal(row.user_id,"qa");
});
test("new catalog rows require a confirmed save, a title and valid percentages",async()=>{
 for(const body of [{title:"  "},{title:"QA",splits:{artist:-10}},{title:"QA",splits:{artist:110}}])assert.equal((await POST(req(body))).status,422);
 empty=true;assert.equal((await POST(req({title:"QA"}))).status,502);empty=false;
 signed=false;assert.equal((await POST(req({title:"QA"}))).status,401);signed=true;
});

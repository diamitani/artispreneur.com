import test from "node:test";
import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import { saveCatalogSplitDraft } from "../lib/catana/chat-split-draft";

function database(mode: "ok" | "missing" | "read-error" | "write-error" | "zero-row" | "throw") {
  const filters: [string, unknown][] = [];
  let updating = false;
  let patch: Record<string, unknown> | undefined;
  const chain = {
    select() { return chain; },
    eq(key: string, value: unknown) { filters.push([key,value]); return chain; },
    update(value: Record<string, unknown>) { updating = true; patch = value; return chain; },
    async single() {
      if (mode === "throw") throw Error("storage unavailable");
      if (!updating) return { data: mode === "missing" ? null : {metadata:{keep:"unchanged"}}, error: mode === "read-error" ? {message:"read failed"} : null };
      return { data: mode === "zero-row" ? null : {id:"track-1"}, error: mode === "write-error" ? {message:"write failed"} : null };
    },
  };
  return { sb: {from:(table:string)=>table==="project_workspaces"?{select:()=>({eq:()=>({maybeSingle:async()=>({data:null,error:null})})})}:chain} as unknown as SupabaseClient, filters, patch:()=>patch };
}
test("split draft saves only after an owner-scoped update confirms its row", async()=>{
  const db=database("ok");
  assert.deepEqual(await saveCatalogSplitDraft(db.sb,"owner-1","track-1",[],[]),{saved:true,trackId:"track-1"});
  assert.deepEqual(db.filters,[["id","track-1"],["user_id","owner-1"],["id","track-1"],["user_id","owner-1"]]);
  assert.deepEqual(db.patch(),{metadata:{keep:"unchanged",publishing_splits:[],master_splits:[]}});
});
test("missing, foreign, failed and unconfirmed updates never report a save",async()=>{
  for(const mode of ["missing","read-error","write-error","zero-row","throw"] as const){
    const db=database(mode); const result=await saveCatalogSplitDraft(db.sb,"owner-1","track-1",[],[]);
    assert.equal(result.saved,false,mode);assert.ok("error" in result,mode);
    if(mode==="missing"||mode==="read-error"||mode==="throw")assert.equal(db.patch(),undefined);
  }
});

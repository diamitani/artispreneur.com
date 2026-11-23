import type { SupabaseClient } from "@supabase/supabase-js";

/** Legacy catalog rows are account-wide. Never present them as an isolated roster. */
export async function catalogScopeError(sb: SupabaseClient, userId: string): Promise<{error:string;status:number;code:string}|null> {
  try {
  const {data,error} = await sb.from("project_workspaces").select("agent_setup").eq("user_id",userId).maybeSingle();
  if (error) return {error:"Workspace safety could not be checked. Catalog access is paused; no catalog change was made.",status:503,code:"CATALOG_SCOPE_UNAVAILABLE"};
  const setup = data?.agent_setup as {rostrRuntime?:{workspaces?:{mode?:string;rosterArtists?:unknown[];rosterSeats?:number}[]}} | undefined;
  const workspaces = setup?.rostrRuntime?.workspaces;
  if (workspaces !== undefined && !Array.isArray(workspaces)) return {error:"Workspace data is malformed. Catalog access is paused.",status:503,code:"CATALOG_SCOPE_UNAVAILABLE"};
  if (Array.isArray(workspaces) && (workspaces.length>1 || workspaces.some(w=>w.mode==="enterprise" || (w.rosterArtists?.length??0)>1 || (w.rosterSeats??1)>1))) {
    return {error:"This catalog is account-wide, not workspace-isolated. Catalog access for multiple artists or workspaces is paused until workspace-scoped storage is available. Existing records have not been moved or deleted.",status:409,code:"CATALOG_WORKSPACE_ISOLATION_REQUIRED"};
  }
  return null;
  } catch { return {error:"Workspace safety could not be checked. Catalog access is paused.",status:503,code:"CATALOG_SCOPE_UNAVAILABLE"}; }
}

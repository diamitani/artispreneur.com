/**
 * Workspace tool installations — the server half (service role).
 *
 * Fails closed and honestly: when migration 037 has not been applied the
 * reads return `available: false` (never a fake empty success), and the
 * writes surface setup_required so the UI can say the workspace table is
 * pending instead of pretending the install happened.
 */
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isInstallable, joinInstallations, type InstalledSkill, type InstallationRow } from "./installations";

const TABLE = "tool_installations";

interface PgError {
  code?: string;
  message?: string;
}

/** True when the tool_installations migration hasn't landed yet. */
export function isInstallationsMissing(err: PgError | null | undefined): boolean {
  if (!err) return false;
  const msg = err.message ?? "";
  return (
    err.code === "42P01" ||
    err.code === "PGRST205" ||
    /relation .* does not exist|could not find the table/i.test(msg)
  );
}

export type InstallationsResult =
  | { available: true; installs: InstalledSkill[] }
  | { available: false; installs: [] };

export async function listInstallations(sb: SupabaseClient, userId: string): Promise<InstallationsResult> {
  const { data, error } = await sb
    .from(TABLE)
    .select("skill_slug, installed_at, last_used_at")
    .eq("user_id", userId)
    .order("installed_at", { ascending: false })
    .limit(200);
  if (error) {
    if (isInstallationsMissing(error)) return { available: false, installs: [] };
    throw error;
  }
  return { available: true, installs: joinInstallations((data ?? []) as InstallationRow[]) };
}

export type InstallResult = "installed" | "already_installed" | "unknown_slug" | "missing_table";

export async function installTool(sb: SupabaseClient, userId: string, slug: string): Promise<InstallResult> {
  if (!isInstallable(slug)) return "unknown_slug";
  const { error } = await sb.from(TABLE).insert({ user_id: userId, skill_slug: slug });
  if (!error) return "installed";
  if (error.code === "23505") return "already_installed"; // primary-key conflict
  if (isInstallationsMissing(error)) return "missing_table";
  throw error;
}

export type UninstallResult = "removed" | "missing_table";

export async function uninstallTool(sb: SupabaseClient, userId: string, slug: string): Promise<UninstallResult> {
  const { error } = await sb.from(TABLE).delete().eq("user_id", userId).eq("skill_slug", slug);
  if (error) {
    if (isInstallationsMissing(error)) return "missing_table";
    throw error;
  }
  return "removed";
}

/** Stamp a run. Best-effort: a missed timestamp must never block opening a desk. */
export async function markToolUsed(sb: SupabaseClient, userId: string, slug: string): Promise<void> {
  try {
    const { error } = await sb
      .from(TABLE)
      .update({ last_used_at: new Date().toISOString() })
      .eq("user_id", userId)
      .eq("skill_slug", slug);
    if (error && !isInstallationsMissing(error)) throw error;
  } catch {
    /* best-effort by contract */
  }
}

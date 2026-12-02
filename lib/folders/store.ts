/**
 * Sections (folders) for Contracts and Files: database access (server only).
 *
 * Every function takes the service-role client AND the signed-in user's id,
 * and every query filters on that id. Reads fail soft: a missing table means
 * "migration 053 isn't applied yet", which pages show as a notice and which
 * never stops the contracts or files themselves from loading.
 */
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  UUID_RE,
  isFolderColor,
  normalizeFolderName,
  type FolderArea,
  type FolderColor,
} from "@/lib/folders/shared";

export const FOLDERS_MIGRATION_NOTICE = "Sections aren't set up yet. Apply migration 053 in Supabase to organize your items.";

export interface FolderRow {
  id: string;
  area: FolderArea;
  name: string;
  color: FolderColor;
  createdAt: string;
}

function folderRow(r: Record<string, unknown>): FolderRow {
  return {
    id: r.id as string,
    area: r.area as FolderArea,
    name: r.name as string,
    color: isFolderColor(r.color) ? r.color : "slate",
    createdAt: r.created_at as string,
  };
}

export async function listFolders(
  sb: SupabaseClient,
  userId: string,
  area: FolderArea,
): Promise<{ folders: FolderRow[]; ready: boolean }> {
  try {
    const { data, error } = await sb
      .from("artist_folders")
      .select("id,area,name,color,created_at")
      .eq("user_id", userId)
      .eq("area", area)
      .order("created_at", { ascending: true })
      .limit(100);
    if (error) return { folders: [], ready: false };
    return { folders: (data ?? []).map((r) => folderRow(r as Record<string, unknown>)), ready: true };
  } catch {
    return { folders: [], ready: false };
  }
}

export type CreateFolderResult =
  | { ok: true; folder: FolderRow }
  | { ok: false; status: 409 | 422 | 503; error: string };

export async function createFolder(
  sb: SupabaseClient,
  userId: string,
  input: { area: FolderArea; name: unknown; color?: unknown },
): Promise<CreateFolderResult> {
  const name = normalizeFolderName(input.name);
  if (!name) return { ok: false, status: 422, error: "Give the section a name." };
  const color: FolderColor = isFolderColor(input.color) ? input.color : "slate";
  const { data, error } = await sb
    .from("artist_folders")
    .insert({ user_id: userId, area: input.area, name, color })
    .select("id,area,name,color,created_at")
    .single();
  if (error || !data) {
    // 23505 = unique violation: this artist already has a section with that name.
    if (error?.code === "23505") return { ok: false, status: 409, error: `You already have a section called “${name}”.` };
    return { ok: false, status: 503, error: FOLDERS_MIGRATION_NOTICE };
  }
  return { ok: true, folder: folderRow(data as Record<string, unknown>) };
}

export async function updateFolder(
  sb: SupabaseClient,
  userId: string,
  id: string,
  input: { name?: unknown; color?: unknown },
): Promise<CreateFolderResult | { ok: false; status: 404; error: string }> {
  if (!UUID_RE.test(id)) return { ok: false, status: 404, error: "Section not found." };
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (input.name !== undefined) {
    const name = normalizeFolderName(input.name);
    if (!name) return { ok: false, status: 422, error: "Give the section a name." };
    patch.name = name;
  }
  if (input.color !== undefined) {
    if (!isFolderColor(input.color)) return { ok: false, status: 422, error: "Pick one of the section colors." };
    patch.color = input.color;
  }
  const { data, error } = await sb
    .from("artist_folders")
    .update(patch)
    .eq("user_id", userId)
    .eq("id", id)
    .select("id,area,name,color,created_at")
    .maybeSingle();
  if (error) {
    if (error.code === "23505") return { ok: false, status: 409, error: "You already have a section with that name." };
    return { ok: false, status: 503, error: FOLDERS_MIGRATION_NOTICE };
  }
  if (!data) return { ok: false, status: 404, error: "Section not found." };
  return { ok: true, folder: folderRow(data as Record<string, unknown>) };
}

/** Deleting a section never deletes what is in it: items fall back to Unfiled (on delete set null). */
export async function deleteFolder(sb: SupabaseClient, userId: string, id: string): Promise<boolean> {
  if (!UUID_RE.test(id)) return false;
  const { data, error } = await sb.from("artist_folders").delete().eq("user_id", userId).eq("id", id).select("id");
  return !error && (data?.length ?? 0) > 0;
}

/** True only when this section exists, is the signed-in artist's, and belongs to the given area. */
export async function folderBelongsTo(
  sb: SupabaseClient,
  userId: string,
  area: FolderArea,
  id: string,
): Promise<boolean> {
  if (!UUID_RE.test(id)) return false;
  try {
    const { data, error } = await sb
      .from("artist_folders")
      .select("id")
      .eq("user_id", userId)
      .eq("area", area)
      .eq("id", id)
      .maybeSingle();
    return !error && Boolean(data);
  } catch {
    return false;
  }
}

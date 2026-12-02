/**
 * Contracts — data access (server only).
 *
 * Every function takes the service-role client AND the signed-in user's id,
 * and every query filters on that id. The tables have RLS on with no
 * policies (migration 024), so nothing in the browser can read them directly.
 * Reads fail soft: a missing table means "migration not applied yet", which
 * the pages show as a notice instead of a 500.
 */
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { asBusinessIdentity, type BusinessIdentity, type SplitRow } from "@/lib/contracts/prefill";

export const CONTRACTS_BUCKET = "artist-contracts";

/** The template id for a document the artist uploaded (an agreement made outside Artispreneur). */
export const UPLOADED_TEMPLATE_ID = "uploaded";

/** Signed copies and uploaded documents: PDF, JPG or PNG up to 15 MB. */
export const SIGNED_MAX_BYTES = 15 * 1024 * 1024;
export const SIGNED_ALLOWED: Record<string, string> = { "application/pdf": ".pdf", "image/jpeg": ".jpg", "image/png": ".png" };

export function safeFileName(name: string): string {
  return name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120) || "signed-contract";
}

export type ContractStatus = "draft" | "final" | "sent" | "signed" | "archived";
export const CONTRACT_STATUSES: ContractStatus[] = ["draft", "final", "sent", "signed", "archived"];
export const STATUS_LABELS: Record<ContractStatus, string> = {
  draft: "Draft",
  final: "Final",
  sent: "Sent",
  signed: "Signed",
  archived: "Archived",
};

export type ContractEventAction =
  | "created"
  | "edited"
  | "status_changed"
  | "ai_drafted"
  | "downloaded"
  | "signed_uploaded"
  | "signed_downloaded"
  | "signed_removed";

export interface ContractListRow {
  id: string;
  templateId: string;
  title: string;
  status: ContractStatus;
  counterpartyName: string | null;
  trackId: string | null;
  hasSignedCopy: boolean;
  effectiveDate: string | null;
  updatedAt: string;
  /** The section it sits in, or null for Unfiled. */
  folderId: string | null;
}

export interface ContractRow extends ContractListRow {
  body: string;
  inputs: Record<string, unknown>;
  signedFileName: string | null;
  signedAt: string | null;
  createdAt: string;
}

export interface ContractEvent {
  action: ContractEventAction;
  detail: string | null;
  createdAt: string;
}

export interface TrackOption {
  id: string;
  title: string;
  isrc: string | null;
  splits: SplitRow[];
}

const LIST_COLUMNS = "id,template_id,title,status,counterparty_name,track_id,signed_file_path,effective_date,updated_at";

type QueryResult = { data: unknown; error: unknown };

/**
 * Run a contracts query asking for the section column (migration 053). If the
 * column isn't there yet, run it again without, so contracts always load.
 */
async function withFolderColumn<R extends QueryResult>(run: (folderColumn: string) => PromiseLike<R>): Promise<R> {
  const first = await run(",folder_id");
  if (!first.error) return first;
  return run("");
}

function listRow(r: Record<string, unknown>): ContractListRow {
  return {
    id: r.id as string,
    templateId: r.template_id as string,
    title: r.title as string,
    status: (r.status as ContractStatus) ?? "draft",
    counterpartyName: (r.counterparty_name as string) ?? null,
    trackId: (r.track_id as string) ?? null,
    hasSignedCopy: Boolean(r.signed_file_path),
    effectiveDate: (r.effective_date as string) ?? null,
    updatedAt: r.updated_at as string,
    folderId: (r.folder_id as string) ?? null,
  };
}

/* ---------------- business identity ---------------- */

export async function loadBusinessIdentity(
  sb: SupabaseClient,
  userId: string,
): Promise<{ identity: BusinessIdentity; ready: boolean }> {
  try {
    const { data, error } = await sb.from("profiles").select("business_identity").eq("user_id", userId).maybeSingle();
    if (error) return { identity: asBusinessIdentity(null), ready: false };
    return { identity: asBusinessIdentity(data?.business_identity), ready: true };
  } catch {
    return { identity: asBusinessIdentity(null), ready: false };
  }
}

export async function saveBusinessIdentity(sb: SupabaseClient, userId: string, identity: BusinessIdentity): Promise<boolean> {
  const { error } = await sb
    .from("profiles")
    .update({ business_identity: identity, updated_at: new Date().toISOString() })
    .eq("user_id", userId);
  return !error;
}

/* ---------------- contracts ---------------- */

export async function listArtistContracts(
  sb: SupabaseClient,
  userId: string,
): Promise<{ contracts: ContractListRow[]; ready: boolean }> {
  try {
    const { data, error } = await withFolderColumn((folderColumn) =>
      sb
        .from("artist_contracts")
        .select(`${LIST_COLUMNS}${folderColumn}`)
        .eq("user_id", userId)
        .order("updated_at", { ascending: false })
        .limit(200),
    );
    if (error) return { contracts: [], ready: false };
    return { contracts: ((data ?? []) as unknown as Record<string, unknown>[]).map(listRow), ready: true };
  } catch {
    return { contracts: [], ready: false };
  }
}

export async function countArtistContracts(sb: SupabaseClient, userId: string): Promise<number | null> {
  try {
    const { count, error } = await sb.from("artist_contracts").select("id", { count: "exact", head: true }).eq("user_id", userId);
    return error ? null : count ?? 0;
  } catch {
    return null;
  }
}

export async function getArtistContract(sb: SupabaseClient, userId: string, id: string): Promise<ContractRow | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await withFolderColumn((folderColumn) =>
    sb
      .from("artist_contracts")
      .select(`${LIST_COLUMNS}${folderColumn},body,inputs,signed_file_name,signed_at,created_at`)
      .eq("user_id", userId)
      .eq("id", id)
      .maybeSingle(),
  );
  if (error || !data) return null;
  const r = data as unknown as Record<string, unknown>;
  return {
    ...listRow(r),
    body: (r.body as string) ?? "",
    inputs: (r.inputs as Record<string, unknown>) ?? {},
    signedFileName: (r.signed_file_name as string) ?? null,
    signedAt: (r.signed_at as string) ?? null,
    createdAt: r.created_at as string,
  };
}

/** The signed copy's storage path, only if the contract belongs to this user. */
export async function getSignedFilePath(sb: SupabaseClient, userId: string, id: string): Promise<string | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await sb.from("artist_contracts").select("signed_file_path").eq("user_id", userId).eq("id", id).maybeSingle();
  return (data?.signed_file_path as string) ?? null;
}

export async function listContractEvents(sb: SupabaseClient, userId: string, contractId: string): Promise<ContractEvent[]> {
  try {
    const { data } = await sb
      .from("artist_contract_events")
      .select("action,detail,created_at")
      .eq("user_id", userId)
      .eq("contract_id", contractId)
      .order("created_at", { ascending: false })
      .limit(50);
    return (data ?? []).map((e) => ({
      action: e.action as ContractEventAction,
      detail: (e.detail as string) ?? null,
      createdAt: e.created_at as string,
    }));
  } catch {
    return [];
  }
}

/** Append to the audit log. Never throws: a logging failure must not block the artist. */
export async function logContractEvent(
  sb: SupabaseClient,
  userId: string,
  contractId: string,
  action: ContractEventAction,
  detail?: string,
): Promise<void> {
  try {
    await sb.from("artist_contract_events").insert({
      contract_id: contractId,
      user_id: userId,
      action,
      detail: detail ? detail.slice(0, 300) : null,
    });
  } catch {
    /* audit log is best effort */
  }
}

/* ---------------- catalog → contract prefill ---------------- */

/** The artist's tracks with their splits, for the "pick a track" shortcut. */
export async function listTrackOptions(sb: SupabaseClient, userId: string): Promise<TrackOption[]> {
  try {
    const { data: tracks, error } = await sb
      .from("catalog_tracks")
      .select("id,title,isrc")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(200);
    if (error || !tracks?.length) return [];
    const ids = tracks.map((t) => t.id as string);
    const { data: splits } = await sb
      .from("catalog_splits")
      .select("track_id,collaborator_name,role,publishing_percentage,master_percentage,pro_affiliation,pro_cae_ipi")
      .eq("user_id", userId)
      .in("track_id", ids);
    const byTrack = new Map<string, SplitRow[]>();
    for (const s of splits ?? []) {
      const list = byTrack.get(s.track_id as string) ?? [];
      list.push({
        name: (s.collaborator_name as string) ?? "",
        role: (s.role as string) ?? "",
        publishingPct: Number(s.publishing_percentage ?? 0),
        masterPct: Number(s.master_percentage ?? 0),
        pro: (s.pro_affiliation as string) ?? "",
        ipi: (s.pro_cae_ipi as string) ?? "",
      });
      byTrack.set(s.track_id as string, list);
    }
    return tracks.map((t) => ({
      id: t.id as string,
      title: (t.title as string) || "Untitled",
      isrc: (t.isrc as string) ?? null,
      splits: byTrack.get(t.id as string) ?? [],
    }));
  } catch {
    return [];
  }
}

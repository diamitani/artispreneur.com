/**
 * Server data access for the free Royalty Health Check (migration 030).
 *
 * Same rule as the Get Official funnel: if Supabase isn't configured or the migration hasn't
 * been applied yet, functions return a harmless value instead of throwing.
 */
import "server-only";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  sanitizeFindings,
  type CheckRequest,
  type GateRow,
  type ListenersId,
  type ProId,
  type Song,
  type SongFinding,
  type StreamResult,
} from "@/lib/royalty-check/check";

export type CheckStatus = GateRow["status"];
export const CHECK_STATUSES: CheckStatus[] = ["new", "in_review", "report_sent", "closed"];

export interface StoredCheck {
  id: string;
  createdAt: string;
  email: string;
  artistName: string;
  legalName: string;
  country: string;
  pro: ProId;
  publisher: string;
  distributor: string;
  mlc: string;
  soundexchange: string;
  splits: string;
  listeners: ListenersId;
  songs: Song[];
  selfCheck: StreamResult[];
  findings: SongFinding[];
  estimatedGapUsd: number | null;
  status: CheckStatus;
  paid: boolean;
  notes: string;
  source: string;
  reportSentAt: string | null;
}

function db() {
  return isSupabaseConfigured() ? createServiceClient() : null;
}

/** Save a new request. Returns the new id, or null when storage isn't available. */
export async function createCheck(req: CheckRequest, selfCheck: StreamResult[], userId?: string): Promise<string | null> {
  const sb = db();
  if (!sb) return null;
  try {
    const { data, error } = await sb
      .from("royalty_checks")
      .insert({
        email: req.email,
        user_id: userId ?? null,
        artist_name: req.artistName,
        legal_name: req.legalName || null,
        country: req.country || null,
        pro: req.pro,
        publisher: req.publisher || null,
        distributor: req.distributor || null,
        mlc: req.mlc,
        soundexchange: req.soundexchange,
        splits: req.splits,
        listeners: req.listeners,
        songs: req.songs,
        self_check: selfCheck,
        source: req.source || null,
      })
      .select("id")
      .single();
    if (error) {
      console.info("[royalty-check] insert skipped:", error.message);
      return null;
    }
    return (data as { id: string }).id;
  } catch (err) {
    console.info("[royalty-check] storage unavailable:", err);
    return null;
  }
}

interface Row {
  id: string;
  created_at: string;
  email: string;
  artist_name: string;
  legal_name: string | null;
  country: string | null;
  pro: ProId;
  publisher: string | null;
  distributor: string | null;
  mlc: string;
  soundexchange: string;
  splits: string;
  listeners: ListenersId;
  songs: Song[] | null;
  self_check: StreamResult[] | null;
  findings: unknown;
  estimated_gap_usd: number | string | null;
  status: CheckStatus;
  paid: boolean;
  notes: string | null;
  source: string | null;
  report_sent_at: string | null;
}

function toCheck(r: Row): StoredCheck {
  return {
    id: r.id,
    createdAt: r.created_at,
    email: r.email,
    artistName: r.artist_name,
    legalName: r.legal_name ?? "",
    country: r.country ?? "",
    pro: r.pro,
    publisher: r.publisher ?? "",
    distributor: r.distributor ?? "",
    mlc: r.mlc,
    soundexchange: r.soundexchange,
    splits: r.splits,
    listeners: r.listeners,
    songs: Array.isArray(r.songs) ? r.songs : [],
    selfCheck: Array.isArray(r.self_check) ? r.self_check : [],
    findings: sanitizeFindings(r.findings),
    // numeric comes back from PostgREST as a string.
    estimatedGapUsd: r.estimated_gap_usd === null ? null : Number(r.estimated_gap_usd),
    status: r.status,
    paid: r.paid,
    notes: r.notes ?? "",
    source: r.source ?? "",
    reportSentAt: r.report_sent_at,
  };
}

/** Newest first. Returns null when storage isn't available. */
export async function listChecks(limit = 500): Promise<StoredCheck[] | null> {
  const sb = db();
  if (!sb) return null;
  try {
    const { data, error } = await sb.from("royalty_checks").select("*").order("created_at", { ascending: false }).limit(limit);
    if (error) {
      console.info("[royalty-check] list skipped:", error.message);
      return null;
    }
    return ((data ?? []) as Row[]).map(toCheck);
  } catch {
    return null;
  }
}

export interface CheckPatch {
  status?: CheckStatus;
  findings?: SongFinding[];
  estimatedGapUsd?: number | null;
  paid?: boolean;
  notes?: string;
}

export async function updateCheck(id: string, patch: CheckPatch): Promise<boolean> {
  const sb = db();
  if (!sb) return false;
  try {
    const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (patch.status) {
      row.status = patch.status;
      if (patch.status === "report_sent") row.report_sent_at = new Date().toISOString();
    }
    if (patch.findings) row.findings = patch.findings;
    if (patch.estimatedGapUsd !== undefined) row.estimated_gap_usd = patch.estimatedGapUsd;
    if (patch.paid !== undefined) row.paid = patch.paid;
    if (patch.notes !== undefined) row.notes = patch.notes;
    const { error } = await sb.from("royalty_checks").update(row).eq("id", id);
    if (error) console.info("[royalty-check] update failed:", error.message);
    return !error;
  } catch {
    return false;
  }
}

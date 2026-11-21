import {catalogScopeError} from "@/lib/catana/workspace-safety";
/**
 * WS9 spine server access. Fail graceful everywhere: when Supabase is not
 * configured or migrations 036 to 039 are not applied yet, reads return
 * empty shapes and writes return false. Never throws to the page.
 * Every write carries writer attribution (writer_run_id / run id).
 */
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { getProfile } from "@/lib/entitlements";
import { buildSpineWorks, buildWorthView, rosterRollup, spineCompleteness } from "./model";
import { typeProfileFromRow, type MusicSubtype, type TypeProfile } from "./type-registry";
import type { Registration, SpineFinding, SpineWork } from "./types";
import type { RosterRollup, WorthView } from "./model";

export function spineDb(): SupabaseClient | null {
  return isSupabaseConfigured() ? createServiceClient() : null;
}

async function safeRows<T>(q: PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> {
  try {
    const { data, error } = await q;
    if (error) return [];
    return (data ?? []) as T[];
  } catch {
    return [];
  }
}

export async function loadSpineWorks(sb: SupabaseClient, userId: string): Promise<SpineWork[]> {
  if(await catalogScopeError(sb,userId))return [];
  const [tracks, splits, regs] = await Promise.all([
    safeRows<Record<string, unknown>>(
      sb.from("catalog_tracks").select("id,user_id,title,isrc,iswc,upc,status,metadata,completeness_score,release_date").eq("user_id", userId).limit(500),
    ),
    safeRows<Record<string, unknown>>(
      sb.from("catalog_splits").select("*").eq("user_id", userId).limit(2000),
    ),
    safeRows<Record<string, unknown>>(
      sb.from("spine_registrations").select("*").eq("user_id", userId).limit(2000),
    ),
  ]);
  const registrations: Registration[] = regs.map((r) => ({
    workKey: String(r.work_key ?? ""),
    registry: r.registry as Registration["registry"],
    status: r.status as Registration["status"],
    source: (r.source as Registration["source"]) ?? "operator",
    lookupDate: (r.lookup_date as string | null) ?? null,
    citation: (r.citation as Registration["citation"]) ?? null,
    externalRef: (r.external_ref as string | null) ?? null,
  }));
  return buildSpineWorks(
    tracks as never,
    splits as never,
    registrations,
  );
}

export async function loadFindings(sb: SupabaseClient, userId: string): Promise<SpineFinding[]> {
  const rows = await safeRows<Record<string, unknown>>(
    sb.from("spine_findings").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(500),
  );
  return rows.map((r) => ({
    workKey: String(r.work_key ?? ""),
    registry: (r.registry as SpineFinding["registry"]) ?? null,
    ruleId: String(r.rule_id ?? ""),
    severity: (r.severity as SpineFinding["severity"]) ?? "medium",
    title: String(r.title ?? ""),
    detail: String(r.detail ?? ""),
    citation: (r.citation as SpineFinding["citation"]) ?? null,
    deadline: (r.deadline as string | null) ?? null,
    estimatedLowUsd: r.estimated_low_usd === null || r.estimated_low_usd === undefined ? null : Number(r.estimated_low_usd),
    estimatedHighUsd: r.estimated_high_usd === null || r.estimated_high_usd === undefined ? null : Number(r.estimated_high_usd),
    estimateBasis: (r.estimate_basis as string | null) ?? null,
    artistVisible: Boolean(r.artist_visible),
  }));
}

export async function loadWorth(sb: SupabaseClient, userId: string): Promise<WorthView> {
  const [works, findings, dsp, ledger] = await Promise.all([
    loadSpineWorks(sb, userId),
    loadFindings(sb, userId),
    safeRows<Record<string, unknown>>(
      sb.from("catalog_dsp_sync").select("track_id,platform,stream_count,estimated_royalties,unclaimed_royalties,last_synced_at").eq("user_id", userId).limit(1000),
    ),
    // Royalty ledger (038) may not be applied yet: safeRows returns [].
    safeRows<Record<string, unknown>>(
      sb.from("royalty_ledger").select("share_usd,period_end,created_at").eq("user_id", userId).limit(2000),
    ),
  ]);
  // Trailing 12 months of ledger share income: the only income figure the
  // $20K progress view will use. DSP sync estimates never count as income.
  const cutoff = new Date(Date.now() - 365 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  const recent = ledger.filter((r) => {
    const end = (r.period_end as string | null) ?? (r.created_at as string | null)?.slice(0, 10) ?? null;
    return end === null || end >= cutoff;
  });
  const ledgerAnnualUsd = ledger.length > 0
    ? Math.round(recent.reduce((a, r) => a + Number(r.share_usd ?? 0), 0) * 100) / 100
    : null;
  return buildWorthView({
    works,
    findings,
    dsp: dsp as never,
    ledgerAnnualUsd,
    ledgerBasis: ledgerAnnualUsd !== null ? "Royalty ledger share rows, trailing 12 months (royalty_ledger)." : null,
  });
}

/** EPK-from-spine input for the EPK engine: works plus verified metrics. */
export async function loadEpkSpineInput(sb: SupabaseClient, userId: string) {
  const { buildEpkSpineInput } = await import("./epk");
  const [works, dsp] = await Promise.all([
    loadSpineWorks(sb, userId),
    safeRows<Record<string, unknown>>(
      sb.from("catalog_dsp_sync").select("track_id,platform,stream_count,estimated_royalties,unclaimed_royalties,last_synced_at").eq("user_id", userId).limit(1000),
    ),
  ]);
  return buildEpkSpineInput({ works, dsp: dsp as never });
}

export async function loadProfileBridge(sb: SupabaseClient, userId: string) {
  const profile = await getProfile(sb, userId).catch(() => null);
  // Type model from the ONE registry (type-registry.ts). Defaults are the
  // shared core (musician, self) when migration 039 is not applied yet.
  let typeProfile: TypeProfile = typeProfileFromRow(null);
  try {
    const { data } = await sb
      .from("profiles")
      .select("artist_kind,music_subtypes,also_kinds,operator_role,type_source,type_confidence,business_identity")
      .eq("user_id", userId)
      .maybeSingle();
    if (data) typeProfile = typeProfileFromRow(data as Record<string, unknown>);
  } catch {
    // Migration 039 not applied yet: defaults above stand.
  }
  const artistKind = typeProfile.artistKind;
  const musicSubtypes: MusicSubtype[] = typeProfile.musicSubtypes;
  const works = await loadSpineWorks(sb, userId);
  const identity = (profile as unknown as { business_identity?: Record<string, unknown> } | null)?.business_identity ?? null;
  // business_identity is not on the Profile type; read it defensively.
  let biz: Record<string, unknown> = {};
  try {
    const { data } = await sb.from("profiles").select("business_identity").eq("user_id", userId).maybeSingle();
    biz = ((data as { business_identity?: Record<string, unknown> } | null)?.business_identity ?? {}) as Record<string, unknown>;
  } catch {
    biz = identity ?? {};
  }
  // Business Registration Setup seeds the spine: the formed entity and the
  // registration answers from intake are spine inputs, not separate data.
  let intake: Record<string, unknown> = {};
  try {
    const { data } = await sb.from("profiles").select("intake").eq("user_id", userId).maybeSingle();
    intake = ((data as { intake?: Record<string, unknown> } | null)?.intake ?? {}) as Record<string, unknown>;
  } catch {
    intake = {};
  }
  const completeness = spineCompleteness({
    hasLegalName: Boolean(biz.legalName),
    hasProAffiliation: Boolean(biz.proAffiliation) || Boolean(intake.proStatus),
    hasIpi: Boolean(biz.ipi),
    works,
    artistTypeSet: true,
    hasBusinessEntity: Boolean(biz.entityName || biz.legalName),
  });
  return { artistKind, musicSubtypes, typeProfile, completeness, works };
}

/**
 * The ONLY type write path. Requires an explicit source every time:
 * there is no default or silent re-typing. Appends to type_history
 * (append-only) and stamps type_set_at. Returns false when migration
 * 039 is not applied yet.
 */
export async function saveTypeProfile(
  sb: SupabaseClient,
  userId: string,
  next: { artistKind: TypeProfile["artistKind"]; musicSubtypes: MusicSubtype[]; alsoKinds?: TypeProfile["alsoKinds"]; operatorRole?: TypeProfile["operatorRole"] },
  source: TypeProfile["typeSource"],
  note: string,
  confidence = 1,
): Promise<boolean> {
  const { appendTypeHistory } = await import("./type-registry");
  try {
    const { data } = await sb.from("profiles").select("type_history").eq("user_id", userId).maybeSingle();
    const history = appendTypeHistory((data as { type_history?: unknown } | null)?.type_history, {
      at: new Date().toISOString(),
      kind: next.artistKind,
      musicSubtypes: next.musicSubtypes,
      source,
      note: note.slice(0, 300),
    });
    const { error } = await sb
      .from("profiles")
      .update({
        artist_kind: next.artistKind,
        music_subtypes: next.musicSubtypes,
        also_kinds: next.alsoKinds ?? [],
        operator_role: next.operatorRole ?? "self",
        type_source: source,
        type_confidence: confidence,
        type_set_at: new Date().toISOString(),
        type_history: history,
      })
      .eq("user_id", userId);
    return !error;
  } catch {
    return false;
  }
}

/** Persist cited findings from an audit run. Returns false when storage is unavailable. */
export async function saveFindings(
  sb: SupabaseClient,
  userId: string,
  findings: SpineFinding[],
  runId: string,
  writerRunId: string,
): Promise<boolean> {
  try {
    const { error: runError } = await sb.from("spine_audit_runs").insert({
      id: runId,
      user_id: userId,
      source: "mixed",
      findings_count: findings.length,
      writer_run_id: writerRunId,
    });
    if (runError) return false;
    if (findings.length === 0) return true;
    const rows = findings.map((f) => ({
      user_id: userId,
      audit_run_id: runId,
      work_key: f.workKey,
      registry: f.registry,
      rule_id: f.ruleId,
      severity: f.severity,
      title: f.title,
      detail: f.detail,
      citation: f.citation,
      deadline: f.deadline,
      estimated_low_usd: f.estimatedLowUsd,
      estimated_high_usd: f.estimatedHighUsd,
      estimate_basis: f.estimateBasis,
      artist_visible: f.artistVisible,
    }));
    const { error } = await sb.from("spine_findings").insert(rows);
    return !error;
  } catch {
    return false;
  }
}

export async function saveRegistration(sb: SupabaseClient, userId: string, reg: Registration): Promise<boolean> {
  try {
    const { error } = await sb.from("spine_registrations").upsert(
      {
        user_id: userId,
        work_key: reg.workKey,
        registry: reg.registry,
        status: reg.status,
        source: reg.source,
        lookup_date: reg.lookupDate,
        citation: reg.citation,
        external_ref: reg.externalRef,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,work_key,registry" },
    );
    return !error;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* Roster (C): workspace from 036, seats from profiles                 */
/* ------------------------------------------------------------------ */

export interface RosterWorkspace {
  id: string;
  name: string;
  seats: number;
  rollup: RosterRollup;
  available: boolean;
}

export async function loadRoster(sb: SupabaseClient, ownerUserId: string): Promise<RosterWorkspace> {
  const empty: RosterRollup = rosterRollup([]);
  const profile = await getProfile(sb, ownerUserId).catch(() => null);
  const seats = profile?.subscription_seats ?? 1;
  const workspaces = await safeRows<Record<string, unknown>>(
    sb.from("label_workspaces").select("id,name").eq("owner_user_id", ownerUserId).limit(1),
  );
  if (workspaces.length === 0) {
    // Fail graceful empty state: the owner alone, no roster table yet.
    const works = await loadSpineWorks(sb, ownerUserId);
    const findings = await loadFindings(sb, ownerUserId);
    return {
      id: "",
      name: "Your roster",
      seats,
      available: false,
      rollup: rosterRollup([{ artistUserId: ownerUserId, artistName: "You", works, findings }]),
    };
  }
  const ws = workspaces[0];
  const members = await safeRows<Record<string, unknown>>(
    sb.from("roster_members").select("artist_user_id").eq("workspace_id", String(ws.id)).eq("status", "active").limit(500),
  );
  const artistIds = [ownerUserId, ...members.map((m) => String(m.artist_user_id))];
  const inputs = await Promise.all(
    Array.from(new Set(artistIds)).map(async (id) => ({
      artistUserId: id,
      artistName: id === ownerUserId ? "You (owner)" : id,
      works: await loadSpineWorks(sb, id),
      findings: await loadFindings(sb, id),
    })),
  );
  return { id: String(ws.id), name: String(ws.name ?? "Roster"), seats, available: true, rollup: rosterRollup(inputs) };
}

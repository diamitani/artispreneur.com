/**
 * Royalty sweep, piece one: verify every catalog track with an ISRC against
 * free public sources (MusicBrainz live, no key) and record findings for the
 * registries no public API covers (PRO repertory, The MLC, SoundExchange).
 *
 * Honest limits, same as lib/spine/musicbrainz.ts: a MusicBrainz hit proves a
 * public database links the ISRC to a recording, not that royalties are
 * registered; a miss is not proof the ISRC is wrong. Every network failure
 * becomes verdict "lookup_error", never a guess.
 */
import { randomUUID } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { MANUAL_REGISTRY_CHECKS, verifySongsLive, type FetchLike } from "@/lib/spine/musicbrainz";
import { saveFindings } from "@/lib/spine/server";
import type { SpineFinding } from "@/lib/spine/types";

/** Live lookups per sweep (MusicBrainz allows about 1 request/second). */
export const SWEEP_LIVE_MAX = 5;

export interface SweepWork {
  track_id: string;
  title: string;
  isrc: string | null;
  status: "found" | "missing" | "invalid_isrc" | "lookup_error" | "no_isrc" | "skipped";
  summary: string;
  musicbrainz_url: string | null;
}

export interface SweepResult {
  ok: boolean;
  run_id: string | null;
  tracks_total: number;
  checked_live: number;
  found: number;
  missing: number;
  errors: number;
  without_isrc: number;
  skipped_over_limit: number;
  works: SweepWork[];
  manual_checks: typeof MANUAL_REGISTRY_CHECKS;
  findings_saved: boolean;
  limitations: string;
}

const LIMITATIONS =
  "Checked live against MusicBrainz (public, community-maintained). A match links the ISRC to a recording publicly; it is not proof of registration or payment, and a miss is not proof the ISRC is wrong. ASCAP/BMI (Songview), The MLC and SoundExchange are not covered by a free public API; check each work by hand at the links in manual_checks.";

export async function sweepCatalog(
  sb: SupabaseClient,
  userId: string,
  opts: { fetchImpl?: FetchLike; max?: number } = {},
): Promise<SweepResult> {
  const { data: tracks, error } = await sb
    .from("catalog_tracks")
    .select("id,title,isrc")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) {
    return { ok: false, run_id: null, tracks_total: 0, checked_live: 0, found: 0, missing: 0, errors: 0, without_isrc: 0, skipped_over_limit: 0, works: [], manual_checks: MANUAL_REGISTRY_CHECKS, findings_saved: false, limitations: LIMITATIONS };
  }

  const rows = (tracks ?? []) as { id: string; title: string | null; isrc: string | null }[];
  const works: SweepWork[] = [];
  const findings: SpineFinding[] = [];
  const runId = randomUUID();
  const max = opts.max ?? SWEEP_LIVE_MAX;

  const withIsrc = rows.filter((t) => t.isrc && t.isrc.trim());
  const live = withIsrc.slice(0, max);
  const skipped = withIsrc.slice(max);
  for (const t of rows.filter((x) => !x.isrc || !x.isrc.trim())) {
    works.push({ track_id: t.id, title: t.title ?? "Untitled", isrc: null, status: "no_isrc", summary: "No ISRC on this track, so public registries cannot be checked.", musicbrainz_url: null });
  }
  for (const t of skipped) {
    works.push({ track_id: t.id, title: t.title ?? "Untitled", isrc: t.isrc, status: "skipped", summary: `Over the per-sweep live lookup limit of ${max}; run again to check more.`, musicbrainz_url: null });
  }

  const verified = await verifySongsLive(
    live.map((t) => ({ title: t.title ?? "Untitled", isrc: t.isrc!.trim() })),
    { max, delayMs: 1100, timeoutMs: 4000, fetchImpl: opts.fetchImpl },
  );

  let found = 0, missing = 0, errors = 0;
  for (let i = 0; i < live.length; i++) {
    const t = live[i];
    const v = verified[i];
    const status: SweepWork["status"] =
      v.verdict === "verified_live" ? "found"
      : v.verdict === "lookup_error" ? "lookup_error"
      : v.verdict === "invalid_isrc" ? "invalid_isrc"
      : "missing";
    if (status === "found") found++;
    else if (status === "missing" || status === "invalid_isrc") missing++;
    else errors++;
    works.push({ track_id: t.id, title: t.title ?? "Untitled", isrc: t.isrc, status, summary: v.summary, musicbrainz_url: v.musicbrainz_url });
    if (status === "missing" || status === "invalid_isrc") {
      findings.push({
        workKey: t.id,
        registry: null,
        ruleId: status === "invalid_isrc" ? "sweep-invalid-isrc" : "sweep-isrc-not-in-public-db",
        severity: status === "invalid_isrc" ? "high" : "medium",
        title: status === "invalid_isrc" ? "ISRC format is invalid" : "ISRC not found in the public MusicBrainz database",
        detail: `${v.summary} Next: check this work by hand at the ASCAP/BMI Songview repertory, The MLC portal and SoundExchange ISRC search (links in the sweep result).`,
        citation: { source: "MusicBrainz (public, live)", url: v.musicbrainz_url ?? "https://musicbrainz.org/", lookupDate: new Date().toISOString(), note: "Free public lookup; absence is not proof the work is unregistered." },
        deadline: null,
        estimatedLowUsd: null,
        estimatedHighUsd: null,
        estimateBasis: null,
        artistVisible: true,
      });
    }
  }

  const findingsSaved = await saveFindings(sb, userId, findings, runId, runId);
  return {
    ok: true,
    run_id: runId,
    tracks_total: rows.length,
    checked_live: live.length,
    found,
    missing,
    errors,
    without_isrc: rows.length - withIsrc.length,
    skipped_over_limit: skipped.length,
    works,
    manual_checks: MANUAL_REGISTRY_CHECKS,
    findings_saved: findingsSaved,
    limitations: LIMITATIONS,
  };
}

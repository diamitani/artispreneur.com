/**
 * EIN progress per artist. "done" is what the artist told us: the IRS offers no
 * way for us to check it. Dates are when they told us.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export type EinAction = "start" | "done" | "reset";

export interface EinRecord {
  status: "not_started" | "started" | "done";
  startedAt: string | null;
  completedAt: string | null;
  last4: string | null;
}

export const NO_EIN: EinRecord = { status: "not_started", startedAt: null, completedAt: null, last4: null };

export interface EinRow {
  status: string;
  started_at: string | null;
  completed_at: string | null;
  ein_token?: string | null;
  ein_last4: string | null;
}

export const toRecord = (r: EinRow | null): EinRecord =>
  r ? { status: r.status === "done" ? "done" : "started", startedAt: r.started_at, completedAt: r.completed_at, last4: r.ein_last4 } : NO_EIN;

/** The row after an action. Starting again never undoes "done" or moves dates. */
export function nextEinRow(current: EinRow | null, action: "start" | "done", now: string, saved?: { token: string; last4: string }) {
  const done = action === "done" || current?.status === "done";
  return {
    status: done ? "done" : "started",
    started_at: current?.started_at ?? now,
    completed_at: done ? current?.completed_at ?? now : null,
    ein_token: saved?.token ?? current?.ein_token ?? null,
    ein_last4: saved?.last4 ?? current?.ein_last4 ?? null,
    updated_at: now,
  };
}

const COLUMNS = "status,started_at,completed_at,ein_token,ein_last4";

/** Null means the record could not be read; callers must not treat that as "not started". */
export async function readEin(sb: SupabaseClient, userId: string): Promise<EinRecord | null> {
  const { data, error } = await sb.from("artist_ein").select(COLUMNS).eq("user_id", userId).maybeSingle();
  return error ? null : toRecord(data as EinRow | null);
}

export async function writeEin(sb: SupabaseClient, userId: string, action: EinAction, source: string, token?: string): Promise<{ ok: true; record: EinRecord } | { ok: false; error: string }> {
  const failed = { ok: false as const, error: "Couldn't save your EIN progress. Try again." };
  if (action === "reset") {
    const { error } = await sb.from("artist_ein").delete().eq("user_id", userId);
    return error ? failed : { ok: true, record: NO_EIN };
  }
  let saved: { token: string; last4: string } | undefined;
  if (token) {
    const { data } = await sb.from("sensitive_tokens").select("token,last4").eq("user_id", userId).eq("token", token).eq("kind", "ein").is("deleted_at", null).maybeSingle();
    if (!data) return { ok: false, error: "That saved EIN wasn't found. Add it again." };
    saved = data as { token: string; last4: string };
  }
  const current = await sb.from("artist_ein").select(COLUMNS).eq("user_id", userId).maybeSingle();
  if (current.error) return failed;
  const row = nextEinRow(current.data as EinRow | null, action, new Date().toISOString(), saved);
  const { error } = await sb.from("artist_ein").upsert({ ...row, user_id: userId, source: source.slice(0, 40) }, { onConflict: "user_id" });
  return error ? failed : { ok: true, record: toRecord(row) };
}

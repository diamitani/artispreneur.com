/** Storage for two-turn write confirmations (table agent_proposals, migration 030). Server-only. */
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { PROPOSAL_TTL_MS, decideConfirmation, proposalDigest, type ConfirmDecision } from "./confirm";

export interface PendingSummary {
  action: string;
  payload: unknown;
  summary: string;
}

export async function createProposal(
  sb: SupabaseClient, userId: string, action: string, payload: unknown, summary: string, turnId: string,
): Promise<boolean> {
  const { error } = await sb.from("agent_proposals").insert({
    user_id: userId, action, payload, digest: proposalDigest(userId, action, payload), summary: summary.slice(0, 300),
    turn_id: turnId, expires_at: new Date(Date.now() + PROPOSAL_TTL_MS).toISOString(),
  });
  return !error;
}

/**
 * Claim the newest matching proposal if the rules allow it (later turn, not
 * expired, not declined). Marks it used atomically so it runs once.
 */
export async function claimProposal(
  sb: SupabaseClient, userId: string, action: string, payload: unknown, ctx: { turnId: string; latestUserText: string },
): Promise<ConfirmDecision | { ok: false; reason: "store_error" }> {
  const { data, error } = await sb.from("agent_proposals")
    .select("id,turn_id,expires_at,used_at")
    .eq("user_id", userId).eq("digest", proposalDigest(userId, action, payload)).is("used_at", null)
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) return { ok: false, reason: "store_error" };
  const decision = decideConfirmation(
    data ? { turnId: data.turn_id, expiresAt: data.expires_at, usedAt: data.used_at } : null, ctx,
  );
  if (!decision.ok) return decision;
  const claimed = await sb.from("agent_proposals").update({ used_at: new Date().toISOString() })
    .eq("id", data!.id).is("used_at", null).select("id").maybeSingle();
  if (claimed.error) return { ok: false, reason: "store_error" };
  return claimed.data ? { ok: true } : { ok: false, reason: "used" };
}

/** Unexpired, unused proposals, so the model can repeat the exact change after a "yes". */
export async function listPendingProposals(sb: SupabaseClient, userId: string): Promise<PendingSummary[]> {
  const { data, error } = await sb.from("agent_proposals")
    .select("action,payload,summary")
    .eq("user_id", userId).is("used_at", null).gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false }).limit(5);
  return error ? [] : (data ?? []).map((r) => ({ action: r.action, payload: r.payload, summary: r.summary }));
}

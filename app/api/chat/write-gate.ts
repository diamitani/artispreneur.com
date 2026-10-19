/**
 * The confirm-before-write gate shared by every Ask Artie tool that changes
 * the artist's account (roadmap, contacts, submissions). First call: store a
 * proposal and tell the model to ask "Go ahead?". After the artist says yes,
 * the same call with confirm=true claims it (lib/agent/proposals.ts).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { claimProposal, createProposal } from "@/lib/agent/proposals";

export interface WriteTurn {
  /** Unique per chat request; a proposal can't be confirmed in the turn that made it. */
  turnId: string;
  /** The artist's latest message; "no / wait / cancel" refuses a pending confirmation. */
  latestUserText: string;
}

export interface WriteGateCtx extends WriteTurn {
  sb: SupabaseClient;
  userId: string;
}

export const REFUSAL_MESSAGES: Record<string, string> = {
  none: "There's no matching proposal (or the details changed). Nothing was changed. Call again WITHOUT confirm to propose it, then ask \"Go ahead?\".",
  same_turn: "Not confirmed yet: the artist hasn't answered. Nothing was changed. Show the proposal and ask \"Go ahead?\".",
  declined: "The artist's latest message doesn't confirm (it says no or wait). Nothing was changed.",
  expired: "That proposal expired (30 minutes). Nothing was changed. Propose it again.",
  used: "That change was already applied once. Nothing new was changed. Read the current state to show it.",
  store_error: "Saving changes isn't available right now. Nothing was changed. Tell the artist plainly.",
};

export const confirmField = "true ONLY on the call after the artist said yes to this exact change";

/**
 * Returns null when the write may run now; otherwise the tool result to
 * return instead (a proposal awaiting "Go ahead?", or an honest refusal).
 */
export async function gateWrite(
  ctx: WriteGateCtx, action: string, payload: unknown, summary: string, confirm: boolean | undefined,
): Promise<null | Record<string, unknown>> {
  if (!confirm) {
    const stored = await createProposal(ctx.sb, ctx.userId, action, payload, summary, ctx.turnId);
    if (!stored) return { ok: false, changed: false, error: REFUSAL_MESSAGES.store_error };
    return {
      ok: false,
      changed: false,
      needs_confirmation: true,
      proposal: summary,
      instruction: `Nothing has changed yet. Tell the artist exactly: "${summary} Go ahead?" Only after they say yes, call this tool again with the same arguments and confirm=true.`,
    };
  }
  const v = await claimProposal(ctx.sb, ctx.userId, action, payload, ctx);
  return v.ok ? null : { ok: false, changed: false, error: REFUSAL_MESSAGES[v.reason] ?? "Not confirmed. Nothing was changed." };
}

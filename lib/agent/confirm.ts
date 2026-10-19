/**
 * Two-turn confirmation for agent writes (pure rules; storage in
 * lib/agent/proposals.ts, table agent_proposals, migration 030).
 *
 * A write tool called without confirm=true records a proposal and asks the
 * artist "Go ahead?". The confirming call must repeat the same change, in a
 * LATER chat turn (the artist has to answer), within 30 minutes, and not when
 * their latest message says no. So the model can't propose and execute in
 * one breath, and can't change the payload in between.
 */
import { createHash } from "node:crypto";

export const PROPOSAL_TTL_MS = 30 * 60_000;

export function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value as object).sort().map((k) => `${JSON.stringify(k)}:${canonical((value as Record<string, unknown>)[k])}`).join(",")}}`;
  }
  return JSON.stringify(value ?? null);
}

export function proposalDigest(userId: string, action: string, payload: unknown): string {
  return createHash("sha256").update(`${userId}|${action}|${canonical(payload)}`).digest("hex");
}

/** Words that mean the artist did NOT confirm. */
const DECLINE = /\b(no|nope|nah|don'?t|do not|cancel|stop|wait|hold on|not yet|never ?mind)\b/i;

export function userDeclined(latestUserText: string): boolean {
  return DECLINE.test(latestUserText);
}

export interface PendingProposal {
  turnId: string;
  expiresAt: string;
  usedAt: string | null;
}

export type ConfirmDecision =
  | { ok: true }
  | { ok: false; reason: "none" | "same_turn" | "expired" | "used" | "declined" };

/** Decide whether a confirming call may run, given the matching stored proposal (or none). */
export function decideConfirmation(
  pending: PendingProposal | null,
  ctx: { turnId: string; latestUserText: string },
  now = Date.now(),
): ConfirmDecision {
  if (!pending) return { ok: false, reason: "none" };
  if (pending.usedAt) return { ok: false, reason: "used" };
  if (Date.parse(pending.expiresAt) < now) return { ok: false, reason: "expired" };
  if (pending.turnId === ctx.turnId) return { ok: false, reason: "same_turn" };
  if (userDeclined(ctx.latestUserText)) return { ok: false, reason: "declined" };
  return { ok: true };
}

/**
 * Ask Artie daily message allowance (pure; shared by server and client).
 * Free plan: FREE_DAILY_MESSAGES answered messages per UTC day. Paid plans
 * use their token allowance (no message count). Failed requests are refunded.
 */
import type { Tier } from "@/lib/tiers";

export const FREE_DAILY_MESSAGES = 7;
/** Show the "running low" warning at this many left. */
export const LOW_MESSAGES_WARNING = 2;
/**
 * Token safety net for free chat. Each message reserves 20K tokens, so the
 * old 100K budget ran out at ~6 messages. This keeps 7 reachable while still
 * capping spend; the message count is the real limit.
 */
export const FREE_CHAT_TOKEN_BACKSTOP = 250_000;

export function messageLimitFor(tier: Tier | string | null | undefined): number | null {
  return !tier || tier === "free" ? FREE_DAILY_MESSAGES : null;
}

/** The next 00:00 UTC, when the allowance resets. */
export function nextUtcMidnight(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
}

export interface ChatUsage {
  /** False when this plan has no message count (paid, BYOK, credits). */
  limited: boolean;
  limit: number;
  used: number;
  remaining: number;
  /** ISO time the allowance resets. */
  resetsAt: string;
}

export function usageFrom(limit: number, used: number, now = new Date()): ChatUsage {
  const u = Math.max(0, Math.min(used, limit));
  return { limited: true, limit, used: u, remaining: limit - u, resetsAt: nextUtcMidnight(now).toISOString() };
}

/** "6:00 PM" today or "tomorrow at 6:00 PM", in the viewer's own timezone. */
export function formatReset(resetsAt: string, now = new Date(), timeZone?: string): string {
  const at = new Date(resetsAt);
  const opts: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit", ...(timeZone ? { timeZone } : {}) };
  const time = at.toLocaleTimeString("en-US", opts);
  const day = (d: Date) => d.toLocaleDateString("en-CA", timeZone ? { timeZone } : undefined);
  if (day(at) === day(now)) return `today at ${time}`;
  const tomorrow = new Date(now.getTime() + 86_400_000);
  if (day(at) === day(tomorrow)) return `tomorrow at ${time}`;
  return `${at.toLocaleDateString("en-US", { weekday: "long", ...(timeZone ? { timeZone } : {}) })} at ${time}`;
}

/** The composer line, e.g. "4 of 7 messages left today". */
export function usageLine(u: ChatUsage): string {
  return `${u.remaining} of ${u.limit} message${u.limit === 1 ? "" : "s"} left today`;
}

/** The limit card text (client renders it with the local reset time). */
export function limitMessage(u: Pick<ChatUsage, "limit" | "resetsAt">, now = new Date(), timeZone?: string): string {
  return `You've used all ${u.limit} of today's free Ask Artie messages. They reset ${formatReset(u.resetsAt, now, timeZone)} (your time). Upgrade for a much bigger daily allowance, or add your own AI key.`;
}

/**
 * Ask Artie daily message allowance (pure; shared by server and client).
 * Free plan: FREE_DAILY_MESSAGES answered messages per UTC day. Paid plans
 * use their token allowance (no message count). Failed requests are refunded.
 */
import type { Tier } from "@/lib/tiers";

/**
 * Free-plan answered messages per UTC day. Owner target (2026-10-23): at
 * least 20. The message count is the real limit; the serving path (free
 * pool vs paid gateway) decides what each message costs Artispreneur -
 * see lib/ai/free-pool.ts. Env override is a kill switch, not a promise:
 * pool capacity is shared across all free users.
 */
export const FREE_DAILY_MESSAGES = (() => {
  const raw = Number(process.env.ARTISPRENEUR_FREE_DAILY_MESSAGES);
  return Number.isInteger(raw) && raw >= 1 && raw <= 100 ? raw : 20;
})();
/** Show the "running low" warning at this many left. */
export const LOW_MESSAGES_WARNING = 2;
/**
 * Token safety net for free chat when the GATEWAY path serves it (pool
 * turns spend no gateway tokens). Each message reserves 20K up front and
 * settles to real usage (~11-13k for short turns), so 20 answered messages
 * land around 220-260k actual; 400k keeps 20 reachable on heavier turns
 * while still capping spend. The message count is the real limit.
export const FREE_DAILY_MESSAGES = 20;
/** Show the "running low" warning at this many left. */
export const LOW_MESSAGES_WARNING = 2;
/**
 * Token safety net for free chat. Free turns now run on the free pool
 * (lib/ai/free-pool.ts), never the paid gateway, so this backstop only
 * guards the legacy budget path if it is ever re-enabled for free users.
 * 20 messages must stay reachable: at a 20K reserve per message the floor
 * is 400K. The message count is the real limit.
 */
export const FREE_CHAT_TOKEN_BACKSTOP = 400_000;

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
  return `You've used all ${u.limit} of today's free Ask Artie messages. They reset ${formatReset(u.resetsAt, now, timeZone)} (your time). Add your own free AI key for unlimited messages, or upgrade for a much bigger daily allowance.`;
}

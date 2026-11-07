/** Pure rate-limit math (no Cloudflare imports, so tests can run it). */
export interface LimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: string;
}

export type Limiter = (callerKey: string) => Promise<LimitResult>;

export function utcDay(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function nextUtcMidnight(now: Date = new Date()): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
  return d.toISOString();
}

/** Pure decision, shared by the Durable Object and the tests. */
export function decide(countBefore: number, limit: number, now: Date = new Date()): LimitResult & { countAfter: number } {
  const allowed = countBefore < limit;
  const countAfter = allowed ? countBefore + 1 : countBefore;
  return { allowed, limit, remaining: Math.max(0, limit - countAfter), resetAt: nextUtcMidnight(now), countAfter };
}

export async function hashCaller(ip: string, day: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${day}:${ip}`));
  return Array.from(new Uint8Array(bytes).slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}

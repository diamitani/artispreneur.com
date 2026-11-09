/**
 * Daily rate limit for anonymous callers (plan: 100 calls a day per IP).
 *
 * One Durable Object per (IP, UTC day). Plain-English: each visitor gets a
 * little counter that lives on Cloudflare and survives restarts, so the
 * limit is exact across every data center (unlike an in-memory counter).
 * The IP is hashed before it is used as a name, so raw IPs are never stored.
 */
import { DurableObject } from "cloudflare:workers";
import { decide, hashCaller, utcDay, type LimitResult, type Limiter } from "./limits";

export type { LimitResult, Limiter };

export class RateLimiter extends DurableObject {
  async hit(limit: number): Promise<LimitResult> {
    const before = (await this.ctx.storage.get<number>("count")) ?? 0;
    const result = decide(before, limit);
    if (result.allowed) await this.ctx.storage.put("count", result.countAfter);
    // Clean up the day's counter automatically a day after it ends.
    if (before === 0) await this.ctx.storage.setAlarm(Date.parse(result.resetAt) + 86_400_000);
    const { countAfter: _c, ...out } = result;
    return out;
  }

  async alarm() {
    await this.ctx.storage.deleteAll();
  }
}

/** Limiter backed by the RateLimiter Durable Object namespace. */
export function durableLimiter(ns: DurableObjectNamespace<RateLimiter>, limit: number): Limiter {
  return async (callerKey) => {
    const day = utcDay();
    const name = await hashCaller(callerKey, day);
    return ns.get(ns.idFromName(`${day}:${name}`)).hit(limit);
  };
}

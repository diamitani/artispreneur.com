/**
 * In-memory per-instance token-bucket rate limiter (server-only).
 *
 * Phase 0 hardening for /api/chat and /api/services/run: closes the
 * open-burn hole where anonymous callers could hammer a paid AI gateway.
 *
 * MULTI-INSTANCE CAVEAT: this bucket lives in the Node process memory of a
 * single server instance. On multi-instance deployments (e.g. Vercel
 * serverless with many concurrent lambdas) each instance enforces its own
 * buckets, so the effective global limit is roughly `limit x instances`.
 * That still blunts a single scripted abuser (each instance throttles them)
 * and is the honest Phase 0 answer without adding a new key/service.
 * If we ever need exact global limits, move the buckets into Supabase
 * (token_budgets-style table) or Redis — no API-key changes required.
 *
 * Budgets (daily token spend caps) are in lib/budgets.ts and ARE persisted
 * in Supabase, so those hold globally across instances.
 */
import "server-only";

interface Bucket {
  /** Currently available tokens (fractional). */
  tokens: number;
  /** Last refill timestamp (ms epoch). */
  lastRefillMs: number;
}

const buckets = new Map<string, Bucket>();

/** Lazily drop buckets idle for a full day so the map can't grow unbounded. */
const MAX_IDLE_MS = 24 * 60 * 60 * 1000;
const PRUNE_AT_SIZE = 5000;

function pruneStaleBuckets(nowMs: number): void {
  buckets.forEach((bucket, key) => {
    if (nowMs - bucket.lastRefillMs > MAX_IDLE_MS) buckets.delete(key);
  });
}

export interface RateLimitSpec {
  /** Bucket identity, e.g. "chat" or "services-run". Caller prefixes user id. */
  key: string;
  /** Max burst: tokens the bucket can hold. */
  capacity: number;
  /** Sustained refill rate, tokens per second. */
  refillPerSecond: number;
}

export interface RateLimitResult {
  allowed: boolean;
  /** Seconds until at least one token is available (0 when allowed). */
  retryAfterSeconds: number;
  /** The bucket capacity that was applied. */
  limit: number;
  /** Tokens remaining after this attempt (0 when denied). */
  remaining: number;
}

/**
 * Attempt to consume one token from the named bucket. Creates the bucket on
 * first use. Token bucket: `capacity` sets the max burst, `refillPerSecond`
 * sets the sustained rate.
 */
export function takeToken(spec: RateLimitSpec): RateLimitResult {
  const nowMs = Date.now();
  if (buckets.size > PRUNE_AT_SIZE) pruneStaleBuckets(nowMs);

  let bucket = buckets.get(spec.key);
  if (!bucket) {
    bucket = { tokens: spec.capacity, lastRefillMs: nowMs };
    buckets.set(spec.key, bucket);
  } else {
    const elapsedSec = (nowMs - bucket.lastRefillMs) / 1000;
    bucket.tokens = Math.min(
      spec.capacity,
      bucket.tokens + elapsedSec * spec.refillPerSecond,
    );
    bucket.lastRefillMs = nowMs;
  }

  if (bucket.tokens >= 1) {
    bucket.tokens -= 1;
    return {
      allowed: true,
      retryAfterSeconds: 0,
      limit: spec.capacity,
      remaining: Math.floor(bucket.tokens),
    };
  }

  const retryAfterSeconds = Math.ceil((1 - bucket.tokens) / spec.refillPerSecond);
  return {
    allowed: false,
    retryAfterSeconds: Math.max(retryAfterSeconds, 1),
    limit: spec.capacity,
    remaining: 0,
  };
}

/**
 * Per-user, per-endpoint rate limits applied at the top of the AI POST
 * handlers. Each endpoint gets a short burst window (per-minute) and a
 * longer sustained window (per-hour) — both must pass.
 */
const ENDPOINT_LIMITS: Record<string, { minute: number; hour: number }> = {
  // Chat streams multi-step agentic loops (up to 6 tool steps); 20/min
  // burst with 200/hour sustained keeps real artists comfortable while a
  // scripted re-send loop gets throttled fast.
  chat: { minute: 20, hour: 200 },
  // Service runs are single heavier executions.
  "services-run": { minute: 30, hour: 300 },
  // Integration status checks and connect/disconnect actions.
  integrations: { minute: 30, hour: 300 },
  "integrations-connect": { minute: 10, hour: 100 },
  // Custom GPT connection: reads and saves of documents.
  gpt: { minute: 30, hour: 300 },
  "gpt-key": { minute: 5, hour: 20 },
};

export interface EndpointRateCheck {
  allowed: boolean;
  retryAfterSeconds: number;
  /** Which window tripped, for the 429 message. */
  window: "minute" | "hour" | null;
}

/**
 * Run both rate windows for a signed-in user on an endpoint.
 * Fail open on unexpected errors: a limiter bug must never hard-block
 * every user of the product.
 */
export function checkEndpointRateLimit(
  userId: string,
  endpoint: keyof typeof ENDPOINT_LIMITS,
): EndpointRateCheck {
  try {
    const { minute, hour } = ENDPOINT_LIMITS[endpoint];
    const base = `ratelimit:${endpoint}:${userId}`;

    const perMinute = takeToken({
      key: `${base}:min`,
      capacity: minute,
      refillPerSecond: minute / 60,
    });
    if (!perMinute.allowed) {
      return { allowed: false, retryAfterSeconds: perMinute.retryAfterSeconds, window: "minute" };
    }

    const perHour = takeToken({
      key: `${base}:hour`,
      capacity: hour,
      refillPerSecond: hour / 3600,
    });
    if (!perHour.allowed) {
      return { allowed: false, retryAfterSeconds: perHour.retryAfterSeconds, window: "hour" };
    }

    return { allowed: true, retryAfterSeconds: 0, window: null };
  } catch {
    return { allowed: true, retryAfterSeconds: 0, window: null };
  }
}

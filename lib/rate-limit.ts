/**
 * Token-bucket rate limiter (server-only).
 *
 * Global buckets live in Supabase (migration 019: public.rate_limit_buckets,
 * consumed atomically via the consume_rate_limit_bucket RPC), so every Vercel
 * serverless instance enforces the same limits — the effective limit is no
 * longer `limit x instances`.
 *
 * Resilience: if Supabase is unreachable or migration 019 has not been applied
 * yet, we fall back to the original in-memory buckets (per-instance) instead
 * of failing closed. A limiter bug must never hard-block the product.
 *
 * NOTE: checkEndpointRateLimit / takeToken are async now — callers must await.
 */
import "server-only";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";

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

/** In-memory fallback: the original per-instance token bucket. */
function takeTokenLocal(spec: RateLimitSpec): RateLimitResult {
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

interface RpcConsumeResult {
  allowed: boolean;
  remaining: number;
  retry_after_seconds: number;
  limit: number;
}

/** Global bucket: one atomic RPC against Supabase (migration 019). */
async function takeTokenGlobal(spec: RateLimitSpec): Promise<RateLimitResult> {
  const sb = createServiceClient();
  const { data, error } = await sb.rpc("consume_rate_limit_bucket", {
    p_key: spec.key,
    p_capacity: spec.capacity,
    p_refill_per_second: spec.refillPerSecond,
  });
  if (error || !data) {
    throw new Error(
      `[rate-limit] RPC failed: ${error?.message ?? "no data"}`,
    );
  }
  const r = data as RpcConsumeResult;
  return {
    allowed: r.allowed,
    retryAfterSeconds: r.retry_after_seconds,
    limit: r.limit,
    remaining: r.remaining,
  };
}

/**
 * Attempt to consume one token from the named bucket. Global (Supabase) when
 * available, in-memory per-instance fallback otherwise. Fail open on
 * unexpected errors: a limiter bug must never hard-block every user.
 */
export async function takeToken(spec: RateLimitSpec): Promise<RateLimitResult> {
  if (isSupabaseConfigured()) {
    try {
      return await takeTokenGlobal(spec);
    } catch (err) {
      console.error("[rate-limit] global bucket failed, using local fallback:", err);
    }
  }
  return takeTokenLocal(spec);
}

/**
 * Per-user, per-endpoint rate limits applied at the top of the AI POST
 * handlers. Each endpoint gets a short burst window (per-minute) and a
 * longer sustained window (per-hour) — both must pass.
 */
const ENDPOINT_LIMITS: Record<string, { minute: number; hour: number }> = {
  // Chat streams multi-step agentic loops (up to AGENT_MAX_STEPS tool steps, default 25); 20/min
  // burst with 200/hour sustained keeps real artists comfortable while a
  // scripted re-send loop gets throttled fast.
  chat: { minute: 20, hour: 200 },
  // Chat attachments: each sign + complete pair is one upload.
  "chat-upload": { minute: 20, hour: 200 },
  // Service runs are single heavier executions.
  "services-run": { minute: 30, hour: 300 },
  // Integration status checks and connect/disconnect actions.
  integrations: { minute: 30, hour: 300 },
  "integrations-connect": { minute: 10, hour: 100 },
  "integrations-catalog": { minute: 30, hour: 300 },
  "agent-actions": { minute: 20, hour: 200 },
  // Signed-in MCP executor writes (save, catalog, EPK, approval drafts).
  "mcp-writes": { minute: 20, hour: 200 },
  submissions: { minute: 30, hour: 300 },
  // Custom GPT connection: reads and saves of documents.
  gpt: { minute: 30, hour: 300 },
  "gpt-key": { minute: 5, hour: 20 },
  // Catalogue: uploads and imports trigger storage writes, AI evaluation and
  // outbound fetches, so they get tighter limits than plain reads.
  "catalog-upload": { minute: 20, hour: 200 },
  // Secure forms (SSN/TIN, card setup) and royalty portal runs: tight on purpose.
  "secure-tax-id": { minute: 3, hour: 10 },
  "secure-card": { minute: 5, hour: 20 },
  "royalty-runs": { minute: 10, hour: 60 },
  "royalty-execute": { minute: 2, hour: 10 },
  "catalog-import": { minute: 10, hour: 100 },
  "catalog-ingest": { minute: 10, hour: 100 },
  "catalog-webhook": { minute: 5, hour: 30 },
  // Deep scan: downloads the full master, runs ffmpeg analysis and a
  // speech-to-text call per track, so it is the tightest catalogue limit.
  "catalog-deep-scan": { minute: 6, hour: 60 },
  // The Artist Vault: contract saves and signed-copy uploads, and the
  // AI "Draft with Artie" pass (a model call per request, so much tighter).
  "vault-contracts": { minute: 20, hour: 200 },
  "vault-contracts-ai": { minute: 3, hour: 20 },
  // Sections (folders) and moving items between them. Cheap writes, generous limit.
  folders: { minute: 30, hour: 300 },
  // Roster workspace: invites, consent changes, removals and the CSV export.
  roster: { minute: 20, hour: 200 },
  // Get Official (/official): anonymous, keyed by IP. Saving by email sends one
  // progress email, so it gets a much tighter window to stop it being used for spam.
  official: { minute: 30, hour: 300 },
  "official-email": { minute: 3, hour: 10 },
  // Free Royalty Health Check (/royalty-check): anonymous, keyed by IP. Each request
  // sends a confirmation email and is reviewed by hand, so keep it tight.
  "royalty-check": { minute: 3, hour: 10 },
};

/**
 * Default for endpoints not listed above (e.g. billing-checkout,
 * billing-portal). Previously these silently failed open because the
 * destructured limits were undefined — now they get a real limit.
 */
const DEFAULT_LIMIT = { minute: 30, hour: 300 };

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
export async function checkEndpointRateLimit(
  userId: string,
  endpoint: string,
): Promise<EndpointRateCheck> {
  try {
    const { minute, hour } = ENDPOINT_LIMITS[endpoint] ?? DEFAULT_LIMIT;
    const base = `ratelimit:${endpoint}:${userId}`;

    const perMinute = await takeToken({
      key: `${base}:min`,
      capacity: minute,
      refillPerSecond: minute / 60,
    });
    if (!perMinute.allowed) {
      return { allowed: false, retryAfterSeconds: perMinute.retryAfterSeconds, window: "minute" };
    }

    const perHour = await takeToken({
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

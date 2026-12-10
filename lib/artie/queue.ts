import { createHash } from "node:crypto";
import { LongRunRejectedError, type LongRunBackend, type LongRunJob } from "../agent/long-run";
import { asTier, tierAtLeast } from "../tiers";

export const ARTIE_JOB_MAX_CREDITS = 3;

/** The shared chat runner flag is not authorization to enable Artie jobs. */
export function canQueueArtie(ctx: {
  enabled: boolean; creditsEnabled: boolean; optedIn: boolean;
  keyKnownAbsent: boolean; tier: unknown; durable: boolean; gateway: boolean;
}): boolean {
  return ctx.enabled && ctx.creditsEnabled && ctx.optedIn && ctx.keyKnownAbsent &&
    ctx.durable && ctx.gateway && tierAtLeast(asTier(ctx.tier), "all_access");
}

export function artieJobId(userId: string, idempotencyKey: string): string {
  return `job_${createHash("sha256").update(`${userId}\n${idempotencyKey}`).digest("hex").slice(0, 32)}`;
}

/** A lost acknowledgement is not a rejected job. Never release its reservation or run it inline. */
export async function enqueueArtieJob(backend: Pick<LongRunBackend, "start" | "status">, job: LongRunJob): Promise<
  { state: "accepted" | "unconfirmed"; jobId: string } | { state: "rejected" }
> {
  const jobId = artieJobId(job.userId, job.idempotencyKey);
  try {
    if ((await backend.start(job)).jobId === jobId) return { state: "accepted", jobId };
  } catch (err) {
    if (err instanceof LongRunRejectedError) return { state: "rejected" };
  }
  try {
    const status = await backend.status(jobId, job.userId);
    if (status.jobId === jobId) return { state: "accepted", jobId };
  } catch {
    // A 404 can race a POST still in flight, so only a verified POST rejection refunds now.
  }
  return { state: "unconfirmed", jobId };
}

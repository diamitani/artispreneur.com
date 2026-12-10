import { ArtieJobAbsentError, type LongRunBackend } from "../agent/long-run";

interface OpenIntent { job_id: string; user_id: string; enqueue_by: string }
/** A read-only check against the Worker; never re-enqueues. */
export async function reconcileArtieIntent(worker: Pick<LongRunBackend, "status">, row: OpenIntent, now = Date.now()): Promise<
  { state: "pending" | "refund" } | { state: "settle"; generationIds: string[]; model: string }
> {
  // Let delayed dispatch/Workflow start/accounting settle before considering absence.
  const deadline = Date.parse(row.enqueue_by);
  if (!Number.isFinite(deadline) || now < deadline + 5 * 60_000) return { state: "pending" };
  try {
    const job = await worker.status(row.job_id, row.user_id);
    if (job.jobId !== row.job_id) return { state: "pending" };
    if (job.state === "succeeded" || job.state === "failed" || job.state === "cancelled") {
      return { state: "settle", generationIds: job.result?.generationIds ?? [], model: job.result?.model ?? "agent-job" };
    }
  } catch (err) {
    if (err instanceof ArtieJobAbsentError) return { state: "refund" };
  }
  return { state: "pending" };
}

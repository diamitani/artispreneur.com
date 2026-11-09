import type { RunRecord, RunStore } from "./types";

/** In-memory RunStore for tests and the offline eval runner. */
export class MemoryRunStore implements RunStore {
  runs = new Map<string, RunRecord>();
  nonces = new Set<string>();
  approvals: { runId: string; approvedAt: number }[] = [];
  claimNonce(nonce: string): boolean {
    if (this.nonces.has(nonce)) return false;
    this.nonces.add(nonce);
    return true;
  }
  insertRun(run: RunRecord): void { this.runs.set(run.runId, structuredClone(run)); }
  getRun(runId: string): RunRecord | null { const r = this.runs.get(runId); return r ? structuredClone(r) : null; }
  updateRun(run: RunRecord): void { this.runs.set(run.runId, structuredClone(run)); }
  insertApproval(runId: string, approvedAt: number): void { this.approvals.push({ runId, approvedAt }); }
}

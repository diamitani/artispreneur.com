// Artispreneur's in-app ROSTR Hub: durable, user-bound Supabase run state.
// Every service-role query filters on both verified user and project.

import { randomUUID } from "node:crypto";
import type {
  Entitlement,
  RunRecord,
  RunStep,
  Manifest,
} from "./types";

export type ClaimState = "claimed" | "already_claimed" | "budget_exhausted" | "budget_unavailable" | "preview_exhausted";
/** One row per run phase in rostr_run_steps (migration 023). */
export type CheckpointPhase = "reserved" | "entitled" | "claimed" | "model_started" |
  "model_finished" | "verified" | "settled" | "failed";
export interface Checkpoint { phase: CheckpointPhase; detail: Record<string, unknown>; created_at: string }
/** One row per executed run in rostr_usage_ledger (migration 023). */
export interface UsageRow {
  runId: string; skill: string; model: string | null; tokensIn: number; tokensOut: number;
  status: "done" | "failed"; entitlement: "free" | "purchase" | "subscription" | "preview";
}

export interface Hub {
  createRun(
    projectId: string,
    agentId: string,
    goal: string,
    skillName?: string,
    manifest?: Manifest
  ): Promise<RunRecord>;
  getRun(projectId: string, runId: string): Promise<RunRecord | null>;
  updateRun(projectId: string, run: RunRecord): Promise<void>;
  claimRunByok(projectId: string, runId: string): Promise<{ state: ClaimState; record?: RunRecord }>;
  settleRunByok(projectId: string, runId: string, taskId: string, status: "done" | "failed", output: string, receipt: import("./verification").VerificationReceipt): Promise<RunRecord | null>;
  claimRun(projectId: string, runId: string): Promise<{ state: ClaimState; record?: RunRecord }>;
  /** Consume one free preview and claim the run in one DB transaction. */
  claimRunWithPreview(projectId: string, runId: string, productSlug: string, quota: number): Promise<{ state: ClaimState; record?: RunRecord }>;
  checkpoint(projectId: string, runId: string, phase: CheckpointPhase, detail?: Record<string, unknown>): Promise<void>;
  listCheckpoints(projectId: string, runId: string): Promise<Checkpoint[]>;
  recordUsage(projectId: string, row: UsageRow): Promise<void>;
  settleRun(projectId: string, runId: string, taskId: string, status: "done" | "failed", output: string, receipt: import("./verification").VerificationReceipt, actualTokens: number): Promise<RunRecord | null>;
  addStep(
    projectId: string,
    runId: string,
    step: Omit<RunStep, "id" | "at">
  ): Promise<RunStep>;
  addDecision(projectId: string, runId: string, text: string): Promise<void>;
  logReference(projectId: string, entry: string): Promise<void>;
  checkEntitlement(
    userId: string,
    projectId: string,
    skill: string
  ): Promise<boolean>;
  grantEntitlement(e: Entitlement): Promise<void>;
}

function nowIso(): string {
  return new Date().toISOString();
}

// The in-app harness uses only durable Supabase state. The upstream JsonHub's
// serverless process-memory fallback is intentionally not ported.
export class SupabaseHub implements Hub {
  private url: string;
  private key: string;
  private userId: string;
  constructor(url: string, key: string, userId: string) {
    this.url = url;
    this.key = key;
    this.userId = userId;
    if (!url || !key || !/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(userId)) {
      throw new Error("SupabaseHub requires a verified user UUID and service credential");
    }
  }

  private async request(table: string, query: string, init: RequestInit = {}): Promise<unknown> {
    const res = await fetch(`${this.url.replace(/\/+$/, "")}/rest/v1/${table}${query}`, {
      ...init,
      signal: AbortSignal.timeout(8000),
      headers: {
        apikey: this.key,
        Authorization: `Bearer ${this.key}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
        ...init.headers,
      },
    });
    if (!res.ok) throw new Error(`SupabaseHub ${table} failed (${res.status})`);
    // return=minimal answers 201 with an empty body.
    const text = res.status === 204 ? "" : await res.text();
    return text ? JSON.parse(text) : null;
  }

  private scope(projectId: string): string {
    return `project_id=eq.${encodeURIComponent(projectId)}&user_id=eq.${encodeURIComponent(this.userId)}`;
  }

  async createRun(projectId: string, agentId: string, goal: string, skillName?: string, manifest?: Manifest): Promise<RunRecord> {
    const run: RunRecord = {
      id: randomUUID(), projectId, agentId, goal, skillName,
      status: "queued", tasks: manifest ? [{ id: randomUUID(), title: goal, npao: "priority", status: "pending", manifest }] : [], steps: [], decisions: [], createdAt: nowIso(),
    };
    const rows = await this.request("rostr_runs", "", {
      method: "POST",
      body: JSON.stringify({ id: run.id, user_id: this.userId, project_id: projectId, record: run }),
    }) as unknown[];
    if (rows.length !== 1) throw new Error("run persistence was not confirmed");
    return run;
  }

  async getRun(projectId: string, runId: string): Promise<RunRecord | null> {
    const rows = await this.request("rostr_runs", `?${this.scope(projectId)}&id=eq.${encodeURIComponent(runId)}&select=record`) as Array<{ record: RunRecord }>;
    return rows[0]?.record ?? null;
  }

  async updateRun(projectId: string, run: RunRecord): Promise<void> {
    if (run.projectId !== projectId) throw new Error("run project mismatch");
    const rows = await this.request("rostr_runs", `?${this.scope(projectId)}&id=eq.${encodeURIComponent(run.id)}`, {
      method: "PATCH", body: JSON.stringify({ record: run }),
    }) as unknown[];
    if (rows.length !== 1) throw new Error("run not found or not owned by caller");
  }

  /** Database compare-and-set. A null claim means another request won. */
  async claimRun(projectId: string, runId: string): Promise<{ state: ClaimState; record?: RunRecord }> {
    return await this.request(process.env.ARTISPRENEUR_BYOK_ENABLED === "true" ? "rpc/rostr_claim_run_paid_ai" : "rpc/rostr_claim_run", "", {
      method: "POST", body: JSON.stringify({ p_project_id: projectId,
        p_user_id: this.userId, p_run_id: runId }),
    }) as { state: ClaimState; record?: RunRecord };
  }

  async claimRunByok(projectId: string, runId: string): Promise<{ state: ClaimState; record?: RunRecord }> {
    return await this.request("rpc/rostr_claim_run_byok", "", { method: "POST", body: JSON.stringify({ p_project_id: projectId, p_user_id: this.userId, p_run_id: runId }) }) as { state: ClaimState; record?: RunRecord };
  }
  async settleRunByok(projectId: string, runId: string, taskId: string, status: "done" | "failed", output: string, receipt: import("./verification").VerificationReceipt): Promise<RunRecord | null> {
    return await this.request("rpc/rostr_settle_run_byok", "", { method: "POST", body: JSON.stringify({ p_project_id: projectId, p_user_id: this.userId, p_run_id: runId, p_status: status, p_task_id: taskId, p_output: output, p_receipt: receipt }) }) as RunRecord | null;
  }

  async claimRunWithPreview(projectId: string, runId: string, productSlug: string, quota: number): Promise<{ state: ClaimState; record?: RunRecord }> {
    return await this.request("rpc/rostr_claim_run_preview", "", {
      method: "POST", body: JSON.stringify({ p_project_id: projectId,
        p_user_id: this.userId, p_run_id: runId, p_product_slug: productSlug, p_quota: quota }),
    }) as { state: ClaimState; record?: RunRecord };
  }

  async checkpoint(projectId: string, runId: string, phase: CheckpointPhase, detail: Record<string, unknown> = {}): Promise<void> {
    await this.request("rostr_run_steps", "", {
      method: "POST", headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ run_id: runId, user_id: this.userId, project_id: projectId, phase, detail }),
    });
  }

  async listCheckpoints(projectId: string, runId: string): Promise<Checkpoint[]> {
    return await this.request("rostr_run_steps",
      `?${this.scope(projectId)}&run_id=eq.${encodeURIComponent(runId)}&select=phase,detail,created_at&order=id.asc&limit=50`) as Checkpoint[];
  }

  async recordUsage(projectId: string, row: UsageRow): Promise<void> {
    await this.request("rostr_usage_ledger", "?on_conflict=run_id", {
      method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
      body: JSON.stringify({ run_id: row.runId, user_id: this.userId, project_id: projectId,
        skill: row.skill, model: row.model, tokens_in: row.tokensIn, tokens_out: row.tokensOut,
        status: row.status, entitlement: row.entitlement }),
    });
  }

  async settleRun(projectId: string, runId: string, taskId: string,
    status: "done" | "failed", output: string,
    receipt: import("./verification").VerificationReceipt, actualTokens: number): Promise<RunRecord | null> {
    return await this.request("rpc/rostr_settle_run", "", {
      method: "POST", body: JSON.stringify({ p_project_id: projectId,
        p_user_id: this.userId, p_run_id: runId, p_status: status,
        p_task_id: taskId, p_output: output, p_receipt: receipt, p_actual_tokens: actualTokens }),
    }) as RunRecord | null;
  }

  async addStep(projectId: string, runId: string, step: Omit<RunStep, "id" | "at">): Promise<RunStep> {
    const rows = await this.request("rpc/rostr_append_step", "", {
      method: "POST",
      body: JSON.stringify({ p_project_id: projectId, p_user_id: this.userId, p_run_id: runId,
        p_step: { ...step, id: randomUUID(), at: nowIso() } }),
    }) as RunStep;
    return rows;
  }

  async addDecision(projectId: string, runId: string, text: string): Promise<void> {
    await this.request("rpc/rostr_append_decision", "", {
      method: "POST", body: JSON.stringify({ p_project_id: projectId, p_user_id: this.userId,
        p_run_id: runId, p_decision: { at: nowIso(), text } }),
    });
  }

  async logReference(projectId: string, entry: string): Promise<void> {
    await this.request("rostr_reference_log", "", {
      method: "POST", body: JSON.stringify({ project_id: projectId, user_id: this.userId, entry }),
    });
  }

  async checkEntitlement(userId: string, projectId: string, skill: string): Promise<boolean> {
    if (userId !== this.userId) return false;
    const rows = await this.request("rostr_entitlements", `?${this.scope(projectId)}&skill=eq.${encodeURIComponent(skill)}&select=uses_remaining`) as Array<{ uses_remaining: number | null }>;
    return rows.length > 0 && (rows[0].uses_remaining === null || rows[0].uses_remaining > 0);
  }

  async grantEntitlement(e: Entitlement): Promise<void> {
    // Hosted grants must be proved by Artispreneur's purchase/subscription
    // ledger, not asserted by callers of this runtime. No local mock grants.
    if (process.env.NODE_ENV === "production") throw new Error("hosted entitlement grants disabled");
    if (e.userId !== this.userId) throw new Error("entitlement user mismatch");
    await this.request("rostr_entitlements", "?on_conflict=user_id,project_id,skill", {
      method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify({ user_id: this.userId, project_id: e.projectId, skill: e.skill,
        granted_via: e.grantedVia, uses_remaining: e.usesRemaining }),
    });
  }
}

/** Artispreneur is the sole owner of this backend. No anonymous/dev or
 * process-memory fallback can be used for a hosted artist run. */
export function hubForUser(userId: string): Hub {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (!url || !key) throw new Error("Artispreneur Supabase storage not configured");
  return new SupabaseHub(url, key, userId);
}

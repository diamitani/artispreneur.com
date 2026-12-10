/**
 * AgentJobWorkflow: one Cloudflare Workflow instance per job. Runs the agent
 * tool loop (loop.ts) with each model call and tool call as a retriable,
 * named step, records progress on the JobAgent, then calls the app back.
 */
import { AgentWorkflow, type AgentWorkflowEvent, type AgentWorkflowStep } from "agents/workflows";
import { NonRetryableError } from "cloudflare:workflows";
import type { JobCallbackBody, JobResult } from "../../../lib/agent/job-contract";
import { AppBridgeError, callAppTool, isAllowedAppOrigin, parseAllowedOrigins, postCallback } from "./app-bridge";
import type { JobAgent, JobPayload } from "./job-agent";
import { jobModelConfig } from "./model-config";
import { runToolLoop, type LoopDeps, type ToolOutcome } from "./loop";
import { callChatCompletions, ModelHttpError } from "./model";
import { isNativeTool, runNativeTool } from "./native-tools";
import { jobsSecret } from "./secret";

export type JobWorkflowParams = { jobId: string; userId: string };

const MODEL_STEP = { retries: { limit: 4, delay: "10 seconds", backoff: "exponential" }, timeout: "10 minutes" } as const;
const ARTIE_MODEL_STEP = { retries: { limit: 0, delay: "10 seconds", backoff: "exponential" }, timeout: "2 minutes" } as const;
const TOOL_STEP = { retries: { limit: 3, delay: "5 seconds", backoff: "exponential" }, timeout: "6 minutes" } as const;
const QUICK_STEP = { retries: { limit: 5, delay: "2 seconds", backoff: "exponential" }, timeout: "30 seconds" } as const;
const CALLBACK_STEP = { retries: { limit: 8, delay: "15 seconds", backoff: "exponential" }, timeout: "1 minute" } as const;

function stepConfig(name: string) {
  return name.startsWith("model-") ? MODEL_STEP : name.startsWith("tool-") ? TOOL_STEP : QUICK_STEP;
}

function message(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

export class AgentJobWorkflow extends AgentWorkflow<JobAgent, JobWorkflowParams> {
  async run(event: AgentWorkflowEvent<JobWorkflowParams>, step: AgentWorkflowStep) {
    const { jobId } = event.payload;
    const agent = this.agent;
    const env = this.env;

    const payload = await step.do("load-job", QUICK_STEP, async () => {
      const p = await agent.getJobPayload(jobId);
      if (!p) throw new NonRetryableError(`job ${jobId} not found`);
      return p;
    }) as JobPayload;

    const proceed = await step.do("mark-running", QUICK_STEP, () => agent.markRunning(jobId));
    if (!proceed) return { jobId, skipped: true };

    const base = payload.run.appBaseUrl?.replace(/\/+$/, "");
    const appOk = Boolean(base && isAllowedAppOrigin(base, parseAllowedOrigins(env.ALLOWED_APP_ORIGINS)));
    const secret = jobsSecret(env);
    const modelCfg = jobModelConfig(env);

    const deps: LoopDeps = {
      // Loop step results are plain JSON (ModelReply, ToolOutcome, void); the cast only bridges generics.
      step: { do: <T,>(name: string, fn: () => Promise<T>) => step.do(name, payload.meta.enqueueBy && name.startsWith("model-") ? ARTIE_MODEL_STEP : stepConfig(name), fn as never) as Promise<T> },
      callModel: async (req) => {
        if (!modelCfg) throw new NonRetryableError("No model gateway is configured on the agents Worker");
        try {
          return await callChatCompletions(modelCfg, req);
        } catch (err) {
          if (err instanceof ModelHttpError && !err.retryable) throw new NonRetryableError(err.message);
          throw err;
        }
      },
      executeTool: async (call): Promise<ToolOutcome> => {
        if (call.spec.runs === "worker" || isNativeTool(call.name)) return runNativeTool(call.name, call.input);
        if (!appOk || !base) return { output: { error: "App tools aren't reachable from this job (no allowed app URL). Do the work without them and say so." } };
        try {
          const output = await callAppTool({ secret, baseUrl: base }, {
            jobId, userId: payload.userId, toolName: call.name, toolCallId: call.id, input: call.input, meta: payload.meta,
          });
          return { output };
        } catch (err) {
          if (err instanceof AppBridgeError && !err.retryable) throw new NonRetryableError(err.message);
          throw err;
        }
      },
      onProgress: async (p) => {
        await agent.recordProgress(jobId, p);
        await this.reportProgress({ step: p.label, status: "running", percent: p.percent });
      },
    };

    let result: JobResult | null = null;
    let failure: string | null = null;
    try {
      result = await runToolLoop(payload.run, deps);
    } catch (err) {
      failure = message(err).slice(0, 500);
    }

    if (result) await step.do("save-result", QUICK_STEP, () => agent.completeJob(jobId, result!));
    else await step.do("save-failure", QUICK_STEP, () => agent.failJob(jobId, failure ?? "unknown error"));

    if (appOk && base) {
      const body: JobCallbackBody = {
        jobId,
        userId: payload.userId,
        agentKind: payload.agentKind,
        state: result ? "succeeded" : "failed",
        ...(result ? { result } : { error: failure ?? "unknown error" }),
        meta: payload.meta,
      };
      try {
        await step.do("callback", CALLBACK_STEP, async () => {
          try {
            await postCallback({ secret, baseUrl: base }, body);
          } catch (err) {
            if (err instanceof AppBridgeError && !err.retryable) throw new NonRetryableError(err.message);
            throw err;
          }
        });
        await step.do("callback-delivered", QUICK_STEP, () => agent.markCallbackDelivered(jobId));
      } catch (err) {
        // The job result is still stored here; the app can poll GET /jobs/:id.
        console.error(JSON.stringify({ event: "callback_failed", jobId, error: message(err) }));
      }
    }

    if (result) await step.reportComplete({ jobId, steps: result.steps });
    return { jobId, state: result ? "succeeded" : "failed" };
  }
}

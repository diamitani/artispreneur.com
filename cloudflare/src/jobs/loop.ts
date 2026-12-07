/**
 * The agent tool loop, written as durable steps.
 *
 * Every model call and every tool call is its own named step, so a crash,
 * a deploy or a transient error resumes from the last finished step instead
 * of starting over (Cloudflare Workflows replays `step.do` results by name).
 * Step names are deterministic: `model-<n>`, `tool-<n>-<k>-<name>`,
 * `progress-<n>`. The conversation is rebuilt from step results on replay,
 * so nothing outside a step may be non-deterministic.
 *
 * Pure: the workflow injects the step runner, model client and tool executor,
 * so tests run this on Node with fakes.
 */
import { filesFromToolOutput, type JobFile, type JobResult, type JobRun, type JobToolSpec } from "../../../lib/agent/job-contract";
import type { ChatMessage, ModelReply } from "./model";
import { NATIVE_TOOL_SPECS } from "./native-tools";

export interface StepRunner {
  do<T>(name: string, fn: () => Promise<T>): Promise<T>;
}

export interface LoopProgress {
  step: number;
  maxSteps: number;
  percent: number;
  label: string;
  toolCalls: number;
}

export interface ToolCallRequest {
  id: string;
  name: string;
  input: unknown;
  spec: JobToolSpec;
}

/** What a tool step returns. Must be JSON-serialisable (it is a step result). */
export interface ToolOutcome {
  output: unknown;
  progressLabel?: string;
}

export interface LoopDeps {
  step: StepRunner;
  callModel(req: { model: string; messages: ChatMessage[]; tools: JobToolSpec[]; maxOutputTokens: number }): Promise<ModelReply>;
  executeTool(call: ToolCallRequest): Promise<ToolOutcome>;
  /** Runs inside its own step after each model turn. */
  onProgress(p: LoopProgress): Promise<void>;
}

export const MAX_STEPS_CEILING = 50;
/** Tool results fed back to the model are capped so context can't explode. */
export const MAX_TOOL_RESULT_CHARS = 16_000;
const MAX_RESULT_TEXT_CHARS = 200_000;

export const STEP_LIMIT_NOTE =
  "You have reached this background job's step limit. Do not call any more tools. In plain English, summarise what you finished (with any file links tools returned), and list what is left for the artist or a follow-up job.";

/** Native tools first; an app tool with the same name is dropped. */
export function mergeToolSpecs(appTools: readonly JobToolSpec[]): JobToolSpec[] {
  const names = new Set(NATIVE_TOOL_SPECS.map((t) => t.name));
  return [...NATIVE_TOOL_SPECS, ...appTools.filter((t) => !names.has(t.name)).map((t) => ({ ...t, runs: "app" as const }))];
}

export function clampSteps(n: unknown, fallback = 25): number {
  const v = typeof n === "number" && Number.isFinite(n) ? Math.floor(n) : fallback;
  return Math.min(MAX_STEPS_CEILING, Math.max(1, v));
}

function truncate(s: string, max: number): string {
  return s.length > max ? `${s.slice(0, max)}\n…[truncated ${s.length - max} characters]` : s;
}

function parseArgs(raw: string): { ok: true; value: unknown } | { ok: false; error: string } {
  if (!raw.trim()) return { ok: true, value: {} };
  try {
    return { ok: true, value: JSON.parse(raw) };
  } catch {
    return { ok: false, error: "The tool arguments were not valid JSON. Call the tool again with valid JSON arguments." };
  }
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

export async function runToolLoop(run: JobRun, deps: LoopDeps): Promise<JobResult> {
  const maxSteps = clampSteps(run.maxSteps);
  const tools = mergeToolSpecs(run.tools ?? []);
  const byName = new Map(tools.map((t) => [t.name, t]));
  const messages: ChatMessage[] = [
    { role: "system", content: run.system },
    ...run.messages.map((m) => ({ role: m.role, content: m.content }) as ChatMessage),
  ];

  const usage = { inputTokens: 0, outputTokens: 0 };
  const generationIds: string[] = [];
  const files: JobFile[] = [];
  const texts: string[] = [];
  let toolCalls = 0;
  let steps = 0;
  let finalText = "";
  let finished = false;
  let label = "Starting";

  const account = (reply: ModelReply) => {
    usage.inputTokens += reply.usage.inputTokens;
    usage.outputTokens += reply.usage.outputTokens;
    if (reply.generationId) generationIds.push(reply.generationId);
  };

  for (let n = 1; n <= maxSteps; n++) {
    const reply = await deps.step.do(`model-${n}`, () =>
      deps.callModel({ model: run.model, messages, tools, maxOutputTokens: run.maxOutputTokens }),
    );
    steps = n;
    account(reply);
    if (reply.text.trim()) texts.push(reply.text.trim());
    messages.push({
      role: "assistant",
      content: reply.text || null,
      ...(reply.toolCalls.length
        ? { tool_calls: reply.toolCalls.map((c) => ({ id: c.id, type: "function" as const, function: { name: c.name, arguments: c.arguments } })) }
        : {}),
    });

    if (reply.toolCalls.length === 0) {
      finalText = reply.text.trim();
      finished = true;
      break;
    }

    for (let k = 0; k < reply.toolCalls.length; k++) {
      const call = reply.toolCalls[k];
      toolCalls++;
      const spec = byName.get(call.name);
      let outcome: ToolOutcome;
      if (!spec) {
        outcome = { output: { error: `Unknown tool "${call.name}". Use only the tools you were given.` } };
      } else {
        const args = parseArgs(call.arguments);
        if (!args.ok) {
          outcome = { output: { error: args.error } };
        } else {
          try {
            outcome = await deps.step.do(`tool-${n}-${k + 1}-${call.name}`, () =>
              deps.executeTool({ id: call.id, name: call.name, input: args.value, spec }),
            );
          } catch (err) {
            // Retries are exhausted: tell the model instead of failing the job.
            outcome = { output: { error: `The ${call.name} tool failed: ${errorMessage(err).slice(0, 300)}. Don't claim it worked.` } };
          }
        }
      }
      if (outcome.progressLabel) label = outcome.progressLabel;
      files.push(...filesFromToolOutput(outcome.output));
      messages.push({
        role: "tool",
        tool_call_id: call.id,
        content: truncate(JSON.stringify(outcome.output ?? null), MAX_TOOL_RESULT_CHARS),
      });
    }

    if (label === "Starting") label = `Working (step ${n})`;
    const progress: LoopProgress = { step: n, maxSteps, percent: Math.min(0.95, n / maxSteps), label, toolCalls };
    await deps.step.do(`progress-${n}`, () => deps.onProgress(progress));
  }

  if (!finished) {
    // Out of steps with work in flight: one last call, no tools, for an honest summary.
    messages.push({ role: "user", content: STEP_LIMIT_NOTE });
    const reply = await deps.step.do("model-final", () =>
      deps.callModel({ model: run.model, messages, tools: [], maxOutputTokens: run.maxOutputTokens }),
    );
    account(reply);
    finalText = reply.text.trim();
  }

  const text = finalText || texts.join("\n\n") || "The job finished without a written reply.";
  const seen = new Set<string>();
  return {
    text: truncate(text, MAX_RESULT_TEXT_CHARS),
    files: files.filter((f) => (seen.has(f.file_id) ? false : (seen.add(f.file_id), true))),
    steps,
    toolCalls,
    usage,
    generationIds,
    model: run.model,
  };
}

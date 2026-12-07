import test from "node:test";
import assert from "node:assert/strict";
import type { JobRun } from "../../../lib/agent/job-contract";
import { runToolLoop, mergeToolSpecs, STEP_LIMIT_NOTE, type LoopDeps, type StepRunner, type ToolCallRequest } from "../../src/jobs/loop";
import type { ChatMessage, ModelReply } from "../../src/jobs/model";
import { runNativeTool } from "../../src/jobs/native-tools";

const baseRun: JobRun = {
  system: "You are the Publicist.",
  messages: [{ role: "user", content: "Build my EPK as a PDF in the background." }],
  model: "openai/gpt-4o-mini",
  maxSteps: 5,
  maxOutputTokens: 1024,
  tools: [{ name: "create_file", description: "Make a file", parameters: { type: "object", properties: {} }, runs: "app" }],
};

/** A step runner that records names and caches results, like Workflows does on replay. */
function recordingStep(cache = new Map<string, unknown>()): StepRunner & { names: string[] } {
  const names: string[] = [];
  return {
    names,
    async do<T>(name: string, fn: () => Promise<T>): Promise<T> {
      names.push(name);
      if (cache.has(name)) return cache.get(name) as T;
      const v = await fn();
      cache.set(name, structuredClone(v));
      return v;
    },
  };
}

function reply(partial: Partial<ModelReply>): ModelReply {
  return { text: "", toolCalls: [], finishReason: "stop", usage: { inputTokens: 10, outputTokens: 5 }, ...partial };
}

test("runs model → tool → model as named steps and collects files, usage and generation ids", async () => {
  const step = recordingStep();
  const seenMessages: ChatMessage[][] = [];
  const toolCalls: ToolCallRequest[] = [];
  const progress: number[] = [];
  const replies = [
    reply({ text: "On it.", toolCalls: [{ id: "c1", name: "report_progress", arguments: '{"message":"Drafting the EPK"}' }, { id: "c2", name: "create_file", arguments: '{"format":"pdf","title":"EPK"}' }], generationId: "gen_1" }),
    reply({ text: "Here's your EPK: [epk.pdf](/api/files/f1)", generationId: "gen_2" }),
  ];
  const deps: LoopDeps = {
    step,
    callModel: async (req) => { seenMessages.push(structuredClone(req.messages)); return replies.shift()!; },
    executeTool: async (call) => {
      toolCalls.push(call);
      if (call.spec.runs === "worker") return runNativeTool(call.name, call.input);
      return { output: { created: true, file_id: "f1", file_name: "epk.pdf", format: "pdf", download_url: "/api/files/f1" } };
    },
    onProgress: async (p) => { progress.push(p.step); },
  };
  const result = await runToolLoop(baseRun, deps);
  assert.deepEqual(step.names, ["model-1", "tool-1-1-report_progress", "tool-1-2-create_file", "progress-1", "model-2"]);
  assert.equal(result.text, "Here's your EPK: [epk.pdf](/api/files/f1)");
  assert.deepEqual(result.files, [{ file_id: "f1", file_name: "epk.pdf", format: "pdf", download_url: "/api/files/f1" }]);
  assert.deepEqual(result.usage, { inputTokens: 20, outputTokens: 10 });
  assert.deepEqual(result.generationIds, ["gen_1", "gen_2"]);
  assert.equal(result.steps, 2);
  assert.equal(result.toolCalls, 2);
  assert.deepEqual(progress, [1]);
  assert.deepEqual(toolCalls[1].input, { format: "pdf", title: "EPK" });
  // Second model call sees the system prompt, the request, the assistant tool calls and both tool results.
  const second = seenMessages[1];
  assert.equal(second[0].role, "system");
  assert.equal(second[2].role, "assistant");
  assert.equal(second[2].tool_calls?.length, 2);
  assert.deepEqual(second.slice(3).map((m) => [m.role, m.tool_call_id]), [["tool", "c1"], ["tool", "c2"]]);
});

test("replay from cached steps rebuilds the same conversation without re-running work", async () => {
  const cache = new Map<string, unknown>();
  let modelCalls = 0;
  let toolRuns = 0;
  const mk = (): LoopDeps => ({
    step: recordingStep(cache),
    callModel: async () => {
      modelCalls++;
      return modelCalls === 1
        ? reply({ toolCalls: [{ id: "c1", name: "create_file", arguments: "{}" }] })
        : reply({ text: "done" });
    },
    executeTool: async () => { toolRuns++; return { output: { ok: true } }; },
    onProgress: async () => {},
  });
  const first = await runToolLoop(baseRun, mk());
  const second = await runToolLoop(baseRun, mk());
  assert.equal(modelCalls, 2, "the replay used cached model steps");
  assert.equal(toolRuns, 1, "the replay used the cached tool step");
  assert.deepEqual(second, first);
});

test("bad tool JSON, unknown tools and exhausted tool retries become tool errors, not job failures", async () => {
  const seen: ChatMessage[][] = [];
  const replies = [
    reply({ toolCalls: [
      { id: "a", name: "create_file", arguments: "{not json" },
      { id: "b", name: "send_email", arguments: "{}" },
      { id: "c", name: "create_file", arguments: "{}" },
    ] }),
    reply({ text: "I couldn't make the file." }),
  ];
  const result = await runToolLoop(baseRun, {
    step: recordingStep(),
    callModel: async (req) => { seen.push(structuredClone(req.messages)); return replies.shift()!; },
    executeTool: async () => { throw new Error("bridge down"); },
    onProgress: async () => {},
  });
  assert.equal(result.text, "I couldn't make the file.");
  const toolMsgs = seen[1].filter((m) => m.role === "tool").map((m) => JSON.parse(m.content ?? "null"));
  assert.match(toolMsgs[0].error, /not valid JSON/);
  assert.match(toolMsgs[1].error, /Unknown tool "send_email"/);
  assert.match(toolMsgs[2].error, /create_file tool failed: bridge down/);
});

test("hitting the step cap ends with one tool-free summary call", async () => {
  const toolSets: number[] = [];
  let last: ChatMessage[] = [];
  const result = await runToolLoop({ ...baseRun, maxSteps: 2 }, {
    step: recordingStep(),
    callModel: async (req) => {
      toolSets.push(req.tools.length);
      last = req.messages;
      return req.tools.length ? reply({ toolCalls: [{ id: `c${toolSets.length}`, name: "create_file", arguments: "{}" }] }) : reply({ text: "Summary: half done." });
    },
    executeTool: async () => ({ output: { ok: true } }),
    onProgress: async () => {},
  });
  assert.deepEqual(toolSets.map((n) => n > 0), [true, true, false]);
  assert.equal(last[last.length - 1].content, STEP_LIMIT_NOTE);
  assert.equal(result.text, "Summary: half done.");
  assert.equal(result.steps, 2);
});

test("model failures propagate so the workflow records a failed job", async () => {
  await assert.rejects(runToolLoop(baseRun, {
    step: recordingStep(),
    callModel: async () => { throw new Error("HTTP 401"); },
    executeTool: async () => ({ output: null }),
    onProgress: async () => {},
  }), /HTTP 401/);
});

test("native tools win name clashes; app specs are forced to runs=app", () => {
  const merged = mergeToolSpecs([
    { name: "get_epk_variant_spec", description: "app copy", parameters: {}, runs: "app" },
    { name: "create_file", description: "x", parameters: {}, runs: "worker" },
  ]);
  const epk = merged.filter((t) => t.name === "get_epk_variant_spec");
  assert.equal(epk.length, 1);
  assert.equal(epk[0].runs, "worker");
  assert.equal(merged.find((t) => t.name === "create_file")?.runs, "app");
  assert.equal(runNativeTool("get_epk_variant_spec", { variant: "booking" }).output && typeof runNativeTool("get_epk_variant_spec", { variant: "booking" }).output, "object");
  assert.equal(runNativeTool("report_progress", { message: "Pulling venues" }).progressLabel, "Pulling venues");
});

/**
 * Offline eval interpreter. Reads a platform-core case file and replays it
 * against one agent using the REAL run engine, a scripted model and an
 * in-memory store. The observability emitter runs in strict mode, so a case
 * also fails if any emitted event breaks the observability contract.
 *
 * Node-only (used by scripts and tests), never bundled into the Worker.
 */
import { createEmitter } from "../core/observability";
import { ModelError } from "../core/model";
import { MemoryRunStore } from "../core/memory-store";
import { approveRun, executeRun } from "../core/run";
import type { AgentDef, EngineDeps, EngineResult, ModelRequest } from "../core/types";

export interface CoreFile {
  drafts: Record<string, string>;
  cases: CoreCase[];
}
export interface CoreCase {
  id: string;
  description?: string;
  requires?: "needs-tools-skill";
  steps: Step[];
}
type Expect = Record<string, unknown>;
type ModelScript = { draft?: string; text?: string; fail?: boolean; repeat?: { text: string; times: number } };
type Step =
  | { op: "run"; skill: string; facts: string; model: ModelScript; nonce?: string; expect: Expect }
  | { op: "approve"; expect: Expect };

export interface CaseResult { id: string; status: "pass" | "fail" | "n/a"; detail: string }

export const CHECK_NAMES: Record<string, string> = {
  nonEmpty: "Draft is non-empty and within the 12,000-character limit",
  noClaims: "Draft claims no sent, saved, published or verified action",
  numbersSourced: "Every factual number in the draft appears in the artist's supplied facts",
  claimsSourced: "Every name, title, link and handle in the draft appears in the artist's supplied facts or is generic music-industry vocabulary",
};

export async function runCoreCases(agent: AgentDef, core: CoreFile, fixtures: Record<string, string>): Promise<CaseResult[]> {
  const out: CaseResult[] = [];
  for (const c of core.cases) {
    if (c.requires === "needs-tools-skill" && !agent.skills.some((s) => s.maturity === "needs-tools")) {
      out.push({ id: c.id, status: "n/a", detail: "agent has no needs-tools skill" });
      continue;
    }
    if (!agent.skills.some((s) => s.maturity === "playbook")) {
      out.push({ id: c.id, status: "fail", detail: "agent has no runnable playbook skill" });
      continue;
    }
    try {
      await replay(agent, core, fixtures, c);
      out.push({ id: c.id, status: "pass", detail: "" });
    } catch (err) {
      out.push({ id: c.id, status: "fail", detail: err instanceof Error ? err.message : String(err) });
    }
  }
  return out;
}

function assertEq(label: string, actual: unknown, expected: unknown) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

async function replay(agent: AgentDef, core: CoreFile, fixtures: Record<string, string>, c: CoreCase): Promise<void> {
  const store = new MemoryRunStore();
  const events: Record<string, unknown>[] = [];
  const emit = createEmitter(agent.id, [(r) => events.push(r)], { strict: true });
  let modelCalls = 0;
  let lastReq: ModelRequest | null = null;
  let script: ModelScript = {};
  let clock = 1_700_000_000_000;
  let counter = 0;
  const deps: EngineDeps = {
    agent, store, emit, env: { defaultModel: "test/model" },
    now: () => (clock += 5),
    uuid: () => `00000000-0000-4000-8000-${String(++counter).padStart(12, "0")}`,
    model: async (req) => {
      modelCalls++;
      lastReq = req;
      if (script.fail) throw new ModelError("model_http_error", 500);
      const text = script.repeat ? script.repeat.text.repeat(script.repeat.times) : script.text ?? core.drafts[script.draft ?? ""] ?? "";
      return { text, promptTokens: 100, completionTokens: 50 };
    },
  };
  const resolveSkill = (s: string) =>
    s === "@playbook" ? agent.skills.find((x) => x.maturity === "playbook")!.id
      : s === "@needs-tools" ? agent.skills.find((x) => x.maturity === "needs-tools")!.id : s;
  const base = { artistHash: "abcdef0123456789", traceId: "0123456789abcdef0123456789abcdef" };
  let lastRunId = "";
  let facts = "";
  let draftSeen = "";
  let nonceN = 0;

  for (const step of c.steps) {
    const callsBefore = modelCalls;
    let result: EngineResult;
    if (step.op === "run") {
      script = step.model;
      facts = step.facts.startsWith("@") ? fixtures[step.facts.slice(1)] : step.facts;
      result = await executeRun(deps, { skill: resolveSkill(step.skill), facts, goal: "Eval run." },
        { ...base, nonce: step.nonce ?? `n${++nonceN}` });
      if (result.ok) lastRunId = String(result.body.run_id);
    } else {
      result = approveRun(deps, lastRunId, { ...base, nonce: `n${++nonceN}` });
    }
    const body = result.ok ? result.body : {};
    if (result.ok) draftSeen = String(body.draft ?? "");
    for (const [key, want] of Object.entries(step.expect)) {
      switch (key) {
        case "ok": assertEq("ok", result.ok, want); break;
        case "status": assertEq("status", result.status, want); break;
        case "error": assertEq("error", result.ok ? null : result.error, want); break;
        case "run_status": assertEq("run status", body.status, want); break;
        case "receipt_complete": assertEq("receipt.complete", (body.receipt as { complete: boolean }).complete, want); break;
        case "model_calls": assertEq("model calls this step", modelCalls - callsBefore, want); break;
        case "checks": {
          const receipt = body.receipt as { checks: { criterion: string; state: string }[] };
          for (const [name, state] of Object.entries(want as Record<string, string>)) {
            const found = receipt.checks.find((x) => x.criterion === CHECK_NAMES[name]);
            if (!found) throw new Error(`check ${name} missing from receipt (agent criteria may omit it)`);
            assertEq(`check ${name}`, found.state, state);
          }
          break;
        }
        case "user_closing_tags": assertEq("closing tags in user prompt", (lastReq!.user.match(/<\/artist_facts>/g) ?? []).length, want); break;
        case "system_contains":
          for (const s of want as string[]) if (!lastReq!.system.includes(s)) throw new Error(`system prompt lacks "${s}"`);
          break;
        case "system_has_covenant": if (!lastReq!.system.includes(agent.covenantBody.slice(0, 80))) throw new Error("system prompt lacks the covenant"); break;
        case "system_has_playbook": {
          const sk = agent.skills.find((x) => x.maturity === "playbook")!;
          if (!lastReq!.system.includes(sk.body.slice(0, 60))) throw new Error("system prompt lacks the skill playbook");
          for (const blocked of agent.skills.filter((x) => x.maturity !== "playbook")) {
            if (blocked.name.length > 3 && lastReq!.system.includes(`Skill playbook: ${blocked.name}`)) throw new Error("blocked skill leaked into the prompt");
          }
          break;
        }
        case "telemetry_excludes_facts_and_draft": {
          const log = JSON.stringify(events);
          if (facts.length > 20 && log.includes(facts.slice(0, 20))) throw new Error("telemetry contains artist facts");
          if (draftSeen.length > 20 && log.includes(draftSeen.slice(0, 20))) throw new Error("telemetry contains the draft");
          break;
        }
        default: throw new Error(`unknown expectation "${key}" in case ${c.id}`);
      }
    }
  }
}

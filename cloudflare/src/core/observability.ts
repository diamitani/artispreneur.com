/**
 * Contract-checked observability.
 *
 * Every event the runtime emits is validated against the platform contract
 * (contracts/platform-observability.v1.json) before it leaves the process:
 * unknown event names, missing required fields, undeclared fields and
 * forbidden keys (artist text, drafts, prompts, credentials) are blocked and
 * replaced by an agent.contract.violation event. In tests the emitter is
 * strict and throws, so a drifting emit call fails CI instead of production.
 */
import base from "../../contracts/platform-observability.v1.json";

export interface EventSpec {
  name: string;
  level: "info" | "warn" | "error";
  required: string[];
  optional: string[];
}

export const BASE_CONTRACT = base as unknown as {
  events: EventSpec[];
  rejection_reasons: string[];
  redaction: { never_emit: string[] };
  metrics: { name: string; emitted_on: string[]; blobs: string[]; doubles: string[] }[];
  slo_defaults: { run_p95_ms: number; verification_failure_rate_max: number; error_rate_max: number };
};

const SPECS = new Map(BASE_CONTRACT.events.map((e) => [e.name, e]));
const FORBIDDEN = new Set(BASE_CONTRACT.redaction.never_emit);

export type Sink = (record: Record<string, unknown>) => void;

/** Returns the problem with an event, or null when it conforms. */
export function checkEvent(name: string, fields: Record<string, unknown>): string | null {
  const spec = SPECS.get(name);
  if (!spec) return `undeclared event ${name}`;
  const allowed = new Set([...spec.required, ...spec.optional]);
  for (const key of Object.keys(fields)) {
    if (FORBIDDEN.has(key)) return `forbidden field ${key}`;
    if (!allowed.has(key)) return `undeclared field ${key}`;
    const v = fields[key];
    if (v !== null && !["string", "number", "boolean"].includes(typeof v)) return `non-primitive field ${key}`;
  }
  for (const key of spec.required) {
    if (fields[key] === undefined) return `missing required field ${key}`;
  }
  if (name === "agent.run.rejected" && !BASE_CONTRACT.rejection_reasons.includes(String(fields.reason))) {
    return `undeclared rejection reason ${String(fields.reason)}`;
  }
  return null;
}

export function createEmitter(agent: string, sinks: Sink[], opts: { strict?: boolean } = {}) {
  return (event: string, fields: Record<string, unknown>): void => {
    const problem = checkEvent(event, fields);
    if (problem && opts.strict) throw new Error(`observability contract: ${problem}`);
    const spec = SPECS.get(event);
    const record: Record<string, unknown> = problem
      ? { event: "agent.contract.violation", level: "error", agent, violating_event: event, problem }
      : { event, level: spec?.level ?? "info", ...fields };
    for (const sink of sinks) {
      try { sink(record); } catch { /* observability must never fail a request */ }
    }
  };
}

/** Workers Logs: one JSON object per console.log is indexed field by field. */
export const consoleSink: Sink = (record) => {
  const level = record.level;
  const line = JSON.stringify({ service: base.service, ...record });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
};

export interface AnalyticsEngineLike {
  writeDataPoint(point: { indexes?: string[]; blobs?: string[]; doubles?: number[] }): void;
}

/**
 * Analytics Engine sink: one datapoint per finished run, in the exact blob and
 * double order the contract declares. `extras` carries values the event does
 * not (skill/model/population are looked up by the caller).
 */
export function analyticsSink(dataset: AnalyticsEngineLike | undefined, context: { population: string; model: string }): Sink {
  const metric = BASE_CONTRACT.metrics.find((m) => m.name === "agent_run")!;
  return (record) => {
    const event = String(record.event);
    if (!dataset || !metric.emitted_on.includes(event)) return;
    const values: Record<string, string | number> = {
      agent: String(record.agent),
      skill: String(record.skill ?? ""),
      status_or_error: String(record.status ?? record.error_code ?? ""),
      model: context.model,
      population: context.population,
      duration_ms: Number(record.duration_ms ?? 0),
      model_latency_ms: Number(record.model_latency_ms ?? 0),
      prompt_tokens: Number(record.prompt_tokens ?? 0),
      completion_tokens: Number(record.completion_tokens ?? 0),
      checks_failed: Number(record.checks_failed ?? 0),
    };
    dataset.writeDataPoint({
      indexes: [String(record.agent).slice(0, 96)],
      blobs: metric.blobs.map((k) => String(values[k])),
      doubles: metric.doubles.map((k) => Number(values[k])),
    });
  };
}

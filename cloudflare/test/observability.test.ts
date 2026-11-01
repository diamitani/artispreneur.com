import { test } from "node:test";
import assert from "node:assert/strict";
import { BASE_CONTRACT, analyticsSink, checkEvent, createEmitter } from "../src/core/observability";

const requested = { run_id: "r", agent: "a", skill: "s", artist_hash: "h", trace_id: "t" };

test("declared events with exactly the declared fields pass", () => {
  assert.equal(checkEvent("agent.run.requested", requested), null);
  assert.equal(checkEvent("agent.run.requested", { ...requested, facts_chars: 10 }), null);
});

test("the contract blocks drift: unknown events, fields, missing fields, bad reasons", () => {
  assert.match(checkEvent("agent.nope", {}) ?? "", /undeclared event/);
  assert.match(checkEvent("agent.run.requested", { ...requested, extra: 1 }) ?? "", /undeclared field extra/);
  const { trace_id: _t, ...missing } = requested;
  assert.match(checkEvent("agent.run.requested", missing) ?? "", /missing required field trace_id/);
  assert.match(checkEvent("agent.run.rejected", { agent: "a", reason: "because", status: 400, trace_id: "t" }) ?? "", /undeclared rejection reason/);
  assert.match(checkEvent("agent.run.requested", { ...requested, skill: { nested: true } }) ?? "", /non-primitive/);
});

test("artist text, drafts, prompts and credentials are forbidden in every event", () => {
  for (const key of BASE_CONTRACT.redaction.never_emit) {
    assert.match(checkEvent("agent.run.requested", { ...requested, [key]: "x" }) ?? "", /forbidden field/, key);
  }
});

test("strict emitter throws; production emitter swaps in a violation event instead of leaking", () => {
  assert.throws(() => createEmitter("a", [], { strict: true })("agent.run.requested", { ...requested, facts: "secret facts" }), /forbidden field facts/);
  const records: Record<string, unknown>[] = [];
  createEmitter("a", [(r) => records.push(r)])("agent.run.requested", { ...requested, facts: "secret facts" });
  assert.equal(records.length, 1);
  assert.equal(records[0].event, "agent.contract.violation");
  assert.ok(!JSON.stringify(records[0]).includes("secret facts"));
});

test("a failing sink never breaks the request", () => {
  const emit = createEmitter("a", [() => { throw new Error("sink down"); }]);
  assert.doesNotThrow(() => emit("agent.run.requested", requested));
});

test("analytics datapoints follow the contract's blob and double order, only for finished runs", () => {
  const points: { indexes?: string[]; blobs?: string[]; doubles?: number[] }[] = [];
  const sink = analyticsSink({ writeDataPoint: (p) => points.push(p) }, { population: "vertical", model: "m/x" });
  sink({ event: "agent.run.requested", agent: "booking-manager" });
  assert.equal(points.length, 0);
  sink({ event: "agent.run.completed", agent: "booking-manager", skill: "s", status: "draft_pending_review", duration_ms: 12, model_latency_ms: 9, prompt_tokens: 3, completion_tokens: 4, checks_failed: 1 });
  assert.deepEqual(points[0], {
    indexes: ["booking-manager"],
    blobs: ["booking-manager", "s", "draft_pending_review", "m/x", "vertical"],
    doubles: [12, 9, 3, 4, 1],
  });
  sink({ event: "agent.run.failed", agent: "a", skill: "s", error_code: "model_timeout", duration_ms: 5 });
  assert.equal(points[1].blobs?.[2], "model_timeout");
  assert.doesNotThrow(() => analyticsSink(undefined, { population: "x", model: "y" })({ event: "agent.run.completed" }));
});

test("every analytics field is declared by the events that feed it", () => {
  const metric = BASE_CONTRACT.metrics.find((m) => m.name === "agent_run")!;
  const fed = new Set(BASE_CONTRACT.events.filter((e) => metric.emitted_on.includes(e.name)).flatMap((e) => [...e.required, ...e.optional]));
  for (const f of ["agent", "skill", "duration_ms", "model_latency_ms", "prompt_tokens", "completion_tokens", "checks_failed"]) {
    assert.ok(fed.has(f), `${f} is read by the analytics sink but no feeding event declares it`);
  }
});

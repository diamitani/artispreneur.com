/**
 * Destination adapters for register-your-business autofill.
 *
 * Reuses the one portal runner (lib/royalties/runner, Playwright over CDP).
 * No Selenium, no second browser tool, per repo AGENTS.md.
 *
 * Hard stop rule: an adapter plan NEVER contains a submit step. The runner
 * fills, screenshots with sensitive fields masked, then pauses for artist
 * review. The artist taps submit or takes over on the official site.
 * Signature, payment, CAPTCHA, identity and credential steps are pauses.
 */
import { buildPlan, type PlanInput } from "../royalties/runner/plan";
import { runPlan } from "../royalties/runner/runner";
import { FakeDriver } from "../royalties/runner/drivers/fake";
import type { FormFillPlan } from "../royalties/runner/types";
import { destinationFor, toArtistProfile, type AutomationErrorKind, type RegisterIntake } from "./intake";

export interface DestinationAdapter {
  id: string;
  version: string;
  destination: string;
  /** Live fill stays off until a recorded run verifies selectors and terms. */
  liveFillEnabled: boolean;
  gate: string;
}
export const ADAPTERS: DestinationAdapter[] = [
  { id: "irs-ein", version: "1.0.0", destination: "irs-ein", liveFillEnabled: false, gate: "IRS terms and responsible-party rules: artist enters SSN or ITIN and submits. Guided mode is the default until a recorded live run verifies the flow." },
  { id: "ascap-writer", version: "1.0.0", destination: "ascap", liveFillEnabled: false, gate: "Section 6 P.R.O. filing decision and ASCAP terms review before live fill." },
  { id: "bmi-writer", version: "1.0.0", destination: "bmi", liveFillEnabled: false, gate: "Section 6 P.R.O. filing decision and BMI terms review before live fill." },
  { id: "sesac-inquiry", version: "1.0.0", destination: "sesac", liveFillEnabled: false, gate: "Invitation only. Inquiry packet only, no application autofill." },
  { id: "socan", version: "0.1.0", destination: "socan", liveFillEnabled: false, gate: "No adapter template yet. Guided packet only." },
  { id: "fixture", version: "1.0.0", destination: "fixture", liveFillEnabled: false, gate: "Local fixture destination for tests and dry runs. Never a real filing." },
];

/** Strip every submit step; end at artist review. Duplicate-submit prevention. */
export function stopBeforeSubmit(plan: FormFillPlan): FormFillPlan {
  const steps = plan.steps.filter((s) => s.op !== "submit");
  steps.push({ op: "pause", reason: "review", note: "Review every filled field on the official site. You tap submit yourself, or take over. Artispreneur never submits for you." });
  return { ...plan, steps };
}

export function planForIntake(i: RegisterIntake, userId: string): FormFillPlan {
  const { destination, purpose } = destinationFor(i);
  const input: PlanInput = {
    userId, destination, purpose: purpose as PlanInput["purpose"], profile: toArtistProfile(i),
  };
  return stopBeforeSubmit(buildPlan(input));
}

export interface DryRunResult {
  status: string;
  filledFields: string[];
  submitAttempted: boolean;
  pauseReason: string | null;
  log: string[];
}
/**
 * Dry run against the in-memory fake driver. Proves field mapping, pause
 * behavior and no-submit without touching a real destination or real data.
 * Failure injection: pass failOnFillOf to simulate selector drift.
 */
export async function dryRunFixture(i: RegisterIntake, opts: { failOnFillOf?: string } = {}): Promise<DryRunResult> {
  const plan = planForIntake(i, "fixture-user");
  const driver = new FakeDriver({ failOnFillOf: opts.failOnFillOf });
  const audit = { record: async () => {} };
  const store = { resolve: async () => null } as never;
  // Walk pauses as the artist would: resume after each pause until review.
  let fromStep = 0;
  let result = await runPlan({ runId: "fixture", plan, profile: toArtistProfile(i), driver, store, audit, confirmation: null, fromStep });
  let guard = 0;
  while (result.status === "paused" && result.nextStep < plan.steps.length - 1 && guard++ < 10) {
    fromStep = result.nextStep;
    result = await runPlan({ runId: "fixture", plan, profile: toArtistProfile(i), driver, store, audit, confirmation: null, fromStep, resumeAfterPause: true });
  }
  return {
    status: result.status,
    filledFields: driver.actions.filter((a) => a.op === "fill").map((a) => a.target ?? ""),
    submitAttempted: driver.actions.some((a) => a.op === "click" && /submit/i.test(a.target ?? "")),
    pauseReason: result.pause?.reason ?? null,
    log: result.log,
  };
}

export function classifyError(message: string): AutomationErrorKind {
  const m = message.toLowerCase();
  if (/captcha|human check|verify you are/.test(m)) return "captcha_pause";
  if (/session|expired|15 minutes/.test(m)) return "session_expiry";
  if (/timeout|timed out/.test(m)) return "timeout";
  if (/network|fetch failed|econn|offline/.test(m)) return "network_loss";
  if (/not found|locator|selector|strict mode/.test(m)) return "selector_drift";
  if (/validation|required|invalid/.test(m)) return "validation_error";
  return "destination_unavailable";
}

/** Admin health surface data. Aggregate only, no PII. */
export function adapterHealth() {
  return {
    generatedAt: new Date().toISOString(),
    adapters: ADAPTERS.map((a) => ({
      id: a.id, version: a.version, destination: a.destination,
      liveFillEnabled: a.liveFillEnabled, gate: a.gate,
      lastContractCheck: "fixture dry-run in tests/register-business.test.ts",
      alert: a.liveFillEnabled ? "none" : "live fill gated, guided mode available",
    })),
    note: "Stage success and failure counts come from royalty run audit events in production. No PII is exposed here.",
  };
}

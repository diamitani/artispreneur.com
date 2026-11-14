/**
 * The royalties portal runner.
 *
 * Security properties (tested in tests/royalties-runner.test.ts):
 *  - Secrets are resolved from the token store only here, server-side, one
 *    step at a time, and passed straight to driver.fill. They never enter the
 *    plan, the log, the audit detail, the result or an error message.
 *  - Every screenshot is taken with all secret fields masked.
 *  - A submit step runs only with a confirmation from the plan's owner whose
 *    hash matches the plan + profile exactly. Otherwise the run is blocked.
 *  - Login, CAPTCHA, identity checks and payment are pauses: the artist takes
 *    over the live browser. The runner never types a card number.
 */
import { redactText } from "../../secure/redact";
import type { SensitiveStore } from "../../secure/store";
import { planHash } from "./plan";
import type { ArtistProfile, AuditSink, BrowserDriver, Confirmation, FormFillPlan, RunResult, RunScreenshot, Target, ValueRef } from "./types";

export interface RunOptions {
  runId: string;
  plan: FormFillPlan;
  profile: ArtistProfile;
  driver: BrowserDriver;
  store: SensitiveStore;
  audit: AuditSink;
  confirmation: Confirmation | null;
  /** Resume point (after a pause). */
  fromStep?: number;
  /** Set when the artist has finished the paused step themselves. */
  resumeAfterPause?: boolean;
  /** Live-view handoff wait inside this request (default 4 min, fits a 300 s function). */
  handoffTimeoutMs?: number;
  /** Called with the live-view URL so the UI can show it while the run waits. */
  onHandoff?: (info: { step: number; reason: string; note: string; liveViewUrl: string }) => Promise<void>;
}

function describe(t: Target): string {
  return t.label ?? t.name ?? t.css ?? "element";
}

export async function runPlan(o: RunOptions): Promise<RunResult> {
  const { plan, driver, store, audit, runId } = o;
  const userId = plan.userId;
  const secrets: string[] = [];
  const log: string[] = [];
  const screenshots: RunScreenshot[] = [];
  const masks: Target[] = plan.steps.flatMap((s) => (s.op === "fill" && s.value.kind === "secret" ? [s.target] : []));
  const say = (line: string) => log.push(redactText(line, secrets));
  const expectedHash = planHash(plan, o.profile);
  const confirmed = Boolean(o.confirmation && o.confirmation.userId === userId && o.confirmation.planHash === expectedHash);

  let i = o.fromStep ?? 0;
  if (o.resumeAfterPause && plan.steps[i]?.op === "pause") i += 1;
  await audit.record({ runId, userId, event: "run_started", detail: { fromStep: i, destination: plan.destination, confirmed } });

  const resolve = async (v: ValueRef, field: string): Promise<string | null> => {
    if (v.kind === "literal") return v.value;
    if (v.kind === "profile") return o.profile[v.field] ?? null;
    const secret = await store.resolve(userId, v.token, `${plan.destination}:${field}`);
    if (secret) {
      secrets.push(secret);
      await audit.record({ runId, userId, event: "secret_resolved", detail: { field, token: v.token } });
    }
    return secret;
  };

  try {
    for (; i < plan.steps.length; i++) {
      const s = plan.steps[i];
      switch (s.op) {
        case "goto":
          await driver.goto(s.url);
          say(`Opened ${s.url}`);
          break;
        case "fill":
        case "select": {
          let value = await resolve(s.value, s.field);
          if (value === null || value === "") {
            if (s.value.kind === "secret") throw new Error(`The saved ${s.value.label} could not be read. Re-enter it in the secure form.`);
            say(`Skipped ${s.field} (no value on file)`);
            break;
          }
          if (s.op === "fill") await driver.fill(s.target, value);
          else await driver.select(s.target, value);
          say(`Filled ${s.field}${s.value.kind === "secret" ? " (secure value)" : ""}`);
          value = null; // drop the reference as soon as the driver has it
          break;
        }
        case "check":
          await driver.check(s.target);
          say(`Checked ${s.field}`);
          break;
        case "click":
          await driver.click(s.target);
          say(`Clicked ${describe(s.target)}`);
          break;
        case "wait":
          await driver.wait(s.target);
          break;
        case "screenshot":
          screenshots.push({ step: i, note: s.note, png: await driver.screenshot(masks) });
          say(`Screenshot: ${s.note} (sensitive fields masked)`);
          break;
        case "pause": {
          if (driver.handoff && o.onHandoff) {
            let liveViewUrl = "";
            const res = await driver.handoff(s.note, o.handoffTimeoutMs ?? 240_000, async (url) => {
              liveViewUrl = url;
              await audit.record({ runId, userId, event: "handoff_started", detail: { step: i, reason: s.reason } });
              await o.onHandoff!({ step: i, reason: s.reason, note: s.note, liveViewUrl: url });
            });
            if (res.outcome === "done") {
              await audit.record({ runId, userId, event: "handoff_done", detail: { step: i, reason: s.reason } });
              say(`You finished: ${s.note}`);
              break;
            }
            await audit.record({ runId, userId, event: "paused", detail: { step: i, reason: s.reason, outcome: res.outcome } });
            say(`Paused for you: ${s.note}`);
            return { status: "paused", stepsDone: i, nextStep: i, pause: { reason: s.reason, note: s.note, liveViewUrl: liveViewUrl || undefined }, log, screenshots, finalUrl: await driver.url().catch(() => undefined) };
          }
          await audit.record({ runId, userId, event: "paused", detail: { step: i, reason: s.reason } });
          say(`Paused for you: ${s.note}`);
          return { status: "paused", stepsDone: i, nextStep: i, pause: { reason: s.reason, note: s.note }, log, screenshots, finalUrl: await driver.url().catch(() => undefined) };
        }
        case "submit":
          if (!confirmed) {
            await audit.record({ runId, userId, event: "submit_blocked", detail: { step: i, reason: o.confirmation ? "hash_mismatch" : "not_confirmed" } });
            say("Stopped before submitting: the artist hasn't confirmed this exact plan.");
            return { status: "blocked", stepsDone: i, nextStep: i, log, screenshots, error: "confirmation_required", finalUrl: await driver.url().catch(() => undefined) };
          }
          screenshots.push({ step: i, note: "Before submit", png: await driver.screenshot(masks) });
          await driver.click(s.target);
          await audit.record({ runId, userId, event: "submitted", detail: { step: i, note: s.note } });
          say(`Submitted: ${s.note}`);
          break;
      }
      await audit.record({ runId, userId, event: "step", detail: { step: i, op: s.op } });
    }
    const finalUrl = await driver.url().catch(() => undefined);
    await audit.record({ runId, userId, event: "completed", detail: { steps: plan.steps.length } });
    return { status: "completed", stepsDone: plan.steps.length, nextStep: plan.steps.length, log, screenshots, finalUrl };
  } catch (err) {
    const message = redactText(err instanceof Error ? err.message : String(err), secrets).slice(0, 300);
    await audit.record({ runId, userId, event: "failed", detail: { step: i, error: message } });
    say(`Failed at step ${i + 1}: ${message}`);
    return { status: "failed", stepsDone: i, nextStep: i, error: message, log, screenshots };
  } finally {
    secrets.length = 0;
  }
}

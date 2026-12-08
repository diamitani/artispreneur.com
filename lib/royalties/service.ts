/**
 * Royalty run service: shared by the API routes, the chat tool and the
 * royalties MCP server. Server-only. Nothing here accepts or returns a secret.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { looksSensitive } from "../secure/redact";
import { SupabaseVaultStore } from "../secure/store";
import { destination } from "./destinations";
import { SupabaseAuditSink } from "./runner/audit";
import { PlaywrightCdpDriver, runnerEnabled } from "./runner/drivers/playwright-cdp";
import { buildPlan, missingProfileFields, planHash, type PlanInput } from "./runner/plan";
import { runPlan } from "./runner/runner";
import type { ArtistProfile, FormFillPlan, RunResult, RunStatus } from "./runner/types";

const text = (max: number) => z.string().trim().max(max).refine((v) => !looksSensitive(v), "Don't put tax IDs or card numbers here. Use the secure form.");

export const ProfileSchema = z
  .object({
    legalFirstName: text(80),
    legalLastName: text(80),
    stageName: text(120),
    email: z.string().trim().email().max(254),
    phone: z.string().trim().max(30).regex(/^[0-9+().\s-]*$/),
    dateOfBirth: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
    addressLine1: text(200),
    addressLine2: text(200),
    city: text(100),
    region: text(100),
    postalCode: z.string().trim().max(20).regex(/^[A-Za-z0-9 -]*$/),
    country: text(80),
    publisherName: text(160),
    citizenship: text(80),
  })
  .partial();

export const CreateRunSchema = z.object({
  destination: z.enum(["bmi", "ascap", "sesac", "gmr", "mlc", "soundexchange", "songtrust", "irs-ein", "state-sos"]),
  purpose: z.enum(["writer_registration", "publisher_registration", "work_registration", "claim", "ein", "llc_formation"]),
  profile: ProfileSchema.default({}),
  /** Token from the secure form. The token is a reference, not the number. */
  taxIdToken: z.string().regex(/^tok_[a-f0-9]{32}$/).optional(),
  llc: z.object({ state: text(40).pipe(z.string().min(2)), name: text(120).pipe(z.string().min(1)), registeredAgent: text(120).optional() }).optional(),
  work: z
    .object({
      title: text(200).pipe(z.string().min(1)),
      isrc: z.string().trim().regex(/^[A-Z]{2}-?[A-Z0-9]{3}-?\d{2}-?\d{5}$/i).optional(),
      iswc: z.string().trim().regex(/^T-?\d{3}\.?\d{3}\.?\d{3}-?\d$/i).optional(),
      writers: z.array(z.object({ name: text(120).pipe(z.string().min(1)), share: z.number().min(0).max(100), ipi: z.string().regex(/^\d{9,11}$/).optional(), pro: text(40).optional() })).max(12).default([]),
    })
    .optional(),
});
export type CreateRunInput = z.infer<typeof CreateRunSchema>;

export interface RunRow {
  id: string;
  user_id: string;
  destination: string;
  purpose: string;
  status: RunStatus;
  plan: FormFillPlan;
  profile: ArtistProfile;
  plan_hash: string;
  confirmed_hash: string | null;
  confirmed_at: string | null;
  next_step: number;
  result: Partial<RunResult> | null;
  created_at: string;
}

/** What the UI / chat / MCP may see about a run. No profile DOB, no tokens. */
export function publicRun(r: RunRow) {
  return {
    id: r.id,
    destination: r.destination,
    purpose: r.purpose,
    status: r.status,
    title: r.plan.title,
    review: r.plan.review,
    plan_hash: r.plan_hash,
    template_verified: r.plan.template.verified,
    confirmed_at: r.confirmed_at,
    next_step: r.next_step,
    pause: r.result?.pause ?? null,
    log: r.result?.log ?? [],
    error: r.result?.error ?? null,
    review_url: `/app/royalties/runs/${r.id}`,
  };
}

export async function createRun(sb: SupabaseClient, userId: string, input: CreateRunInput) {
  const d = destination(input.destination);
  if (!d) return { ok: false as const, error: "Unknown destination." };
  let taxId: PlanInput["taxId"];
  if (input.taxIdToken) {
    const { data } = await sb.from("sensitive_tokens").select("token,kind,last4").eq("user_id", userId).eq("token", input.taxIdToken).is("deleted_at", null).maybeSingle();
    if (!data) return { ok: false as const, error: "That saved tax ID wasn't found. Add it again in the secure form." };
    taxId = { token: data.token, kind: data.kind, last4: data.last4 };
  }
  let plan: FormFillPlan;
  try {
    plan = buildPlan({ userId, destination: input.destination, purpose: input.purpose, profile: input.profile, taxId, work: input.work, llc: input.llc });
  } catch (e) {
    const code = e instanceof Error ? e.message : "plan_failed";
    const messages: Record<string, string> = {
      invite_only_destination: `${d.name} is invitation-only. The agent can draft an inquiry instead.`,
      llc_state_required: "Pick a state from the 50 states or DC for the LLC filing.",
      llc_name_required: "Give the LLC name you want to file.",
      llc_needs_state_destination: "LLC formation uses the state-sos destination.",
      tax_id_required: "This application needs your SSN/ITIN/EIN. Add it in the secure form first (the agent never sees it).",
      work_details_required: "Add the song title and writers first.",
      splits_must_total_100: "Writer shares must total 100%.",
    };
    return { ok: false as const, error: messages[code] ?? "Couldn't build the plan." };
  }
  const profile = input.profile as ArtistProfile;
  const hash = planHash(plan, profile);
  const { data, error } = await sb
    .from("royalty_runs")
    .insert({ user_id: userId, destination: plan.destination, purpose: plan.purpose, plan, profile, plan_hash: hash })
    .select("*")
    .single();
  if (error || !data) return { ok: false as const, error: "Royalty runs aren't set up yet (apply migration 046)." };
  await new SupabaseAuditSink(sb).record({ runId: data.id, userId, event: "planned", detail: { destination: plan.destination, purpose: plan.purpose, template: plan.template.id } });
  return { ok: true as const, run: publicRun(data as RunRow), missing: missingProfileFields(plan, profile) };
}

export async function getRun(sb: SupabaseClient, userId: string, id: string): Promise<RunRow | null> {
  const { data } = await sb.from("royalty_runs").select("*").eq("id", id).eq("user_id", userId).maybeSingle();
  return (data as RunRow) ?? null;
}

export async function listRuns(sb: SupabaseClient, userId: string) {
  const { data } = await sb.from("royalty_runs").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(50);
  return ((data as RunRow[]) ?? []).map(publicRun);
}

/** The artist confirms the exact plan they reviewed (hash must match). */
export async function confirmRun(sb: SupabaseClient, userId: string, id: string, reviewedHash: string) {
  const run = await getRun(sb, userId, id);
  if (!run) return { ok: false as const, status: 404, error: "Run not found." };
  if (!["awaiting_confirmation", "paused", "blocked"].includes(run.status)) return { ok: false as const, status: 409, error: `This run is ${run.status}.` };
  const current = planHash(run.plan, run.profile);
  if (reviewedHash !== current || current !== run.plan_hash) return { ok: false as const, status: 409, error: "The plan changed since you reviewed it. Review it again." };
  const confirmedAt = new Date().toISOString();
  await sb.from("royalty_runs").update({ status: "confirmed", confirmed_hash: current, confirmed_at: confirmedAt, updated_at: confirmedAt }).eq("id", id).eq("user_id", userId);
  await new SupabaseAuditSink(sb).record({ runId: id, userId, event: "confirmed", detail: { plan_hash: current } });
  return { ok: true as const, confirmedAt };
}

/** Execute (or resume) a run with the remote browser. Server-only. */
export async function executeRun(sb: SupabaseClient, userId: string, id: string, opts: { resumeAfterPause?: boolean } = {}) {
  if (!runnerEnabled()) return { ok: false as const, status: 503, error: "The portal runner isn't set up yet (needs ROYALTIES_RUNNER_ENABLED and a browser endpoint)." };
  const run = await getRun(sb, userId, id);
  if (!run) return { ok: false as const, status: 404, error: "Run not found." };
  if (!run.plan.template.verified && process.env.ROYALTIES_ALLOW_UNVERIFIED_TEMPLATES !== "true") {
    return { ok: false as const, status: 409, error: "This portal template hasn't been verified with a recorded run yet." };
  }
  if (run.status === "running") return { ok: false as const, status: 409, error: "This run is already running." };
  await sb.from("royalty_runs").update({ status: "running", updated_at: new Date().toISOString() }).eq("id", id).eq("user_id", userId);
  const driver = await PlaywrightCdpDriver.connect();
  try {
    const result = await runPlan({
      runId: id,
      plan: run.plan,
      profile: run.profile,
      driver,
      store: new SupabaseVaultStore(sb),
      audit: new SupabaseAuditSink(sb),
      confirmation: run.confirmed_hash && run.confirmed_at ? { userId, planHash: run.confirmed_hash, confirmedAt: run.confirmed_at } : null,
      fromStep: run.next_step,
      resumeAfterPause: opts.resumeAfterPause,
      onHandoff: async (info) => {
        // Visible to the artist's review page while the run waits for them.
        await sb.from("royalty_runs").update({ status: "paused", result: { pause: { reason: info.reason, note: info.note, liveViewUrl: info.liveViewUrl }, waiting: true }, updated_at: new Date().toISOString() }).eq("id", id).eq("user_id", userId);
      },
    });
    const stored = { status: result.status, pause: result.pause, error: result.error, log: result.log, finalUrl: result.finalUrl, screenshots: result.screenshots.length };
    await sb.from("royalty_runs").update({ status: result.status, next_step: result.nextStep, result: stored, updated_at: new Date().toISOString() }).eq("id", id).eq("user_id", userId);
    return { ok: true as const, result: stored, screenshots: result.screenshots };
  } finally {
    await driver.close();
  }
}

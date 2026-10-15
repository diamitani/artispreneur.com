/**
 * Server data access for the Get Official funnel (migration 025).
 *
 * Every function is best-effort: if Supabase isn't configured or the migration hasn't been
 * applied yet, it returns a harmless value instead of throwing, so the page keeps working and
 * the artist can still finish every step. Tracking must never block helping someone.
 */
import "server-only";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { STEP_IDS, type Path, type StepId } from "@/lib/official/journey";

export interface JourneyPatch {
  email?: string;
  userId?: string;
  path?: Path;
  stateCode?: string;
  artistName?: string;
  source?: string;
}

function db() {
  return isSupabaseConfigured() ? createServiceClient() : null;
}

/** Create the journey if new, then apply only the fields we were given. */
export async function upsertJourney(journeyId: string, patch: JourneyPatch = {}): Promise<boolean> {
  const sb = db();
  if (!sb) return false;
  try {
    const row: Record<string, unknown> = { journey_id: journeyId, updated_at: new Date().toISOString() };
    if (patch.email) row.email = patch.email.toLowerCase();
    if (patch.userId) row.user_id = patch.userId;
    if (patch.path) row.path = patch.path;
    if (patch.stateCode) row.state_code = patch.stateCode;
    if (patch.artistName) row.artist_name = patch.artistName;
    if (patch.source) row.source = patch.source;
    const { error } = await sb.from("official_journeys").upsert(row, { onConflict: "journey_id" });
    if (error) console.info("[official] journey upsert skipped:", error.message);
    return !error;
  } catch (err) {
    console.info("[official] journey upsert unavailable:", err);
    return false;
  }
}

export async function setMilestone(journeyId: string, step: StepId, done: boolean, partner?: string): Promise<boolean> {
  const sb = db();
  if (!sb) return false;
  try {
    if (done) {
      const { error } = await sb
        .from("official_milestones")
        .upsert({ journey_id: journeyId, step, partner: partner || null }, { onConflict: "journey_id,step", ignoreDuplicates: true });
      if (error) console.info("[official] milestone skipped:", error.message);
      return !error;
    }
    const { error } = await sb.from("official_milestones").delete().eq("journey_id", journeyId).eq("step", step);
    return !error;
  } catch {
    return false;
  }
}

export async function getMilestones(journeyId: string): Promise<{ steps: StepId[]; path: Path | null } | null> {
  const sb = db();
  if (!sb) return null;
  try {
    const [m, j] = await Promise.all([
      sb.from("official_milestones").select("step").eq("journey_id", journeyId),
      sb.from("official_journeys").select("path").eq("journey_id", journeyId).maybeSingle(),
    ]);
    if (m.error) return null;
    const steps = ((m.data ?? []) as Array<{ step: string }>).map((r) => r.step).filter((s): s is StepId => (STEP_IDS as readonly string[]).includes(s));
    const path = (j.data as { path?: Path } | null)?.path ?? null;
    return { steps, path };
  } catch {
    return null;
  }
}

export async function recordClick(partner: string, step: string | null, journeyId: string | null): Promise<void> {
  const sb = db();
  if (!sb) return;
  try {
    const { error } = await sb.from("official_clicks").insert({ partner, step, journey_id: journeyId });
    if (error) console.info("[official] click skipped:", error.message);
  } catch {
    /* never block the redirect */
  }
}

export interface OfficialFunnel {
  journeys: number;
  emails: number;
  signedIn: number;
  /** Distinct artists who finished each step. */
  completed: Record<StepId, number>;
  /** Artists who finished EIN + bank + PRO + claim: "officially in business". */
  fullyOfficial: number;
  clicks: Array<{ partner: string; count: number }>;
  last30: { journeys: number; einCompleted: number };
}

const zeroSteps = (): Record<StepId, number> => ({ entity: 0, ein: 0, bank: 0, pro: 0, claim: 0 });

/** Admin funnel numbers. Exact counts via head requests, so PostgREST row caps don't skew them. */
export async function getFunnel(): Promise<OfficialFunnel | null> {
  const sb = db();
  if (!sb) return null;
  try {
    const since = new Date(Date.now() - 30 * 86400000).toISOString();
    const count = (q: PromiseLike<{ count: number | null; error: unknown }>) =>
      Promise.resolve(q).then((r) => (r.error ? 0 : r.count ?? 0));

    const [journeys, emails, signedIn, recentJourneys, recentEin, ...stepCounts] = await Promise.all([
      count(sb.from("official_journeys").select("journey_id", { count: "exact", head: true })),
      count(sb.from("official_journeys").select("journey_id", { count: "exact", head: true }).not("email", "is", null)),
      count(sb.from("official_journeys").select("journey_id", { count: "exact", head: true }).not("user_id", "is", null)),
      count(sb.from("official_journeys").select("journey_id", { count: "exact", head: true }).gte("created_at", since)),
      count(sb.from("official_milestones").select("journey_id", { count: "exact", head: true }).eq("step", "ein").gte("completed_at", since)),
      ...STEP_IDS.map((s) => count(sb.from("official_milestones").select("journey_id", { count: "exact", head: true }).eq("step", s))),
    ]);

    const completed = zeroSteps();
    STEP_IDS.forEach((s, i) => (completed[s] = stepCounts[i]));

    // Fully official = has all four core steps. Read the (small) set of claim finishers and check.
    let fullyOfficial = 0;
    const { data: claimRows } = await sb.from("official_milestones").select("journey_id").eq("step", "claim").limit(5000);
    const ids = ((claimRows ?? []) as Array<{ journey_id: string }>).map((r) => r.journey_id);
    if (ids.length) {
      const { data: rows } = await sb
        .from("official_milestones")
        .select("journey_id,step")
        .in("journey_id", ids.slice(0, 1000))
        .in("step", ["ein", "bank", "pro"]);
      const byId = new Map<string, number>();
      for (const r of (rows ?? []) as Array<{ journey_id: string }>) byId.set(r.journey_id, (byId.get(r.journey_id) ?? 0) + 1);
      fullyOfficial = Array.from(byId.values()).filter((n) => n === 3).length;
    }

    const { data: clickRows } = await sb
      .from("official_clicks")
      .select("partner")
      .gte("created_at", new Date(Date.now() - 90 * 86400000).toISOString())
      .limit(10000);
    const tally = new Map<string, number>();
    for (const r of (clickRows ?? []) as Array<{ partner: string }>) tally.set(r.partner, (tally.get(r.partner) ?? 0) + 1);
    const clicks = Array.from(tally.entries())
      .map(([partner, c]) => ({ partner, count: c }))
      .sort((a, b) => b.count - a.count);

    return { journeys, emails, signedIn, completed, fullyOfficial, clicks, last30: { journeys: recentJourneys, einCompleted: recentEin } };
  } catch (err) {
    console.info("[official] funnel unavailable:", err);
    return null;
  }
}

/** Public social-proof number: artists who got their EIN through the flow. */
export async function getPublicEinCount(): Promise<number> {
  const sb = db();
  if (!sb) return 0;
  try {
    const { count, error } = await sb.from("official_milestones").select("journey_id", { count: "exact", head: true }).eq("step", "ein");
    return error ? 0 : count ?? 0;
  } catch {
    return 0;
  }
}

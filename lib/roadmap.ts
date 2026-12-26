/**
 * The artist's roadmap: one source of truth for Home (OnboardingChecklist)
 * and Ask Artie (system context + get_roadmap tool). Pure and client-safe.
 *
 *   - Six built-in steps, EIN first. Each is done when the real record exists (a track
 *     in the catalog, a saved contract, a ready EPK…), so they can't be
 *     ticked by hand; the step says how to complete it.
 *   - Steps the artist adds (via Artie or /app/projects) live in
 *     project_workspaces.tasks with an id starting "step-".
 */

export type RoadmapStepId = "ein" | "profile" | "catalog" | "splits" | "epk" | "storefront";

export interface RoadmapFacts {
  /** The artist told us they have their EIN. */
  einDone?: boolean;
  hasProfile: boolean;
  trackCount: number;
  /** Persisted uploaded audio, not metadata-only CSV or streaming records. Missing fails closed. */
  audioTrackCount?: number;
  contractCount: number;
  epkCount: number;
  hasReadyEpk: boolean;
  hasStripeConnect: boolean;
}

export interface RoadmapStep {
  id: RoadmapStepId;
  n: number;
  title: string;
  description: string;
  href: string;
  ctaText: string;
  timeEstimate: string;
  done: boolean;
  /** How the step completes, for Artie to explain instead of "marking it done". */
  completesWhen: string;
}

export type CustomStepStatus = "todo" | "in_progress" | "review" | "completed";

export interface CustomStep {
  id: string;
  title: string;
  description: string;
  status: CustomStepStatus;
  /** YYYY-MM-DD, optional. */
  due?: string;
}

export interface Roadmap {
  steps: RoadmapStep[];
  custom: CustomStep[];
  doneCount: number;
  total: number;
  /** First built-in step not done; null when all are done. */
  next: RoadmapStep | null;
}

export const CUSTOM_STEP_PREFIX = "step-";

export function buildRoadmap(f: RoadmapFacts, custom: CustomStep[] = []): Roadmap {
  const steps: RoadmapStep[] = [
    {
      id: "ein", n: 1,
      title: "Get your free EIN",
      description: "Your business tax number, free from the IRS. You apply on the IRS site and type your Social Security number there.",
      href: "/app/ein",
      ctaText: f.einDone ? "View EIN" : "Start EIN setup",
      timeEstimate: "10 min", done: Boolean(f.einDone),
      completesWhen: "the artist marks on /app/ein that the IRS gave them an EIN",
    },
    {
      id: "profile", n: 2,
      title: "Set up your Artist Identity & Business Profile",
      description: "Answer a few quick questions so every contract, EPK, and agent knows your legal name, PRO, and career goals.",
      href: f.hasProfile ? "/app/vault/identity" : "/intake",
      ctaText: f.hasProfile ? "Review Profile" : "Complete Profile",
      timeEstimate: "3 min", done: f.hasProfile,
      completesWhen: "the intake questionnaire is finished (artist name, genre, career stage and #1 goal)",
    },
    {
      id: "catalog", n: 3,
      title: "Upload your first Master Track to the Vault",
      description: "Upload an audio file to your private vault, then review its metadata. CSV and streaming-link records alone do not complete this step.",
      href: "/app/catalog/upload",
      ctaText: (f.audioTrackCount ?? 0) > 0 ? "Add Another Track" : "Upload Audio",
      timeEstimate: "2 min", done: (f.audioTrackCount ?? 0) > 0,
      completesWhen: "a catalog track has a saved audio file path and a positive uploaded file size; metadata-only records do not count",
    },
    {
      id: "splits", n: 4,
      title: "Create a 100.00% Dual-Pool Split Sheet Agreement",
      description: "Prepare proposed master and publishing splits for all contributors to review. A saved draft is not a signed agreement.",
      href: "/app/vault/contracts/new?template=split-sheet",
      ctaText: f.contractCount > 0 ? "View Agreements" : "Generate Split Sheet",
      timeEstimate: "2 min", done: f.contractCount > 0,
      completesWhen: "a split sheet or other agreement is saved in the Vault",
    },
    {
      id: "epk", n: 5,
      title: "Build your Multi-Audience Electronic Press Kit (EPK)",
      description: "Build a private EPK draft for your audience. Download HTML or use your browser to Save as PDF; review missing facts before sharing.",
      href: "/app/epk",
      ctaText: f.epkCount > 0 ? "Manage EPK" : "Build Press Kit",
      timeEstimate: "3 min", done: f.hasReadyEpk,
      completesWhen: "an EPK scores 50+ on readiness",
    },
    {
      id: "storefront", n: 6,
      title: "Connect Stripe V2 Storefront & Monetization",
      description: "Sell master stems, merch, and booking services with direct creator payouts and review the provider requirements and fees before activating.",
      href: "/connect/dashboard",
      ctaText: f.hasStripeConnect ? "Creator Hub" : "Connect Stripe",
      timeEstimate: "2 min", done: f.hasStripeConnect,
      completesWhen: "a Stripe payouts account is connected",
    },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  return { steps, custom, doneCount, total: steps.length, next: steps.find((s) => !s.done) ?? null };
}

const STATUSES: readonly CustomStepStatus[] = ["todo", "in_progress", "review", "completed"];

/** Steps the artist added, from project_workspaces.tasks (other project tasks are ignored). */
export function customStepsFromTasks(tasks: unknown): CustomStep[] {
  if (!Array.isArray(tasks)) return [];
  return tasks.flatMap((t) => {
    if (!t || typeof t !== "object") return [];
    const o = t as Record<string, unknown>;
    if (typeof o.id !== "string" || !o.id.startsWith(CUSTOM_STEP_PREFIX) || typeof o.title !== "string") return [];
    const status = STATUSES.includes(o.status as CustomStepStatus) ? (o.status as CustomStepStatus) : "todo";
    const due = typeof o.due === "string" && /^\d{4}-\d{2}-\d{2}$/.test(o.due) ? o.due : undefined;
    return [{ id: o.id, title: o.title.slice(0, 200), description: typeof o.description === "string" ? o.description.slice(0, 500) : "", status, ...(due ? { due } : {}) }];
  });
}

/** Plain-text block for the model. Labelled as account data so it isn't confused with advice. */
export function formatRoadmapForSystem(r: Roadmap): string {
  const lines = r.steps.map((s) => `${s.n}. [${s.done ? "done" : "not done"}] ${s.title} (completes when ${s.completesWhen}; link ${s.href})`);
  const custom = r.custom.length
    ? r.custom.map((c) => `- [${c.status}] ${c.title}${c.due ? ` (due ${c.due})` : ""} (id ${c.id})`).join("\n")
    : "- none yet";
  return `ARTIST ROADMAP (live account data from Home, /app/home; this is the ONLY roadmap):
${lines.join("\n")}
Progress: ${r.doneCount} of ${r.total} done. Next step: ${r.next ? `${r.next.n}. ${r.next.title} (${r.next.href})` : "all built-in steps are done"}.
Steps the artist added:
${custom}`;
}

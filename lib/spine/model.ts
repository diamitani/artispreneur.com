/**
 * WS9 spine read model and policy rules. Pure functions, unit tested in
 * tests/ws9-spine.test.ts. No server imports, no registry writes anywhere:
 * this module reads and reasons, it never files.
 */
import { lookupLinks } from "@/lib/royalty-check/check";
import type { ProId } from "@/lib/royalty-check/check";
import {
  REGISTRIES,
  REGISTRY_NAMES,
  canBeArtistVisible,
  normalizeName,
  num,
  withVisibility,
  workKeyFor,
  type Citation,
  type MusicSubtype,
  type Registration,
  type RegistryId,
  type SpineDspRow,
  type SpineFinding,
  type SpineSplitRow,
  type SpineTrackRow,
  type SpineWork,
} from "./types";

export * from "./types";

/* ------------------------------------------------------------------ */
/* Spine assembly (A1/A3): bridge catalog_tracks + catalog_splits     */
/* ------------------------------------------------------------------ */

function metaStr(meta: Record<string, unknown> | null | undefined, key: string): string | null {
  const v = meta?.[key];
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

export function buildSpineWorks(
  tracks: SpineTrackRow[],
  splits: SpineSplitRow[],
  registrations: Registration[] = [],
): SpineWork[] {
  const splitsByTrack = new Map<string, SpineSplitRow[]>();
  for (const s of splits) {
    const list = splitsByTrack.get(s.track_id) ?? [];
    list.push(s);
    splitsByTrack.set(s.track_id, list);
  }
  const regsByWork = new Map<string, Registration[]>();
  for (const r of registrations) {
    const list = regsByWork.get(r.workKey) ?? [];
    list.push(r);
    regsByWork.set(r.workKey, list);
  }
  return tracks.map((t) => {
    const rows = splitsByTrack.get(t.id) ?? [];
    const contributors = rows.map((s) => ({
      name: s.collaborator_name,
      normalizedName: normalizeName(s.collaborator_name),
      role: s.role,
      proAffiliation: s.pro_affiliation ?? null,
      ipi: s.pro_cae_ipi ?? null,
      publishingPct: num(s.publishing_percentage),
      masterPct: num(s.master_percentage),
      signatureStatus: s.signature_status,
      signed: s.signature_status === "signed",
    }));
    const publishingTotal = contributors.reduce((a, c) => a + c.publishingPct, 0);
    const masterTotal = contributors.reduce((a, c) => a + c.masterPct, 0);
    const splitsSigned =
      contributors.length === 0 || contributors.every((c) => c.signed);
    const key = workKeyFor(t.title);
    return {
      workKey: key,
      title: t.title,
      trackId: t.id,
      isrc: t.isrc ?? null,
      iswc: t.iswc ?? metaStr(t.metadata, "iswc"),
      status: t.status,
      workType: metaStr(t.metadata, "work_type") ?? "track",
      contributors,
      publishingTotal: Math.round(publishingTotal * 100) / 100,
      masterTotal: Math.round(masterTotal * 100) / 100,
      splitsSigned,
      registrations: regsByWork.get(key) ?? [],
    };
  });
}

/** Splits policy (plan 5.4 rule 1): totals must be 100 and signed. */
export function splitsBlockReason(work: SpineWork): string | null {
  if (work.contributors.length === 0) return null;
  if (Math.abs(work.publishingTotal - 100) > 0.01 && work.publishingTotal > 0) {
    return `Publishing splits total ${work.publishingTotal}, not 100.`;
  }
  if (Math.abs(work.masterTotal - 100) > 0.01 && work.masterTotal > 0) {
    return `Master splits total ${work.masterTotal}, not 100.`;
  }
  if (!work.splitsSigned) return "Split sheet is not fully signed.";
  return null;
}

export function registrationBlocked(work: SpineWork): boolean {
  return splitsBlockReason(work) !== null;
}

/* ------------------------------------------------------------------ */
/* Completeness (A6): feeds WS4b points via a documented seam          */
/* ------------------------------------------------------------------ */

export interface CompletenessInput {
  hasLegalName: boolean;
  hasProAffiliation: boolean;
  hasIpi: boolean;
  works: SpineWork[];
  artistTypeSet: boolean;
  /**
   * Business Registration Setup (LLC/EIN wedge) seeds the spine: a formed
   * business entity on the profile counts as spine input. Optional so
   * callers without formation data keep the original field set.
   */
  hasBusinessEntity?: boolean;
}

export interface SpineCompleteness {
  pct: number;
  fields: { id: string; done: boolean; label: string }[];
}

/**
 * Profile completeness from spine state. WS4b owns the points ledger
 * (lib/points.ts, migration 034); WS9 does NOT write points. The seam:
 * callers pass this pct to the WS4b completion snapshot when it lands a
 * spine action, or display it directly. One source of truth per concern.
 */
export function spineCompleteness(input: CompletenessInput): SpineCompleteness {
  const works = input.works;
  const fields = [
    { id: "legal_name", done: input.hasLegalName, label: "Legal name" },
    { id: "pro_affiliation", done: input.hasProAffiliation, label: "PRO affiliation" },
    { id: "ipi", done: input.hasIpi, label: "IPI number" },
    { id: "artist_type", done: input.artistTypeSet, label: "Artist type" },
    { id: "catalog_present", done: works.length > 0, label: "Catalog added" },
    {
      id: "identifiers",
      done: works.length > 0 && works.every((w) => Boolean(w.isrc)),
      label: "ISRC on every recording",
    },
    {
      id: "iswc",
      done: works.length > 0 && works.every((w) => Boolean(w.iswc)),
      label: "ISWC on every work",
    },
    {
      id: "splits_complete",
      done:
        works.length > 0 &&
        works.every((w) => w.contributors.length === 0 || Math.abs(w.publishingTotal - 100) <= 0.01),
      label: "Splits total 100",
    },
    {
      id: "splits_signed",
      done: works.length > 0 && works.every((w) => w.splitsSigned),
      label: "Split sheets signed",
    },
    {
      id: "registrations_checked",
      done: works.length > 0 && works.every((w) => w.registrations.length > 0),
      label: "Registrations checked",
    },
    ...(input.hasBusinessEntity !== undefined
      ? [{ id: "business_entity", done: input.hasBusinessEntity, label: "Business entity formed (LLC/EIN setup)" }]
      : []),
  ];
  const done = fields.filter((f) => f.done).length;
  return { pct: Math.round((done / fields.length) * 100), fields };
}

/* ------------------------------------------------------------------ */
/* Coverage (B): per route status across all seven registries          */
/* ------------------------------------------------------------------ */

export interface RouteCoverage {
  registry: RegistryId;
  name: string;
  status: "registered" | "missing" | "wrong" | "unknown" | "not_checked";
  checkedWorks: number;
  totalWorks: number;
}

export function coverageByRoute(works: SpineWork[]): RouteCoverage[] {
  return REGISTRIES.map((registry) => {
    let status: RouteCoverage["status"] = "not_checked";
    let checked = 0;
    const statuses: string[] = [];
    for (const w of works) {
      const reg = w.registrations.find((r) => r.registry === registry);
      if (reg) {
        checked += 1;
        statuses.push(reg.status);
      }
    }
    if (checked > 0) {
      if (statuses.includes("missing")) status = "missing";
      else if (statuses.includes("wrong")) status = "wrong";
      else if (statuses.every((s) => s === "registered")) status = "registered";
      else status = "unknown";
    }
    return { registry, name: REGISTRY_NAMES[registry], status, checkedWorks: checked, totalWorks: works.length };
  });
}

export function coveragePct(works: SpineWork[]): number {
  if (works.length === 0) return 0;
  const routes = coverageByRoute(works);
  const registered = routes.filter((r) => r.status === "registered").length;
  return Math.round((registered / routes.length) * 100);
}

/* ------------------------------------------------------------------ */
/* Mismatch engine (B6): deterministic rules from plan 3.2             */
/* ------------------------------------------------------------------ */

export interface MismatchInput {
  works: SpineWork[];
  citationFor: (work: SpineWork, registry: RegistryId | null) => Citation | null;
  estimateFor?: (work: SpineWork) => { low: number; high: number; basis: string } | null;
  deadlines?: Partial<Record<RegistryId, string>>;
}

function finding(base: Omit<SpineFinding, "artistVisible">): SpineFinding {
  return withVisibility({ ...base, artistVisible: true });
}

export function runMismatchRules(input: MismatchInput): SpineFinding[] {
  const out: SpineFinding[] = [];
  const { works } = input;
  for (const w of works) {
    // Rule 1: PRO shares not totaling 100.
    if (w.contributors.length > 0 && w.publishingTotal > 0 && Math.abs(w.publishingTotal - 100) > 0.01) {
      out.push(
        finding({
          workKey: w.workKey,
          registry: null,
          ruleId: "pro_shares_not_100",
          severity: "high",
          title: `Publishing splits for ${w.title} total ${w.publishingTotal}, not 100`,
          detail: "PRO registrations cannot settle cleanly until shares total 100.",
          citation: input.citationFor(w, null),
          deadline: null,
          estimatedLowUsd: null,
          estimatedHighUsd: null,
          estimateBasis: null,
        }),
      );
    }
    // Rule 2: present in one registry, absent in another.
    const byReg = new Map(w.registrations.map((r) => [r.registry, r]));
    const presentSomewhere = w.registrations.some((r) => r.status === "registered");
    if (presentSomewhere) {
      for (const reg of REGISTRIES) {
        const r = byReg.get(reg);
        if (r && r.status === "missing") {
          const est = input.estimateFor?.(w) ?? null;
          out.push(
            finding({
              workKey: w.workKey,
              registry: reg,
              ruleId: "present_one_absent_another",
              severity: "high",
              title: `${w.title} is registered elsewhere but missing at ${REGISTRY_NAMES[reg]}`,
              detail: "A work found in one registry and absent in another is the classic unclaimed royalty pattern.",
              citation: r.citation ?? input.citationFor(w, reg),
              deadline: input.deadlines?.[reg] ?? null,
              estimatedLowUsd: est?.low ?? null,
              estimatedHighUsd: est?.high ?? null,
              estimateBasis: est?.basis ?? null,
            }),
          );
        }
      }
    }
    // Rule 3: writer name variants across contributors and registrations.
    const names = new Set(w.contributors.map((c) => c.normalizedName));
    // Variant = two distinct full names sharing first and last tokens.
    const nameList = Array.from(names);
    let variantPair: [string, string] | null = null;
    for (let i = 0; i < nameList.length; i += 1) {
      for (let j = i + 1; j < nameList.length; j += 1) {
        const a = nameList[i].split(" ");
        const b = nameList[j].split(" ");
        if (a[0] === b[0] && a[a.length - 1] === b[b.length - 1]) variantPair = [nameList[i], nameList[j]];
      }
    }
    if (variantPair) {
      out.push(
        finding({
          workKey: w.workKey,
          registry: null,
          ruleId: "writer_name_variant",
          severity: "medium",
          title: `Writer name variants on ${w.title}`,
          detail: `Names "${variantPair[0]}" and "${variantPair[1]}" look like the same writer spelled two ways. Registries treat them as different people.`,
          citation: input.citationFor(w, null),
          deadline: null,
          estimatedLowUsd: null,
          estimatedHighUsd: null,
          estimateBasis: null,
        }),
      );
    }
    // Rule 4: unsigned split while a registration exists.
    if (!w.splitsSigned && w.contributors.length > 0 && presentSomewhere) {
      out.push(
        finding({
          workKey: w.workKey,
          registry: null,
          ruleId: "unsigned_split_with_registration",
          severity: "high",
          title: `Split sheet for ${w.title} is unsigned but a registration exists`,
          detail: "Registrations built on unsigned splits are the top dispute source. Get the sheet signed.",
          citation: input.citationFor(w, null),
          deadline: null,
          estimatedLowUsd: null,
          estimatedHighUsd: null,
          estimateBasis: null,
        }),
      );
    }
    // Rule 5: ISWC missing at MLC (work has ISWC at PRO, MLC row lacks it or work missing ISWC entirely while registered at MLC).
    const mlc = byReg.get("mlc");
    if (mlc && mlc.status === "registered" && !w.iswc) {
      out.push(
        finding({
          workKey: w.workKey,
          registry: "mlc",
          ruleId: "iswc_missing_at_mlc",
          severity: "medium",
          title: `${w.title} has no ISWC linked at The MLC`,
          detail: "Without an ISWC, mechanical matching relies on title matching alone, which misses plays.",
          citation: mlc.citation ?? input.citationFor(w, "mlc"),
          deadline: null,
          estimatedLowUsd: null,
          estimatedHighUsd: null,
          estimateBasis: null,
        }),
      );
    }
  }
  return out;
}

/** Deadline cases first, then severity, stable within groups. */
export function deadlineFirst<T extends { deadline: string | null; severity?: string }>(items: T[]): T[] {
  const sev = (s?: string) => (s === "high" ? 0 : s === "medium" ? 1 : 2);
  return [...items].sort((a, b) => {
    const ad = a.deadline ? 0 : 1;
    const bd = b.deadline ? 0 : 1;
    if (ad !== bd) return ad - bd;
    if (a.deadline && b.deadline && a.deadline !== b.deadline) return a.deadline < b.deadline ? -1 : 1;
    return sev(a.severity) - sev(b.severity);
  });
}

/* ------------------------------------------------------------------ */
/* Operator assist queue (B): exact lookup tasks with deep links       */
/* ------------------------------------------------------------------ */

export interface LookupTask {
  workKey: string;
  title: string;
  registry: RegistryId;
  label: string;
  url: string;
  isrc: string | null;
}

const EXTRA_LINKS: Partial<Record<RegistryId, { label: string; url: string }>> = {
  afm_sag_aftra: { label: "AFM and SAG-AFTRA Fund unclaimed royalties", url: "https://www.afmsagaftrafund.org/" },
  ppl: { label: "PPL repertoire search", url: "https://www.ppluk.com/" },
  prs: { label: "PRS works search", url: "https://www.prsformusic.com/" },
};

export function buildLookupQueue(works: SpineWork[], pro: ProId): LookupTask[] {
  const tasks: LookupTask[] = [];
  const base = lookupLinks(pro);
  for (const w of works) {
    const checked = new Set(w.registrations.map((r) => r.registry));
    for (const link of base) {
      const registry = (link.place === "pro" ? (pro === "ascap" ? "ascap" : "bmi_songview") : link.place) as RegistryId;
      if (!checked.has(registry)) {
        tasks.push({ workKey: w.workKey, title: w.title, registry, label: link.label, url: link.url, isrc: w.isrc });
      }
    }
    for (const reg of ["afm_sag_aftra", "ppl", "prs"] as RegistryId[]) {
      if (!checked.has(reg) && EXTRA_LINKS[reg]) {
        tasks.push({ workKey: w.workKey, title: w.title, registry: reg, label: EXTRA_LINKS[reg]!.label, url: EXTRA_LINKS[reg]!.url, isrc: w.isrc });
      }
    }
  }
  return tasks;
}

/** Operator entered result becomes a cited finding only with source and date. */
export function operatorResultToRegistration(input: {
  workKey: string;
  registry: RegistryId;
  status: Registration["status"];
  source: string;
  lookupDate: string;
  url?: string;
}): Registration | null {
  if (!input.source.trim() || !input.lookupDate.trim()) return null;
  return {
    workKey: input.workKey,
    registry: input.registry,
    status: input.status,
    source: "operator",
    lookupDate: input.lookupDate,
    citation: { source: input.source, url: input.url, lookupDate: input.lookupDate },
    externalRef: null,
  };
}

/* ------------------------------------------------------------------ */
/* Filing drafts (B): approval gated only, never a filing              */
/* ------------------------------------------------------------------ */

export interface FilingDraft {
  action: "spine_filing_draft";
  payload: { workKey: string; registry: RegistryId; kind: "registration_prep" };
  summary: string;
}

/**
 * The ONLY filing shaped output of this module: a draft in agent_proposals
 * shape (migration 030 pattern). There is deliberately no function here
 * that submits, files, or posts anything to any registry.
 */
export function buildFilingDraft(work: SpineWork, registry: RegistryId): FilingDraft | null {
  if (registrationBlocked(work)) return null;
  return {
    action: "spine_filing_draft",
    payload: { workKey: work.workKey, registry, kind: "registration_prep" },
    summary: `Draft registration prep for ${work.title} at ${REGISTRY_NAMES[registry]}. Draft only, nothing is filed until you approve and submit it yourself or through a partner.`.slice(0, 300),
  };
}

/* ------------------------------------------------------------------ */
/* Roster rollup (C)                                                   */
/* ------------------------------------------------------------------ */

export interface RosterArtistInput {
  artistUserId: string;
  artistName: string;
  works: SpineWork[];
  findings: SpineFinding[];
}

export interface RosterArtistRollup {
  artistUserId: string;
  artistName: string;
  coveragePct: number;
  gapCount: number;
  deadlineCount: number;
  estimatedLowUsd: number | null;
  estimatedHighUsd: number | null;
  estimateBasis: string | null;
}

export interface RosterRollup {
  artists: RosterArtistRollup[];
  totalArtists: number;
  totalGaps: number;
  totalDeadlines: number;
  averageCoveragePct: number;
  estimatedLowUsd: number | null;
  estimatedHighUsd: number | null;
}

export function rosterRollup(inputs: RosterArtistInput[], nowIso?: string): RosterRollup {
  const now = nowIso ?? new Date().toISOString().slice(0, 10);
  const artists = inputs.map((a) => {
    const visible = a.findings.filter((f) => canBeArtistVisible(f));
    const gaps = visible.length;
    const deadlines = visible.filter((f) => f.deadline && f.deadline >= now).length;
    const lows = visible.map((f) => f.estimatedLowUsd).filter((n): n is number => n !== null);
    const highs = visible.map((f) => f.estimatedHighUsd).filter((n): n is number => n !== null);
    return {
      artistUserId: a.artistUserId,
      artistName: a.artistName,
      coveragePct: coveragePct(a.works),
      gapCount: gaps,
      deadlineCount: deadlines,
      estimatedLowUsd: lows.length ? lows.reduce((x, y) => x + y, 0) : null,
      estimatedHighUsd: highs.length ? highs.reduce((x, y) => x + y, 0) : null,
      estimateBasis: lows.length ? "Sum of cited finding ranges from the latest audit for this artist." : null,
    };
  });
  const lows = artists.map((a) => a.estimatedLowUsd).filter((n): n is number => n !== null);
  const highs = artists.map((a) => a.estimatedHighUsd).filter((n): n is number => n !== null);
  return {
    artists,
    totalArtists: artists.length,
    totalGaps: artists.reduce((a, x) => a + x.gapCount, 0),
    totalDeadlines: artists.reduce((a, x) => a + x.deadlineCount, 0),
    averageCoveragePct: artists.length
      ? Math.round(artists.reduce((a, x) => a + x.coveragePct, 0) / artists.length)
      : 0,
    estimatedLowUsd: lows.length ? lows.reduce((a, b) => a + b, 0) : null,
    estimatedHighUsd: highs.length ? highs.reduce((a, b) => a + b, 0) : null,
  };
}

/* ------------------------------------------------------------------ */
/* Worth dashboard (D)                                                 */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Mission progress: distance to $20,000 a year (MISSION-AND-FOCUS)    */
/* ------------------------------------------------------------------ */

/** The mission target: $20,000 a year or more from music, per artist. */
export const MISSION_TARGET_ANNUAL_USD = 20000;

/**
 * Sourced cohort anchors (Spotify Loud & Clear 2025, via the mission
 * doc). Deliberately NO $20K cohort count here: that figure is not
 * sourced yet and must never be printed until it is.
 */
export const MISSION_ANCHORS = {
  source: "Spotify Loud and Clear 2025",
  artistsAt10kPlus: 81000,
  artistsAt100kPlus: 13800,
  artistsAt1mPlus: 1500,
} as const;

export interface ClosingAction {
  id: "unclaimed_royalties" | "registration_gaps" | "unsigned_splits";
  label: string;
  detail: string;
}

export interface Progress20k {
  targetUsd: number;
  /** Trailing 12 month music income from royalty ledger rows only. Null means not enough data, never an estimate dressed as income. */
  annualIncomeUsd: number | null;
  incomeBasis: string | null;
  distanceUsd: number | null;
  pct: number | null;
  reached: boolean;
  closingActions: ClosingAction[];
}

export interface WorthView {
  coveragePct: number;
  workCount: number;
  estimatedLowUsd: number | null;
  estimatedHighUsd: number | null;
  estimateBasis: string | null;
  deadlines: SpineFinding[];
  catalogEstimatedUsd: number;
  catalogUnclaimedUsd: number;
  catalogSourceLabel: string;
  catalogRefreshDate: string | null;
  nextAction: string;
  progress: Progress20k;
}

export function buildProgress20k(input: {
  works: SpineWork[];
  findings: SpineFinding[];
  dspUnclaimedUsd: number;
  ledgerAnnualUsd?: number | null;
  ledgerBasis?: string | null;
}): Progress20k {
  const income = input.ledgerAnnualUsd ?? null;
  const actions: ClosingAction[] = [];
  const gapFindings = input.findings.filter(
    (f) => f.ruleId === "present_one_absent_another" || f.ruleId === "iswc_missing_at_mlc",
  );
  const unclaimedLow = input.findings
    .map((f) => f.estimatedLowUsd)
    .filter((n): n is number => n !== null)
    .reduce((a, b) => a + b, 0);
  if (unclaimedLow > 0 || input.dspUnclaimedUsd > 0) {
    const parts: string[] = [];
    if (unclaimedLow > 0) parts.push(`cited audit findings start at $${Math.round(unclaimedLow)}`);
    if (input.dspUnclaimedUsd > 0) parts.push(`$${Math.round(input.dspUnclaimedUsd)} unclaimed in distributor sync data`);
    actions.push({
      id: "unclaimed_royalties",
      label: "Claim unclaimed royalties",
      detail: parts.join("; ") + ".",
    });
  }
  if (gapFindings.length > 0 || coveragePct(input.works) < 100) {
    actions.push({
      id: "registration_gaps",
      label: "Close registration gaps",
      detail:
        gapFindings.length > 0
          ? `${gapFindings.length} cited registration gap${gapFindings.length === 1 ? "" : "s"} from your latest audit.`
          : "Some collection routes are not fully registered yet. Run the coverage audit to cite each one.",
    });
  }
  const unsigned = input.works.filter((w) => w.contributors.length > 0 && !w.splitsSigned);
  const badTotals = input.works.filter(
    (w) => w.contributors.length > 0 && w.publishingTotal > 0 && Math.abs(w.publishingTotal - 100) > 0.01,
  );
  if (unsigned.length > 0 || badTotals.length > 0) {
    actions.push({
      id: "unsigned_splits",
      label: "Sign and fix split sheets",
      detail: `${unsigned.length + badTotals.length} work${unsigned.length + badTotals.length === 1 ? "" : "s"} blocked by unsigned splits or totals that are not 100. Registrations cannot proceed until these are signed.`,
    });
  }
  return {
    targetUsd: MISSION_TARGET_ANNUAL_USD,
    annualIncomeUsd: income,
    incomeBasis: income !== null ? (input.ledgerBasis ?? "Royalty ledger rows, trailing 12 months.") : null,
    distanceUsd: income !== null ? Math.max(0, MISSION_TARGET_ANNUAL_USD - income) : null,
    pct: income !== null ? Math.min(100, Math.round((income / MISSION_TARGET_ANNUAL_USD) * 100)) : null,
    reached: income !== null && income >= MISSION_TARGET_ANNUAL_USD,
    closingActions: actions,
  };
}

export function buildWorthView(input: {
  works: SpineWork[];
  findings: SpineFinding[];
  dsp: SpineDspRow[];
  ledgerAnnualUsd?: number | null;
  ledgerBasis?: string | null;
}): WorthView {
  const visible = deadlineFirst(input.findings.filter((f) => canBeArtistVisible(f)));
  const lows = visible.map((f) => f.estimatedLowUsd).filter((n): n is number => n !== null);
  const highs = visible.map((f) => f.estimatedHighUsd).filter((n): n is number => n !== null);
  const est = input.dsp.reduce((a, r) => a + num(r.estimated_royalties), 0);
  const unc = input.dsp.reduce((a, r) => a + num(r.unclaimed_royalties), 0);
  const refresh = input.dsp.map((r) => r.last_synced_at).filter(Boolean).sort().pop() ?? null;
  const deadlines = visible.filter((f) => f.deadline).slice(0, 5);
  let nextAction = "Run your royalty coverage audit to see where your catalog stands.";
  if (input.works.some((w) => registrationBlocked(w))) {
    nextAction = "Fix a split sheet that does not total 100 or is not signed yet. It blocks registration.";
  } else if (deadlines.length > 0) {
    nextAction = `Work the deadline case first: ${deadlines[0].title}.`;
  } else if (visible.length > 0) {
    nextAction = `Review your top finding: ${visible[0].title}.`;
  }
  return {
    coveragePct: coveragePct(input.works),
    workCount: input.works.length,
    estimatedLowUsd: lows.length ? lows.reduce((a, b) => a + b, 0) : null,
    estimatedHighUsd: highs.length ? highs.reduce((a, b) => a + b, 0) : null,
    estimateBasis: lows.length ? "Range from cited audit findings only. Estimates, not a promise of payment." : null,
    deadlines,
    catalogEstimatedUsd: Math.round(est * 100) / 100,
    catalogUnclaimedUsd: Math.round(unc * 100) / 100,
    catalogSourceLabel: input.dsp.length ? "Distributor DSP sync estimates (catalog_dsp_sync)" : "No DSP sync data yet",
    catalogRefreshDate: refresh,
    nextAction,
    progress: buildProgress20k({
      works: input.works,
      findings: visible,
      dspUnclaimedUsd: Math.round(unc * 100) / 100,
      ledgerAnnualUsd: input.ledgerAnnualUsd ?? null,
      ledgerBasis: input.ledgerBasis ?? null,
    }),
  };
}

/* ------------------------------------------------------------------ */
/* Subtype module ordering (D): emphasis, not separate builds          */
/* ------------------------------------------------------------------ */

export const WORTH_MODULES = ["coverage", "unclaimed", "deadlines", "catalog", "credits"] as const;
export type WorthModule = (typeof WORTH_MODULES)[number];

const SUBTYPE_ORDER: Partial<Record<MusicSubtype, WorthModule[]>> = {
  dj: ["deadlines", "catalog", "coverage", "unclaimed", "credits"],
  producer: ["credits", "unclaimed", "coverage", "catalog", "deadlines"],
  performing_artist: ["catalog", "coverage", "deadlines", "unclaimed", "credits"],
  session_artist: ["credits", "coverage", "unclaimed", "deadlines", "catalog"],
  songwriter: ["coverage", "unclaimed", "deadlines", "credits", "catalog"],
  recording_artist: ["coverage", "unclaimed", "catalog", "deadlines", "credits"],
};

export const SUBTYPE_MODULE_LABELS: Partial<Record<MusicSubtype, Partial<Record<WorthModule, string>>>> = {
  dj: { catalog: "Recorded sets and catalog", deadlines: "Booking and registration deadlines" },
  producer: { credits: "Client and placement credits", catalog: "Beat and placement catalog" },
  performing_artist: { catalog: "Live catalog and press proof" },
  session_artist: { credits: "Session credits and hireability", coverage: "Fund and recording coverage" },
};

export function moduleOrderForSubtypes(subtypes: string[]): WorthModule[] {
  for (const s of subtypes) {
    const order = SUBTYPE_ORDER[s as MusicSubtype];
    if (order) return order;
  }
  return [...WORTH_MODULES];
}

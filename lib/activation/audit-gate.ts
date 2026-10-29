/**
 * "Get paid" audit gate (WS3, QA finding F3): the Royalty Health Check as an
 * in-app activation surface. Reuses the existing self-check logic in
 * lib/royalty-check/check.ts (do not fork it): the artist's own answers
 * produce the free preview, and the full audit detail plus export is the
 * paid gate moment, shown at the exact moment the preview lands.
 *
 * Erin enhancement (2026-10-23): the audit is reshaped to Erin Mitten's
 * royalty-coverage-audit structure:
 *   1. Confirm artist identity.
 *   2. Rebuild the catalog from works the artist enters themselves.
 *   3. Check each collection route: ASCAP, BMI (via Songview), The MLC,
 *      SoundExchange, the AFM & SAG-AFTRA Fund, PPL and PRS. Each route is
 *      a checklist item whose status comes from the artist's own answers
 *      (registered, not registered, or not sure).
 *   4. Cross-registry mismatch checks, all self-reported: writer names that
 *      differ across registries, share splits that do not sum to 100, and
 *      missing ID codes such as ISWC and ISRC.
 *   5. Report output ordered deadline cases first. SoundExchange and PRO
 *      retroactivity windows are time-limited, so those routes are flagged
 *      time sensitive in copy. No specific deadline dates or windows are
 *      stated, because none were supplied.
 *
 * Free vs paid, per Erin: the FREE preview is the gap scan (which routes
 * are missing or unsure, plus the mismatch flags) and a dollar estimate
 * ONLY when it can be computed from numbers the artist entered themselves
 * (their plays and their own per play rate). With no defensible inputs the
 * preview says an estimate needs their catalog numbers and shows no figure.
 * The PAID gate is the filings and recovery plan (an ordered action plan,
 * deadline cases first) plus the existing plain-text export.
 *
 * Honest by construction: every status derives from answers the artist
 * typed in this session (or "not checked yet"). No live registry lookups
 * are claimed or run: these are self-reported checks until registry
 * connectors exist. No money figures are invented, and nothing here files
 * anything for anyone.
 *
 * Pure and client-safe; unit-tested in tests/ws3-payment-triggers.test.ts
 * and tests/ws3-erin-audit.test.ts.
 */
import {
  parseSongs,
  selfCheck,
  type ProId,
  type SplitsId,
  type StreamResult,
  type YesNoUnsure,
} from "@/lib/royalty-check/check";
import { tierAtLeast, type Tier } from "@/lib/tiers";
import { checkRegistrationGate, type RegistrationGateResult, type SplitSignerState } from "@/lib/contracts/policy";

export const AUDIT_STORAGE_KEY = "ap-royalty-audit-v1";

/* ------------------------------------------------------------------ */
/* Audit steps (Erin structure)                                        */
/* ------------------------------------------------------------------ */

export const AUDIT_STEPS = [
  { id: "identity", order: 1, title: "Confirm artist identity", detail: "The legal and writer names your registrations sit under." },
  { id: "catalog", order: 2, title: "Rebuild your catalog", detail: "Your works list, built only from songs you enter yourself." },
  { id: "routes", order: 3, title: "Check each collection route", detail: "Seven collection routes, each checked from your own answers." },
  { id: "mismatches", order: 4, title: "Cross-registry mismatch checks", detail: "Self-reported checks for name, split and ID code mismatches." },
  { id: "report", order: 5, title: "Report, deadline cases first", detail: "The gap scan is free. The recovery plan and export are the paid gate." },
] as const;

export type AuditStepId = (typeof AUDIT_STEPS)[number]["id"];

/* ------------------------------------------------------------------ */
/* Collection routes (Erin structure, step 3)                          */
/* ------------------------------------------------------------------ */

export type RegistrationStatus = "registered" | "not_registered" | "unsure";
export type RouteAnswer = RegistrationStatus | "";

export const ROUTE_STATUS_OPTIONS: readonly { id: RegistrationStatus; label: string }[] = [
  { id: "registered", label: "Registered" },
  { id: "not_registered", label: "Not registered" },
  { id: "unsure", label: "Not sure" },
];

export interface CollectionRoute {
  id: string;
  name: string;
  pays: string;
  /** SoundExchange and PRO retroactivity windows are time-limited. */
  timeSensitive: boolean;
  timeNote: string;
}

export const COLLECTION_ROUTES: readonly CollectionRoute[] = [
  {
    id: "ascap",
    name: "ASCAP",
    pays: "Songwriting performance royalties if ASCAP is your PRO.",
    timeSensitive: true,
    timeNote: "Time sensitive: PRO retroactivity windows are limited, so older plays can fall outside what a PRO will pay back.",
  },
  {
    id: "bmi_songview",
    name: "BMI (via Songview)",
    pays: "Songwriting performance royalties if BMI is your PRO, checked through Songview.",
    timeSensitive: true,
    timeNote: "Time sensitive: PRO retroactivity windows are limited, so older plays can fall outside what a PRO will pay back.",
  },
  {
    id: "mlc",
    name: "The MLC",
    pays: "US streaming mechanical royalties on the composition side.",
    timeSensitive: false,
    timeNote: "",
  },
  {
    id: "soundexchange",
    name: "SoundExchange",
    pays: "Digital radio royalties for your recordings on non-interactive services.",
    timeSensitive: true,
    timeNote: "Time sensitive: SoundExchange retroactivity is limited, so unregistered recordings can lose older royalties for good.",
  },
  {
    id: "afm_sag_aftra",
    name: "AFM & SAG-AFTRA Fund",
    pays: "Fund distributions for covered recordings and performances.",
    timeSensitive: false,
    timeNote: "",
  },
  {
    id: "ppl",
    name: "PPL",
    pays: "UK neighbouring rights royalties for recordings played in public or broadcast.",
    timeSensitive: false,
    timeNote: "",
  },
  {
    id: "prs",
    name: "PRS",
    pays: "UK performance royalties on the songwriting side.",
    timeSensitive: false,
    timeNote: "",
  },
];

export type CollectionRouteId = (typeof COLLECTION_ROUTES)[number]["id"];

export type RouteCheckStatus = RegistrationStatus | "unchecked";

export interface RouteCheck extends CollectionRoute {
  status: RouteCheckStatus;
  /** True when the route is missing (not registered) and needs a filing. */
  gap: boolean;
}

/* ------------------------------------------------------------------ */
/* Answers                                                             */
/* ------------------------------------------------------------------ */

export interface CatalogWork {
  title: string;
  writers: string[];
  /** Writer share percentages for this work, as entered by the artist. */
  shares: number[];
  isrc: string;
  iswc: string;
}

export interface AuditAnswers {
  pro: ProId | "";
  mlc: YesNoUnsure | "";
  soundexchange: YesNoUnsure | "";
  /** Are your songs registered as works with your PRO? The works-registered basic. */
  worksRegistered: YesNoUnsure | "";
  splits: SplitsId | "";
  /* Erin enhancement fields. All optional so saved v1 answers and the
     original five-answer flow keep working unchanged. */
  /** Step 1: the legal name registrations sit under, as typed by the artist. */
  legalName?: string;
  identityConfirmed?: YesNoUnsure | "";
  /** Step 2: structured catalog entries the artist entered themselves. */
  catalogWorks?: CatalogWork[];
  /** Step 2: raw catalog text, one song per line (Title | co-writers | ISRC). */
  catalogText?: string;
  /** Step 3: routes with no legacy field. ASCAP and BMI derive from `pro`
     unless an explicit route answer is given here. */
  routeAscap?: RouteAnswer;
  routeBmi?: RouteAnswer;
  afmSagAftra?: RouteAnswer;
  ppl?: RouteAnswer;
  prs?: RouteAnswer;
  /** Step 4: does your writer name appear differently across registries? */
  writerNamesDiffer?: YesNoUnsure | "";
  /** Step 4: the different writer name spellings, as raw text or a list. */
  writerNamesText?: string;
  writerNameVariants?: string[];
  /** Step 4: share percentages for a co-write, as a list or raw text. */
  splitShares?: number[];
  splitSharesText?: string;
  /** Step 4: are any songs missing ISWC or ISRC codes, to your knowledge? */
  idCodesMissing?: YesNoUnsure | "";
  /** Estimate inputs, both entered by the artist. An estimate is only
     computed when both are present; see buildAuditEstimate. */
  estimatePlays?: number | null;
  estimateRatePerPlayUsd?: number | null;
}

export const EMPTY_AUDIT_ANSWERS: AuditAnswers = {
  pro: "",
  mlc: "",
  soundexchange: "",
  worksRegistered: "",
  splits: "",
  legalName: "",
  identityConfirmed: "",
  catalogWorks: [],
  catalogText: "",
  routeAscap: "",
  routeBmi: "",
  afmSagAftra: "",
  ppl: "",
  prs: "",
  writerNamesDiffer: "",
  writerNamesText: "",
  writerNameVariants: [],
  splitShares: [],
  splitSharesText: "",
  idCodesMissing: "",
  estimatePlays: null,
  estimateRatePerPlayUsd: null,
};

const AUDIT_FIELDS = ["pro", "mlc", "soundexchange", "worksRegistered", "splits"] as const;

export function answeredCount(a: AuditAnswers): number {
  return AUDIT_FIELDS.filter((f) => a[f] !== "").length;
}

export function isAuditComplete(a: AuditAnswers): boolean {
  return answeredCount(a) === AUDIT_FIELDS.length;
}

/* ---------------------------- sanitizing --------------------------- */

function pickFrom<T extends string>(v: unknown, allowed: readonly T[]): T | "" {
  return typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : "";
}

function cleanStr(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function cleanNumList(v: unknown, maxItems: number): number[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 1000)
    .slice(0, maxItems);
}

function cleanStrList(v: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((s): s is string => typeof s === "string")
    .map((s) => s.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function cleanEstimateNum(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function sanitizeCatalogWorks(raw: unknown): CatalogWork[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((w): w is Record<string, unknown> => !!w && typeof w === "object")
    .map((w) => ({
      title: cleanStr(w.title, 160),
      writers: cleanStrList(w.writers, 20, 120),
      shares: cleanNumList(w.shares, 20),
      isrc: cleanStr(w.isrc, 32),
      iswc: cleanStr(w.iswc, 32),
    }))
    .filter((w) => w.title)
    .slice(0, 50);
}

export function sanitizeAuditAnswers(raw: unknown): AuditAnswers {
  if (!raw || typeof raw !== "object") return { ...EMPTY_AUDIT_ANSWERS };
  const o = raw as Record<string, unknown>;
  const pick = <T extends string>(v: unknown, allowed: readonly T[]): T | "" => pickFrom(v, allowed);
  return {
    pro: pick(o.pro, ["none", "ascap", "bmi", "sesac", "gmr", "other", "unsure"]),
    mlc: pick(o.mlc, ["yes", "no", "unsure"]),
    soundexchange: pick(o.soundexchange, ["yes", "no", "unsure"]),
    worksRegistered: pick(o.worksRegistered, ["yes", "no", "unsure"]),
    splits: pick(o.splits, ["all", "some", "none", "solo"]),
    legalName: cleanStr(o.legalName, 120),
    identityConfirmed: pick<YesNoUnsure>(o.identityConfirmed, ["yes", "no", "unsure"]),
    catalogWorks: sanitizeCatalogWorks(o.catalogWorks),
    catalogText: typeof o.catalogText === "string" ? o.catalogText.slice(0, 20000) : "",
    routeAscap: pick<RegistrationStatus>(o.routeAscap, ["registered", "not_registered", "unsure"]),
    routeBmi: pick<RegistrationStatus>(o.routeBmi, ["registered", "not_registered", "unsure"]),
    afmSagAftra: pick<RegistrationStatus>(o.afmSagAftra, ["registered", "not_registered", "unsure"]),
    ppl: pick<RegistrationStatus>(o.ppl, ["registered", "not_registered", "unsure"]),
    prs: pick<RegistrationStatus>(o.prs, ["registered", "not_registered", "unsure"]),
    writerNamesDiffer: pick<YesNoUnsure>(o.writerNamesDiffer, ["yes", "no", "unsure"]),
    writerNamesText: cleanStr(o.writerNamesText, 500),
    writerNameVariants: cleanStrList(o.writerNameVariants, 10, 120),
    splitShares: cleanNumList(o.splitShares, 20),
    splitSharesText: cleanStr(o.splitSharesText, 200),
    idCodesMissing: pick<YesNoUnsure>(o.idCodesMissing, ["yes", "no", "unsure"]),
    estimatePlays: cleanEstimateNum(o.estimatePlays),
    estimateRatePerPlayUsd: cleanEstimateNum(o.estimateRatePerPlayUsd),
  };
}

export function loadAuditAnswers(storage: Pick<Storage, "getItem"> | null | undefined): AuditAnswers {
  try {
    const raw = storage?.getItem(AUDIT_STORAGE_KEY);
    return raw ? sanitizeAuditAnswers(JSON.parse(raw)) : { ...EMPTY_AUDIT_ANSWERS };
  } catch {
    return { ...EMPTY_AUDIT_ANSWERS };
  }
}

export function saveAuditAnswers(storage: Pick<Storage, "setItem"> | null | undefined, a: AuditAnswers): void {
  try {
    storage?.setItem(AUDIT_STORAGE_KEY, JSON.stringify(sanitizeAuditAnswers(a)));
  } catch {
    /* private mode: answers live for this session only */
  }
}

/* ------------------------------------------------------------------ */
/* Step 1 and 2: identity and catalog                                  */
/* ------------------------------------------------------------------ */

export interface IdentityCheck {
  legalName: string;
  status: "ok" | "at_risk" | "unknown" | "unchecked";
  finding: string;
}

export function buildIdentityCheck(a: AuditAnswers): IdentityCheck {
  const legalName = (a.legalName ?? "").trim();
  if (a.identityConfirmed === "yes" && legalName) {
    return { legalName, status: "ok", finding: "You confirmed the legal name your registrations sit under." };
  }
  if (a.identityConfirmed === "yes") {
    return { legalName, status: "unknown", finding: "You confirmed your identity but did not enter the legal name registrations use." };
  }
  if (a.identityConfirmed === "no") {
    return { legalName, status: "at_risk", finding: "You told us the name on your registrations is not confirmed. Registries pay the name on file, so settle this first." };
  }
  if (a.identityConfirmed === "unsure") {
    return { legalName, status: "unknown", finding: "You are not sure the name on your registrations is right." };
  }
  return { legalName, status: "unchecked", finding: "Not answered yet." };
}

/** The artist's catalog: structured entries first, else their catalog text. */
export function effectiveCatalogWorks(a: AuditAnswers): CatalogWork[] {
  const structured = sanitizeCatalogWorks(a.catalogWorks);
  if (structured.length > 0) return structured;
  const text = (a.catalogText ?? "").trim();
  if (!text) return [];
  return parseSongs(text).map((s) => ({
    title: s.title,
    writers: s.cowriters ? s.cowriters.split(/\s*,\s*/).filter(Boolean) : [],
    shares: [],
    isrc: s.isrc,
    iswc: "",
  }));
}

export interface CatalogCheck {
  workCount: number;
  titles: string[];
  status: "ok" | "unchecked";
  finding: string;
}

export function buildCatalogCheck(a: AuditAnswers): CatalogCheck {
  const works = effectiveCatalogWorks(a);
  return {
    workCount: works.length,
    titles: works.map((w) => w.title),
    status: works.length > 0 ? "ok" : "unchecked",
    finding:
      works.length > 0
        ? `Your catalog has ${works.length} work${works.length === 1 ? "" : "s"} from your own entries.`
        : "No songs entered yet. Add your songs so the route and mismatch checks have a catalog to work from.",
  };
}

/* ------------------------------------------------------------------ */
/* Step 3: route checks                                                */
/* ------------------------------------------------------------------ */

function yesNoToRoute(v: YesNoUnsure | "" | undefined): RouteAnswer {
  return v === "yes" ? "registered" : v === "no" ? "not_registered" : v === "unsure" ? "unsure" : "";
}

function routeStatusFor(routeId: string, a: AuditAnswers): RouteCheckStatus {
  let answer: RouteAnswer = "";
  switch (routeId) {
    case "ascap":
      answer = a.routeAscap || (a.pro === "ascap" ? "registered" : a.pro === "unsure" ? "unsure" : "");
      break;
    case "bmi_songview":
      answer = a.routeBmi || (a.pro === "bmi" ? "registered" : a.pro === "unsure" ? "unsure" : "");
      break;
    case "mlc":
      answer = yesNoToRoute(a.mlc);
      break;
    case "soundexchange":
      answer = yesNoToRoute(a.soundexchange);
      break;
    case "afm_sag_aftra":
      answer = a.afmSagAftra || "";
      break;
    case "ppl":
      answer = a.ppl || "";
      break;
    case "prs":
      answer = a.prs || "";
      break;
  }
  return answer === "" ? "unchecked" : answer;
}

/** All seven collection routes, in canonical order, from the artist's answers. */
export function buildCoverageRoutes(a: AuditAnswers): RouteCheck[] {
  return COLLECTION_ROUTES.map((r) => {
    const status = routeStatusFor(r.id, a);
    return { ...r, status, gap: status === "not_registered" };
  });
}

/** Deadline cases first: time sensitive routes ahead of the rest, stable within each group. */
export function deadlineFirst<T extends { timeSensitive: boolean }>(items: readonly T[]): T[] {
  return [...items.filter((i) => i.timeSensitive), ...items.filter((i) => !i.timeSensitive)];
}

/* ------------------------------------------------------------------ */
/* Step 4: cross-registry mismatch checks (self-reported)              */
/* ------------------------------------------------------------------ */

export type MismatchStatus = "flagged" | "clear" | "unchecked";

export interface MismatchCheck {
  id: "writer_names" | "split_sum" | "id_codes";
  title: string;
  status: MismatchStatus;
  finding: string;
  fix: string;
}

function parseShareText(text: string | undefined): number[] {
  if (!text) return [];
  return text
    .split(/[,\s]+/)
    .map((p) => Number(p.replace(/%$/, "")))
    .filter((n) => Number.isFinite(n) && n >= 0 && n <= 1000);
}

function formatShares(shares: number[]): string {
  return shares.map((n) => (Number.isInteger(n) ? String(n) : n.toFixed(2))).join(" + ");
}

function formatSum(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}

export function buildMismatchChecks(a: AuditAnswers): MismatchCheck[] {
  const checks: MismatchCheck[] = [];

  /* Writer names differing across registries */
  const variants = [
    ...cleanStrList(a.writerNameVariants, 10, 120),
    ...((a.writerNamesText ?? "").split(/\s*,\s*/).map((s) => s.trim()).filter(Boolean) as string[]),
  ];
  const seenVariants = new Set<string>();
  const distinctVariants: string[] = [];
  for (const v of variants) {
    const key = v.toLowerCase();
    if (seenVariants.has(key)) continue;
    seenVariants.add(key);
    distinctVariants.push(v);
  }
  if (a.writerNamesDiffer === "yes" || distinctVariants.length > 1) {
    checks.push({
      id: "writer_names",
      title: "Writer names match across registries",
      status: "flagged",
      finding:
        distinctVariants.length > 1
          ? `Your writer name shows up in more than one spelling: ${distinctVariants.join(", ")}. Registries treat different spellings as different writers until they are linked.`
          : "You told us your writer name appears differently across registries. Registries treat different spellings as different writers until they are linked.",
      fix: "Pick one writer name spelling, then update or link it at every registry where a different spelling appears.",
    });
  } else if (a.writerNamesDiffer === "no") {
    checks.push({
      id: "writer_names",
      title: "Writer names match across registries",
      status: "clear",
      finding: "You told us your writer name is the same across registries.",
      fix: "",
    });
  } else {
    checks.push({
      id: "writer_names",
      title: "Writer names match across registries",
      status: "unchecked",
      finding:
        a.writerNamesDiffer === "unsure"
          ? "You are not sure your writer name matches across registries. This is a self-reported check: compare the spelling on your PRO, MLC and SoundExchange accounts."
          : "Not checked yet. This is a self-reported check: compare the writer name spelling on each registry account you hold.",
      fix: "Compare the exact writer name on each account and note any spelling that differs.",
    });
  }

  /* Share splits summing to 100 */
  const shareSets: { label: string; shares: number[] }[] = [];
  for (const w of effectiveCatalogWorks(a)) {
    if (w.shares.length > 0) shareSets.push({ label: w.title, shares: w.shares });
  }
  const enteredShares = (a.splitShares && a.splitShares.length > 0 ? a.splitShares : parseShareText(a.splitSharesText)) ?? [];
  if (enteredShares.length > 0) shareSets.push({ label: "the co-write you entered shares for", shares: enteredShares });
  const badSet = shareSets.find((s) => Math.abs(s.shares.reduce((x, y) => x + y, 0) - 100) > 0.01);
  if (badSet) {
    const sum = badSet.shares.reduce((x, y) => x + y, 0);
    checks.push({
      id: "split_sum",
      title: "Share splits sum to 100",
      status: "flagged",
      finding: `The shares for ${badSet.label} add up to ${formatSum(sum)}, not 100 (${formatShares(badSet.shares)}). Registries can hold or misdirect a work whose shares do not sum to 100.`,
      fix: "Agree the corrected shares with every co-writer, sign an updated split sheet, then update the registration.",
    });
  } else if (shareSets.length > 0) {
    checks.push({
      id: "split_sum",
      title: "Share splits sum to 100",
      status: "clear",
      finding: "Every set of shares you entered adds up to 100.",
      fix: "",
    });
  } else if (a.splits === "solo") {
    checks.push({
      id: "split_sum",
      title: "Share splits sum to 100",
      status: "clear",
      finding: "You write alone, so there are no co-writer shares to sum.",
      fix: "",
    });
  } else {
    checks.push({
      id: "split_sum",
      title: "Share splits sum to 100",
      status: "unchecked",
      finding: "No share percentages entered yet, so this check cannot run. Enter the shares for a co-write and the check does the adding from your numbers.",
      fix: "Enter each writer's share for a co-written song, exactly as your split sheet shows them.",
    });
  }

  /* Missing ID codes (ISWC / ISRC) */
  const works = effectiveCatalogWorks(a);
  const missingIsrc = works.filter((w) => !w.isrc);
  const structured = sanitizeCatalogWorks(a.catalogWorks);
  const missingIswc = structured.filter((w) => !w.iswc);
  if (works.length > 0 && (missingIsrc.length > 0 || missingIswc.length > 0)) {
    const parts: string[] = [];
    if (missingIsrc.length > 0) parts.push(`${missingIsrc.length} of your entered works ha${missingIsrc.length === 1 ? "s" : "ve"} no ISRC`);
    if (missingIswc.length > 0) parts.push(`${missingIswc.length} of your structured works ha${missingIswc.length === 1 ? "s" : "ve"} no ISWC`);
    checks.push({
      id: "id_codes",
      title: "ID codes present (ISWC and ISRC)",
      status: "flagged",
      finding: `${parts.join(" and ")}. Works and recordings are matched across registries by these codes, so a missing code can strand royalties.`,
      fix: "Get the ISRC from your distributor release details and the ISWC from your PRO work registration, then add both to your catalog.",
    });
  } else if (a.idCodesMissing === "yes") {
    checks.push({
      id: "id_codes",
      title: "ID codes present (ISWC and ISRC)",
      status: "flagged",
      finding: "You told us some songs are missing ISWC or ISRC codes. Works and recordings are matched across registries by these codes.",
      fix: "Get the ISRC from your distributor release details and the ISWC from your PRO work registration, then add both to your catalog.",
    });
  } else if (works.length > 0 || a.idCodesMissing === "no") {
    checks.push({
      id: "id_codes",
      title: "ID codes present (ISWC and ISRC)",
      status: "clear",
      finding: works.length > 0 ? "Every entered work has the ID codes you supplied for it." : "You told us no songs are missing ISWC or ISRC codes.",
      fix: "",
    });
  } else {
    checks.push({
      id: "id_codes",
      title: "ID codes present (ISWC and ISRC)",
      status: "unchecked",
      finding: "Not checked yet. Add songs with their ISRC codes, or answer whether any songs are missing ID codes.",
      fix: "Check one release in your distributor account for its ISRC and one work in your PRO account for its ISWC.",
    });
  }

  return checks;
}

/* ------------------------------------------------------------------ */
/* Estimate: only from numbers the artist entered                      */
/* ------------------------------------------------------------------ */

export interface AuditEstimate {
  /** Null unless both inputs the artist entered are present and positive. */
  amountUsd: number | null;
  plays: number | null;
  ratePerPlayUsd: number | null;
  workCount: number;
  /** The only estimate text the free preview may show. When amountUsd is
     null this contains no dollar figure at all. */
  text: string;
}

export function buildAuditEstimate(a: AuditAnswers): AuditEstimate {
  const plays = cleanEstimateNum(a.estimatePlays);
  const rate = cleanEstimateNum(a.estimateRatePerPlayUsd);
  const workCount = effectiveCatalogWorks(a).length;
  if (plays !== null && rate !== null && plays > 0 && rate > 0) {
    const amountUsd = Math.round(plays * rate * 100) / 100;
    const amountText = `$${amountUsd.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
    return {
      amountUsd,
      plays,
      ratePerPlayUsd: rate,
      workCount,
      text: `About ${amountText}, worked out only from numbers you entered: ${plays.toLocaleString("en-US")} plays at your rate of ${rate} per play. It is a rough guide from your inputs, not a promise of what any registry will pay.`,
    };
  }
  return {
    amountUsd: null,
    plays,
    ratePerPlayUsd: rate,
    workCount,
    text: "An estimate needs your catalog numbers. Add your plays and the per play rate from your own distributor or PRO statement, and the preview will do the math from those numbers only. No figure is shown until then, because inventing one would help nobody.",
  };
}

/* ------------------------------------------------------------------ */
/* Works result (original WS3 surface, kept intact)                    */
/* ------------------------------------------------------------------ */

export interface WorksResult {
  status: "ok" | "at_risk" | "unknown" | "unchecked";
  finding: string;
  fix: string;
}

function worksResult(a: AuditAnswers): WorksResult {
  if (a.worksRegistered === "") {
    return { status: "unchecked", finding: "Not answered yet.", fix: "" };
  }
  if (a.pro === "none") {
    return {
      status: "at_risk",
      finding: "Works cannot be registered until you have joined a PRO as a writer.",
      fix: "Join a PRO first, then register every song as a work.",
    };
  }
  switch (a.worksRegistered) {
    case "yes":
      return { status: "ok", finding: "You told us your songs are registered as works with your PRO.", fix: "" };
    case "no":
      return {
        status: "at_risk",
        finding: "Songs that were never registered as works do not collect performance royalties.",
        fix: "Register every song as a work in your PRO account, with every co-writer and their share.",
      };
    default:
      return {
        status: "unknown",
        finding: "You are not sure your songs are registered as works.",
        fix: "Check each song title against the work list in your own PRO account. Until registry connectors exist, this stays a check you run in your account, not a lookup we run for you.",
      };
  }
}

/* ------------------------------------------------------------------ */
/* Free preview: the gap scan                                          */
/* ------------------------------------------------------------------ */

export interface AuditPreview {
  /** One row per money stream, free for everyone. Status only, no fix detail. */
  streams: StreamResult[];
  works: WorksResult;
  answered: number;
  total: number;
  complete: boolean;
  atRisk: number;
  unknown: number;
  /* Erin enhancement, all free as part of the gap scan. */
  identity: IdentityCheck;
  catalog: CatalogCheck;
  routes: RouteCheck[];
  mismatches: MismatchCheck[];
  estimate: AuditEstimate;
  routeGaps: number;
  routesNeedingCheck: number;
  mismatchesFlagged: number;
}

/**
 * The free preview. Built only from the artist's answers via the shared
 * selfCheck; unanswered questions read as "unchecked" in the UI copy, never
 * as a guessed status. Partial answers still preview the answered streams.
 */
export function buildAuditPreview(a: AuditAnswers): AuditPreview {
  const streams = selfCheck({
    pro: a.pro === "" ? "unsure" : a.pro,
    mlc: a.mlc === "" ? "unsure" : a.mlc,
    soundexchange: a.soundexchange === "" ? "unsure" : a.soundexchange,
    distributor: "",
    splits: a.splits === "" ? "some" : a.splits,
    publisher: "",
  }).filter((s) => s.id === "pro" || s.id === "mlc" || s.id === "soundexchange");
  const works = worksResult(a);
  const statuses = [
    ...(a.pro || a.mlc || a.soundexchange ? streams.map((s) => s.status) : []),
    works.status,
  ];
  const routes = buildCoverageRoutes(a);
  const mismatches = buildMismatchChecks(a);
  return {
    streams,
    works,
    answered: answeredCount(a),
    total: AUDIT_FIELDS.length,
    complete: isAuditComplete(a),
    atRisk: statuses.filter((s) => s === "at_risk").length,
    unknown: statuses.filter((s) => s === "unknown").length,
    identity: buildIdentityCheck(a),
    catalog: buildCatalogCheck(a),
    routes,
    mismatches,
    estimate: buildAuditEstimate(a),
    routeGaps: routes.filter((r) => r.gap).length,
    routesNeedingCheck: routes.filter((r) => r.status === "unsure" || r.status === "unchecked").length,
    mismatchesFlagged: mismatches.filter((m) => m.status === "flagged").length,
  };
}

const ROUTE_STATUS_WORD: Record<RouteCheckStatus, string> = {
  registered: "Registered",
  not_registered: "Not registered",
  unsure: "Not sure",
  unchecked: "Not answered yet",
};

/**
 * The free preview as plain text: the gap scan only. Route rows, mismatch
 * flags and the estimate text. It never carries a dollar figure unless
 * buildAuditEstimate computed one from the artist's own entered numbers.
 */
export function buildFreePreviewText(a: AuditAnswers, artistName = ""): string {
  const preview = buildAuditPreview(a);
  const lines: string[] = [];
  lines.push(`Royalty coverage gap scan${artistName ? ` for ${artistName}` : ""}`, "");
  lines.push(
    "These are self-reported checks built only from your answers. No live registry lookups were run, because registry connectors do not exist in this surface yet, and nothing was filed for you.",
    "",
  );
  lines.push("Collection routes");
  for (const r of preview.routes) {
    lines.push(`- ${r.name}: ${ROUTE_STATUS_WORD[r.status]}${r.timeSensitive ? " (time sensitive)" : ""}`);
  }
  lines.push("", "Mismatch checks");
  for (const m of preview.mismatches) {
    lines.push(`- ${m.title}: ${m.status === "flagged" ? "Flagged" : m.status === "clear" ? "Clear on your answers" : "Not checked yet"}. ${m.finding}`);
  }
  lines.push("", "Estimate", preview.estimate.text, "");
  lines.push("The filings and recovery plan, ordered deadline cases first, plus the full export, are part of the full audit.");
  return lines.join("\n");
}

/* ------------------------------------------------------------------ */
/* The paid gate                                                       */
/* ------------------------------------------------------------------ */

export type AuditAccess = "preview" | "full";

/** Free preview for every tier; full audit detail + export needs All-Access or above. */
export function auditAccessForTier(tier: Tier): AuditAccess {
  return tierAtLeast(tier, "all_access") ? "full" : "preview";
}

export function canExportAudit(tier: Tier, a: AuditAnswers): boolean {
  return auditAccessForTier(tier) === "full" && isAuditComplete(a);
}

/** The recovery plan is paid detail, on the same gate as the export. */
export function canViewRecoveryPlan(tier: Tier, a: AuditAnswers): boolean {
  return auditAccessForTier(tier) === "full" && isAuditComplete(a);
}

/* ------------------------------------------------------------------ */
/* Paid: recovery plan, deadline cases first                           */
/* ------------------------------------------------------------------ */

export interface RecoveryPlanItem {
  id: string;
  kind: "route" | "mismatch" | "works" | "catalog" | "identity";
  title: string;
  action: string;
  timeSensitive: boolean;
}

const ROUTE_FIX: Record<string, string> = {
  ascap: "Join ASCAP as a writer if it is your chosen PRO, then register every song as a work with every co-writer and their share.",
  bmi_songview: "Join BMI as a writer if it is your chosen PRO, then register every song as a work and confirm each one shows in Songview.",
  mlc: "Register free at themlc.com as a self-administered songwriter and add your songs, or send your catalog list to your publishing admin.",
  soundexchange: "Register free at soundexchange.com as a featured artist, and as the recording owner too if you own your masters, then add each recording with its ISRC.",
  afm_sag_aftra: "Check whether your recordings are covered by the AFM & SAG-AFTRA Fund and register your details with the Fund so distributions can reach you.",
  ppl: "Register with PPL if your recordings are played in the UK, and claim your recordings there.",
  prs: "Register with PRS if your songs earn performance royalties in the UK, and register your works there.",
};

/**
 * The ordered action plan behind the paid gate. Deadline cases first:
 * every time sensitive route action (SoundExchange and the PRO routes)
 * comes before any other item, then the remaining route actions, then
 * mismatch fixes and the catalog, works and identity follow-ups.
 */
export function buildRecoveryPlan(a: AuditAnswers): RecoveryPlanItem[] {
  const items: RecoveryPlanItem[] = [];
  for (const r of buildCoverageRoutes(a)) {
    if (r.status === "registered") continue;
    items.push({
      id: `route-${r.id}`,
      kind: "route",
      title: r.name,
      action:
        r.status === "not_registered"
          ? ROUTE_FIX[r.id] ?? `Register with ${r.name} and add your works.`
          : `Confirm your status with ${r.name} from your own account first. If you are not registered, ${ROUTE_FIX[r.id] ?? "register and add your works."}`,
      timeSensitive: r.timeSensitive,
    });
  }
  for (const m of buildMismatchChecks(a)) {
    if (m.status === "clear") continue;
    items.push({
      id: `mismatch-${m.id}`,
      kind: "mismatch",
      title: m.title,
      action: m.fix || m.finding,
      timeSensitive: false,
    });
  }
  const works = worksResult(a);
  if (works.status === "at_risk" || works.status === "unknown") {
    items.push({ id: "works", kind: "works", title: "Works registered with your PRO", action: works.fix || works.finding, timeSensitive: false });
  }
  const catalog = buildCatalogCheck(a);
  if (catalog.workCount === 0) {
    items.push({
      id: "catalog",
      kind: "catalog",
      title: "Rebuild your catalog",
      action: "Enter every song you have released, with its co-writers and ISRC, so each route registration can be checked against the same list.",
      timeSensitive: false,
    });
  }
  const identity = buildIdentityCheck(a);
  if (identity.status === "at_risk" || identity.status === "unknown") {
    items.push({
      id: "identity",
      kind: "identity",
      title: "Confirm artist identity",
      action: "Confirm the legal and writer names on each registry account match, so payments are not held under a different name.",
      timeSensitive: false,
    });
  }
  const rank = (i: RecoveryPlanItem): number => (i.timeSensitive ? 0 : i.kind === "route" ? 1 : 2);
  return items
    .map((item, idx) => ({ item, idx }))
    .sort((x, y) => rank(x.item) - rank(y.item) || x.idx - y.idx)
    .map(({ item }) => item);
}

/* ------------------------------------------------------------------ */
/* Paid: plain-text export (existing behaviour, extended)              */
/* ------------------------------------------------------------------ */

const STATUS_WORD: Record<string, string> = {
  ok: "Looks set up",
  at_risk: "Needs attention",
  unknown: "Needs checking",
  unchecked: "Not answered yet",
};

/** Plain-text full audit. Only reachable behind the gate; says only what was answered. */
export function buildAuditExport(a: AuditAnswers, artistName = ""): string | null {
  if (!isAuditComplete(a)) return null;
  const preview = buildAuditPreview(a);
  const lines: string[] = [];
  lines.push(`Royalty Health Check${artistName ? ` for ${artistName}` : ""}`, "");
  lines.push("Built from your own answers. Nothing was looked up in outside databases and nothing was filed for you.", "");
  lines.push("These are self-reported checks. No live registry lookups were run, because registry connectors do not exist in this surface yet.", "");
  for (const s of preview.streams) {
    lines.push(`${s.title}: ${STATUS_WORD[s.status]}`);
    lines.push(`  Pays for: ${s.pays}`);
    lines.push(`  Finding: ${s.finding}`);
    if (s.fix) lines.push(`  Next step: ${s.fix}`);
    lines.push("");
  }
  lines.push(`Songs registered as works: ${STATUS_WORD[preview.works.status]}`);
  lines.push(`  Finding: ${preview.works.finding}`);
  if (preview.works.fix) lines.push(`  Next step: ${preview.works.fix}`);
  lines.push("");

  lines.push("Step 1: Confirm artist identity");
  lines.push(`  Legal name entered: ${preview.identity.legalName || "Not entered"}`);
  lines.push(`  Finding: ${preview.identity.finding}`);
  lines.push("");
  lines.push("Step 2: Rebuild your catalog");
  lines.push(`  ${preview.catalog.finding}`);
  for (const t of preview.catalog.titles) lines.push(`  - ${t}`);
  lines.push("");

  lines.push("Step 3: Collection routes, deadline cases first");
  for (const r of deadlineFirst(preview.routes)) {
    lines.push(`  ${r.name}: ${ROUTE_STATUS_WORD[r.status]}${r.timeSensitive ? " (time sensitive)" : ""}`);
    lines.push(`    Pays for: ${r.pays}`);
    if (r.timeSensitive) lines.push(`    ${r.timeNote}`);
  }
  lines.push("");

  lines.push("Step 4: Cross-registry mismatch checks (self-reported)");
  for (const m of preview.mismatches) {
    lines.push(`  ${m.title}: ${m.status === "flagged" ? "Flagged" : m.status === "clear" ? "Clear on your answers" : "Not checked yet"}`);
    lines.push(`    Finding: ${m.finding}`);
    if (m.fix) lines.push(`    Next step: ${m.fix}`);
  }
  lines.push("");

  lines.push("Estimate (from your numbers only)");
  lines.push(`  ${preview.estimate.text}`);
  lines.push("");

  lines.push("Step 5: Recovery plan, deadline cases first");
  const plan = buildRecoveryPlan(a);
  if (plan.length === 0) {
    lines.push("  No actions on your answers. Every route you reported is registered and no mismatches were flagged.");
  } else {
    plan.forEach((item, i) => {
      lines.push(`  ${i + 1}. ${item.title}${item.timeSensitive ? " (time sensitive, deadline case)" : ""}`);
      lines.push(`     ${item.action}`);
    });
  }
  lines.push("");
  lines.push("This is general information, not legal or financial advice.");
  return lines.join("\n");
}

/* ------------------------------------------------------------------ */
/* WS10 append: splits policy gate on the registration plan            */
/* ------------------------------------------------------------------ */

/**
 * Erin policy gate, wired in by WS10 without restructuring the audit
 * gate above: a release whose splits do not total 100 percent, or whose
 * split sheet is not fully signed, is blocked from the registration
 * workflow. The recovery plan is only returned when the gate passes;
 * when it blocks, the specific reason is returned for display instead.
 * Logic lives in lib/contracts/policy.ts (checkRegistrationGate).
 */
export interface RegistrationPlanGate {
  gate: RegistrationGateResult;
  /** True when the registration workflow must not proceed. */
  blocked: boolean;
  /** First specific block reason, ready to show. Null when allowed. */
  reason: string | null;
  /** Recovery plan items. Empty while blocked. */
  items: RecoveryPlanItem[];
}

export function buildRegistrationPlan(
  a: AuditAnswers,
  splits: { splitsTotalPercent: number | null | undefined; signers: readonly SplitSignerState[] },
): RegistrationPlanGate {
  const gate = checkRegistrationGate(splits);
  return {
    gate,
    blocked: gate.blocked,
    reason: gate.reasons[0] ?? null,
    items: gate.allowed ? buildRecoveryPlan(a) : [],
  };
}

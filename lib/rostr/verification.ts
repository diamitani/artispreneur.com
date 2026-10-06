/** A verifier's receipt is evidence, not a model's self-reported "done".
 * Future workers must persist real source observations before invoking this
 * gate. Jev scores can recommend review but cannot create evidence. */
export type EvidenceKind = "test" | "schema" | "source_readback" | "human_review";
export type CheckState = "passed" | "failed" | "not_run";
export interface VerificationCheck {
  criterion: string;
  state: CheckState;
  kind: EvidenceKind;
  /** A source record or artifact ID the verifier can inspect independently. */
  evidenceId?: string;
  /** A rejected claim remains visible in the receipt. */
  rejectionReason?: string;
}
export interface VerificationReceipt {
  objective: string;
  complete: boolean;
  checks: VerificationCheck[];
  unverified: string[];
  rejected: string[];
}

export function verifyCompletion(
  objective: string,
  criteria: readonly string[],
  checks: readonly VerificationCheck[],
): VerificationReceipt {
  const unique = new Set(criteria);
  if (!objective.trim() || !criteria.length || unique.size !== criteria.length ||
      criteria.some((c) => !c.trim())) throw new Error("invalid verification contract");
  const duplicates = new Set<string>();
  for (const check of checks) {
    if (!unique.has(check.criterion) || duplicates.has(check.criterion)) throw new Error("invalid verification check");
    duplicates.add(check.criterion);
  }
  const mapped = criteria.map((criterion) => checks.find((c) => c.criterion === criterion) ?? {
    criterion, state: "not_run" as const, kind: "source_readback" as const,
  });
  const supported = (check: VerificationCheck) =>
    check.state === "passed" && Boolean(check.evidenceId?.trim()) && !check.rejectionReason?.trim();
  return {
    objective,
    complete: mapped.every(supported),
    checks: mapped,
    unverified: mapped.filter((c) => !supported(c)).map((c) => c.criterion),
    rejected: mapped.filter((c) => c.state === "failed" || Boolean(c.rejectionReason?.trim()))
      .map((c) => c.criterion),
  };
}

/* ------------------------------------------------------------------ */
/* Deterministic draft checks (no model, no vibes)                     */
/* ------------------------------------------------------------------ */
/* Each agents/<slug>/manifest.json criterion that matches one of these */
/* strings is checked in code. Unknown criteria stay "not_run", and the */
/* human-review criterion is never auto-passed, so a draft's receipt is */
/* always incomplete until the artist approves it.                      */

export const DRAFT_CRITERIA = {
  nonEmpty: "Draft is non-empty and within the 12,000-character limit",
  noClaims: "Draft claims no sent, saved, published or verified action",
  numbersSourced: "Every factual number in the draft appears in the artist's supplied facts",
} as const;

const COMPLETION_CLAIM = new RegExp([
  String.raw`\b(?:i|we)\s+(?:have\s+|'ve\s+|just\s+)?(?:sent|emailed|published|posted|uploaded|saved|submitted|filed|scheduled|booked|verified|shared)\b`,
  String.raw`\b(?:has|have)\s+been\s+(?:sent|emailed|published|posted|uploaded|saved|submitted|filed|scheduled|booked|verified)\b`,
  String.raw`\bsaved\s+(?:it\s+)?to\s+your\s+library\b`,
].join("|"), "i");

/** Numbers that read as facts: 3+ digits, years, decimals, thousands
 * separators, or with %, $, k/m/b. Small bare integers are structural
 * ("Scene 2", "1." list markers) and are not checked. */
const FACTUAL_NUMBER = /\$?\d[\d,]*(?:\.\d+)?\s*(?:%|k\b|m\b|b\b|million|thousand|billion)?/gi;
function canonical(token: string): string {
  return token.toLowerCase().replace(/[\s,$]/g, "").replace(/\.0+(?=\D|$)/, "");
}
function isFactual(token: string): boolean {
  const t = token.trim();
  return /[%$.,]|k$|m$|b$|million|thousand|billion/i.test(t) || /\d{3,}/.test(t);
}
/** Numeric tokens in `output` that never appear in `source`. */
export function unsourcedNumbers(source: string, output: string): string[] {
  const scrub = (text: string) => text
    .replace(/\b\d+[-\s]words?\b/gi, " ")        // word-count labels
    .replace(/^\s*\d+[.)]\s/gm, " ");            // list markers
  const known = new Set((scrub(source).match(FACTUAL_NUMBER) ?? []).map(canonical));
  const bare = new Set(Array.from(known).map((k) => k.replace(/[%$kmb]|million|thousand|billion/g, "")));
  const missing = new Set<string>();
  for (const raw of scrub(output).match(FACTUAL_NUMBER) ?? []) {
    const token = raw.trim().replace(/[.,]$/, "");
    if (!isFactual(token)) continue;
    const c = canonical(token);
    if (!known.has(c) && !bare.has(c.replace(/[%$kmb]|million|thousand|billion/g, ""))) missing.add(token);
  }
  return Array.from(missing);
}

/** Run every deterministic check that maps to a manifest criterion.
 * `evidenceId` names the stored output the checks were run against. */
export function checkDraft(
  source: string,
  output: string,
  criteria: readonly string[],
  evidenceId: string,
): VerificationCheck[] {
  const checks: VerificationCheck[] = [];
  const result = (criterion: string, kind: EvidenceKind, failure: string | null): VerificationCheck =>
    failure
      ? { criterion, kind, state: "failed", evidenceId, rejectionReason: failure }
      : { criterion, kind, state: "passed", evidenceId };
  if (criteria.includes(DRAFT_CRITERIA.nonEmpty)) {
    const len = output.trim().length;
    checks.push(result(DRAFT_CRITERIA.nonEmpty, "schema",
      len === 0 ? "draft is empty" : len > 12000 ? `draft is ${len} characters` : null));
  }
  if (criteria.includes(DRAFT_CRITERIA.noClaims)) {
    const hit = output.match(COMPLETION_CLAIM)?.[0];
    checks.push(result(DRAFT_CRITERIA.noClaims, "test", hit ? `claims a completed action: "${hit}"` : null));
  }
  if (criteria.includes(DRAFT_CRITERIA.numbersSourced)) {
    const missing = unsourcedNumbers(source, output);
    checks.push(result(DRAFT_CRITERIA.numbersSourced, "source_readback",
      missing.length ? `numbers not in the artist's facts: ${missing.slice(0, 8).join(", ")}` : null));
  }
  return checks;
}

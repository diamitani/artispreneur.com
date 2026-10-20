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
  claimsSourced: "Every name, title, link and handle in the draft appears in the artist's supplied facts or is generic music-industry vocabulary",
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

/* ------------------------------------------------------------------ */
/* Claim-level source checks: every verifiable claim in a draft must   */
/* re-derive from the artist's supplied facts. The maker (the model)   */
/* writes the draft; this checker never trusts the maker's own say-so. */
/* ------------------------------------------------------------------ */

/** Platforms, outlets, orgs and stock phrases a draft may name without the
 * artist supplying them. Normalized (lowercase, punctuation stripped).
 * Single-word names (Spotify, TikTok, Trap, Soul) are never checked, so
 * they need no entry here. */
const GENERIC_VOCABULARY: readonly string[] = [
  // platforms and programs
  "apple music", "youtube music", "amazon music", "google play", "tidal rising",
  "spotify for artists", "new music friday", "release radar", "discover weekly",
  "bandcamp daily", "audiomack world", "apple music radio", "youtube shorts",
  // outlets and orgs
  "rolling stone", "pitchfork", "billboard", "mtv", "npr", "bbc",
  "recording academy", "grammy awards", "bet awards", "mtv vmas",
  "ascap", "bmi", "sesac", "soundexchange", "riaa",
  // stock section labels and press phrases
  "short bio", "standard bio", "long bio", "artist bio", "press pitch",
  "press kit", "electronic press kit", "one sheet", "press release",
  "for immediate release", "media contact", "booking contact",
  "key achievements", "career highlights", "monthly listeners",
  "social media", "call to action", "content calendar", "target audience",
  "music video", "video treatment", "visual treatment", "cold open",
  "opening shot", "closing shot", "voice over", "voiceover",
  "scene one", "scene two", "scene three", "scene four", "scene five",
  "hip hop", "r&b", "edm", "lo fi",
];

const URL_RE = /https?:\/\/[^\s)\]"'>]+/gi;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const HANDLE_RE = /(?<![\w.])@[A-Za-z0-9_.]{2,30}/g;
const QUOTED_RE = /["“]([^"”\n]{3,80})["”]/g;
/** Two or more capitalized words in a row (allowing small joiners): the
 * shape of a person's name, venue, outlet, band, brand or title. No dots in
 * the word class, so a sentence period can never glue two sentences into
 * one fake sequence ("St. Louis" is skipped by design). */
const NAME_SEQUENCE =
  /[A-Z][A-Za-z0-9'&-]*(?:(?:\s+(?:of|the|and|de|la|le|von|van|da|di|du)\s+|\s+)[A-Z][A-Za-z0-9'&-]*)+/g;

function normalizeClaim(text: string): string {
  return text.toLowerCase().replace(/[*_#`]/g, "").replace(/[^a-z0-9&\s]/g, " ")
    .replace(/\s+/g, " ").trim();
}
/** Heading and label lines are structure, not claims: a bio draft's
 * "**Short Bio**" heading is not a fact to source. Prose is checked. */
function proseOnly(output: string): string {
  return output.split("\n")
    .filter((line) => {
      const t = line.trim();
      if (!t) return false;
      if (/^#{1,6}\s/.test(t)) return false;                       // markdown heading
      if (/^[-*]\s*\*\*[^*]+\*\*:?\s*$/.test(t)) return false;     // "- **Label:**" bullet label
      if (/^\*\*[^*]+\*\*:?\s*$/.test(t)) return false;            // bold-only line
      return true;
    })
    .join("\n");
}

/** Claims in `output` with no basis in `source` (the artist's facts).
 * Checks contact points (URL/email/handle), quoted titles, and capitalized
 * name sequences. A name sequence passes when it appears verbatim in the
 * source, when every content word appears in the source (a combination of
 * supplied facts), or when it is generic music-industry vocabulary. */
export function unsourcedClaims(source: string, output: string): string[] {
  const src = normalizeClaim(source);
  const srcWords = new Set(src.split(" "));
  const srcRaw = source.toLowerCase();
  const missing = new Set<string>();
  /** Contact points are exact: an invented or mistyped URL, email or handle
   * is a fabrication even when every piece of it looks familiar. */
  const flagContact = (raw: string) => {
    const cleaned = raw.replace(/[.,;:!?)>\]]+$/, "").trim();
    if (cleaned && !srcRaw.includes(cleaned.toLowerCase())) missing.add(cleaned);
  };
  const flag = (raw: string, display: string) => {
    const phrase = normalizeClaim(raw);
    if (!phrase) return;
    if (src.includes(phrase)) return;
    // Generic vocabulary may appear inside a longer sequence ("New Music
    // Friday and Apple Music editorial"): strip it, then judge the rest.
    let rest = ` ${phrase} `;
    for (const generic of GENERIC_VOCABULARY) rest = rest.replace(` ${generic} `, " ");
    const words = rest.split(" ").filter((w) => w.length >= 3 &&
      !["the", "and", "for", "with", "from", "that", "this"].includes(w));
    if (words.length === 0 || words.every((w) => srcWords.has(w))) return;
    missing.add(display.trim());
  };
  const prose = proseOnly(output);
  const each = (re: RegExp, text: string, fn: (m: RegExpExecArray) => void) => {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) { fn(m); if (m.index === re.lastIndex) re.lastIndex++; }
  };
  each(URL_RE, prose, (m) => flagContact(m[0]));
  each(EMAIL_RE, output, (m) => flagContact(m[0]));
  each(HANDLE_RE, prose, (m) => flagContact(m[0]));
  each(QUOTED_RE, prose, (m) => flag(m[1], `"${m[1].trim()}"`));
  each(NAME_SEQUENCE, prose, (m) => flag(m[0], m[0]));
  return Array.from(missing).slice(0, 12);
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
  if (criteria.includes(DRAFT_CRITERIA.claimsSourced)) {
    const missing = unsourcedClaims(source, output);
    checks.push(result(DRAFT_CRITERIA.claimsSourced, "source_readback",
      missing.length ? `claims not in the artist's facts: ${missing.slice(0, 8).join(", ")}` : null));
  }
  return checks;
}


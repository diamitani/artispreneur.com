/**
 * Vault Contracts — prefill engine.
 *
 * Turns a library template + what the Vault already knows (business identity,
 * artist record, a catalog track and its splits) into a personalized draft.
 * Pure functions, no I/O: the API routes load the data and call these.
 *
 * Three layers, applied in order:
 *   1. Cover Sheet — parties and key terms at the top of the document. It is
 *      part of the agreement, so every value the artist gave is in the
 *      document even where the template body only has a blank line.
 *   2. Token fill — role placeholders in the body ([ARTIST NAME],
 *      [PRODUCER NAME], [STATE], the first [DATE], ...) are replaced when we
 *      know which party they belong to.
 *   3. Schedules — the catalog split table and the deal answers.
 */
import type { LibraryContract } from "./library";

/**
 * Templates whose work is a single song or recording — offer the
 * "pick a track from your catalog" shortcut on these.
 */
export const TRACK_LINKED_CONTRACTS = new Set([
  "split-sheet",
  "songwriter-split-sheet",
  "songwriter-collaboration-agreement",
  "producer-composer-agreement",
  "producer-royalties-agreement",
  "exclusive-beat-license-agreement",
  "non-exclusive-beat-license-agreement",
  "sync-master-use-license-agreement",
  "work-for-hire-agreement",
  "talent-producer-agreement",
]);

/** Contracts that are about splitting ownership — include the catalog split table. */
export const SPLIT_CONTRACTS = new Set(["split-sheet", "songwriter-split-sheet", "songwriter-collaboration-agreement"]);

export const CONTRACT_DISCLAIMER =
  "Prepared with Artispreneur from a template. This is not legal advice and Artispreneur is not a law firm. Have an entertainment attorney review it before anyone signs.";

/* ------------------------------------------------------------------ */
/* Business identity: saved once on the artist record, used everywhere */
/* ------------------------------------------------------------------ */

export const IDENTITY_FIELDS = [
  "legalName",
  "stageName",
  "entityName",
  "entityType",
  "email",
  "phone",
  "address",
  "city",
  "state",
  "country",
  "proAffiliation",
  "ipi",
  "publisherName",
] as const;

export type IdentityField = (typeof IDENTITY_FIELDS)[number];
export type BusinessIdentity = Record<IdentityField, string>;

export const IDENTITY_LABELS: Record<IdentityField, string> = {
  legalName: "Legal name",
  stageName: "Artist / stage name",
  entityName: "Company name (LLC or label)",
  entityType: "Company type",
  email: "Email for notices",
  phone: "Phone",
  address: "Street address",
  city: "City",
  state: "State / province",
  country: "Country",
  proAffiliation: "PRO (ASCAP, BMI, SESAC...)",
  ipi: "IPI / CAE number",
  publisherName: "Publishing company",
};

export function emptyIdentity(): BusinessIdentity {
  return Object.fromEntries(IDENTITY_FIELDS.map((f) => [f, ""])) as BusinessIdentity;
}

/** Coerce an unknown DB/JSON value to a clean identity. Never throws. */
export function asBusinessIdentity(raw: unknown): BusinessIdentity {
  const out = emptyIdentity();
  if (!raw || typeof raw !== "object") return out;
  const o = raw as Record<string, unknown>;
  for (const f of IDENTITY_FIELDS) {
    const v = o[f];
    out[f] = typeof v === "string" ? v.trim().slice(0, 200) : "";
  }
  return out;
}

/** Fill gaps in the saved identity from the intake profile and account email. */
export function identityWithRecordDefaults(
  saved: BusinessIdentity,
  record: { artistName?: string | null; city?: string | null; email?: string | null },
): BusinessIdentity {
  const out = { ...saved };
  if (!out.stageName && record.artistName) out.stageName = record.artistName.trim();
  if (!out.city && record.city) out.city = record.city.trim();
  if (!out.email && record.email) out.email = record.email.trim();
  if (!out.country) out.country = "United States";
  return out;
}

/** How many identity fields are filled (for the "Vault strength" meter). */
export function identityFilled(id: BusinessIdentity): number {
  return IDENTITY_FIELDS.filter((f) => id[f].trim().length > 0).length;
}

/* ------------------------------------------------------------------ */
/* Draft input                                                         */
/* ------------------------------------------------------------------ */

export interface Counterparty {
  name: string;
  company: string;
  email: string;
  address: string;
}

export interface DealTerms {
  effectiveDate: string;
  governingState: string;
  workTitle: string;
  isrc: string;
  fee: string;
  term: string;
}

export interface SplitRow {
  name: string;
  role: string;
  publishingPct: number;
  masterPct: number;
  pro: string;
  ipi: string;
}

export interface DraftInput {
  /** Index into contract.parties for the signed-in artist's side. */
  yourSide: number;
  you: BusinessIdentity;
  counterparty: Counterparty;
  terms: DealTerms;
  /** Answers to contract.intakeQuestions, by question index. */
  answers: string[];
  splits: SplitRow[];
}

export interface DraftResult {
  markdown: string;
  /** Body placeholders we replaced. */
  filledTokens: number;
  /** Blanks still open in the body (underscores and [TOKENS]). */
  openBlanks: number;
  /** Values that came from the Vault (identity / catalog), for the pull-through metric. */
  prefilledFromVault: number;
  warnings: string[];
}

const clip = (s: string | undefined, n = 300) => (s ?? "").replace(/\s+/g, " ").trim().slice(0, n);

/** The name a party signs as: company first when there is one, else the person. */
export function yourDisplayName(you: BusinessIdentity): string {
  const person = you.legalName || you.stageName;
  if (you.entityName && person) return `${you.entityName} (signing: ${person})`;
  return you.entityName || person;
}

function counterpartyDisplayName(c: Counterparty): string {
  if (c.company && c.name) return `${c.company} (signing: ${c.name})`;
  return c.company || c.name;
}

function formatDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  if (!iso || Number.isNaN(d.getTime())) return clip(iso, 40);
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/** Which party (0/1) a role token refers to, by matching the contract's party labels. */
function partyForToken(token: string, parties: string[]): number | null {
  const t = token.toUpperCase();
  if (/PARTY A/.test(t)) return 0;
  if (/PARTY B/.test(t)) return 1;
  const patterns: [RegExp, RegExp][] = [
    [/ARTIST|BAND|MUSICIAN NAME/, /artist|band|talent|writer|dj|creator/i],
    [/PRODUCER/, /producer/i],
    [/MUSICIAN/, /contractor/i],
    [/HIRING PARTY|COMPANY\/BAND/, /hiring|client|employer/i],
  ];
  for (const [tokenRe, partyRe] of patterns) {
    if (!tokenRe.test(t)) continue;
    const idx = parties.findIndex((p) => partyRe.test(p));
    if (idx >= 0) return idx;
  }
  return null;
}

const ROLE_TOKEN = /\[(ARTIST NAME|ARTIST\/BAND NAME|PRODUCER NAME|MUSICIAN NAME|HIRING PARTY NAME|COMPANY\/BAND|PARTY A NAME|PARTY B NAME)\]/g;

function countOpenBlanks(text: string): number {
  const underscores = text.match(/_{4,}/g)?.length ?? 0;
  const tokens = text.match(/\[[A-Z][A-Z0-9 /,&'-]{1,40}\]/g)?.length ?? 0;
  return underscores + tokens;
}

function splitWarnings(splits: SplitRow[]): string[] {
  if (splits.length === 0) return [];
  const warnings: string[] = [];
  const pub = splits.reduce((s, r) => s + (Number.isFinite(r.publishingPct) ? r.publishingPct : 0), 0);
  const master = splits.reduce((s, r) => s + (Number.isFinite(r.masterPct) ? r.masterPct : 0), 0);
  if (Math.abs(pub - 100) > 0.01) warnings.push(`Publishing splits add up to ${pub.toFixed(2)}%, not 100%. Fix this before anyone signs.`);
  if (master > 0 && Math.abs(master - 100) > 0.01) warnings.push(`Master splits add up to ${master.toFixed(2)}%, not 100%.`);
  return warnings;
}

/** Build the personalized contract document. */
export function buildContractDocument(contract: LibraryContract, input: DraftInput): DraftResult {
  const side = input.yourSide === 1 && contract.parties.length > 1 ? 1 : 0;
  const other = side === 0 ? 1 : 0;
  const you = input.you;
  const cp = input.counterparty;
  const t = input.terms;
  const yourName = yourDisplayName(you);
  const theirName = counterpartyDisplayName(cp);
  const names = [] as string[];
  names[side] = yourName;
  names[other] = theirName;
  const warnings: string[] = [];
  let prefilledFromVault = 0;
  for (const f of ["legalName", "stageName", "entityName", "email", "address", "state", "proAffiliation", "ipi"] as const) {
    if (you[f]) prefilledFromVault++;
  }
  if (t.workTitle) prefilledFromVault++;
  prefilledFromVault += input.splits.length;

  /* ---- 2. token fill in the body ---- */
  let body = contract.template;
  let filledTokens = 0;
  body = body.replace(ROLE_TOKEN, (match, token: string) => {
    const idx = partyForToken(token, contract.parties);
    const value = idx === null ? "" : names[idx];
    if (!value) return match;
    filledTokens++;
    return value;
  });
  const simple: [RegExp, string][] = [
    [/\[YOUR COMPANY NAME\]/g, you.entityName || you.legalName || you.stageName],
    [/\[YOUR COMPLETE ADDRESS\]/g, [you.address, you.city, you.state].filter(Boolean).join(", ")],
    [/\[YOUR COUNTRY\]/g, you.country],
    [/\[(STATE|STATE\/PROVINCE|State\/Province|State)\]/g, t.governingState],
    [/\[COUNTRY\]/g, you.country],
    [/\[CITY, STATE\]/g, [you.city, t.governingState].filter(Boolean).join(", ")],
    [/\[BEAT TITLE\]/g, t.workTitle],
  ];
  for (const [re, value] of simple) {
    if (!value) continue;
    body = body.replace(re, () => {
      filledTokens++;
      return clip(value, 200);
    });
  }
  // Only the first [DATE] is reliably the effective date; later ones are deadlines.
  if (t.effectiveDate) {
    let done = false;
    body = body.replace(/\[DATE\]/, () => {
      done = true;
      return formatDate(t.effectiveDate);
    });
    if (done) filledTokens++;
  }

  /* ---- 1. cover sheet ---- */
  const row = (label: string, value: string) => (value ? `| ${label} | ${clip(value).replace(/\|/g, "/")} |` : null);
  const partyBlock = (role: string, isYou: boolean) => {
    const lines = isYou
      ? [
          row("Name", you.legalName || you.stageName),
          row("Professionally known as", you.legalName && you.stageName && you.stageName !== you.legalName ? you.stageName : ""),
          row("Company", [you.entityName, you.entityType].filter(Boolean).join(", ")),
          row("Address", [you.address, you.city, you.state, you.country].filter(Boolean).join(", ")),
          row("Email for notices", you.email),
          row("PRO / IPI", [you.proAffiliation, you.ipi].filter(Boolean).join(" · ")),
          row("Publishing company", you.publisherName),
        ]
      : [row("Name", cp.name), row("Company", cp.company), row("Address", cp.address), row("Email for notices", cp.email)];
    const filled = lines.filter(Boolean);
    return [`**${role}**`, "", "| | |", "|---|---|", ...(filled.length ? filled : ["| Name | ______________________ |"])].join("\n");
  };

  const termsRows = [
    row("Effective date", t.effectiveDate ? formatDate(t.effectiveDate) : ""),
    row("Governing law", t.governingState ? `State of ${t.governingState}` : ""),
    row("Work / project", t.workTitle ? `"${t.workTitle}"` : ""),
    row("ISRC", t.isrc),
    row("Fee / consideration", t.fee),
    row("Term", t.term),
  ].filter(Boolean);

  const cover = [
    `# ${contract.title.toUpperCase()}`,
    "",
    "## Cover Sheet: Parties and Key Terms",
    "",
    "This Cover Sheet is part of the Agreement below. Where a blank in the Agreement asks for a party name, address, date or other term listed here, the value on this Cover Sheet applies.",
    "",
    partyBlock(`${contract.parties[side]} (${you.stageName || "you"})`, true),
    "",
    partyBlock(contract.parties[other] ?? "Other party", false),
    "",
    ...(termsRows.length ? ["**Key terms**", "", "| | |", "|---|---|", ...termsRows, ""] : []),
    "---",
    "",
  ].join("\n");

  /* ---- 3. schedules ---- */
  const schedules: string[] = [];
  if (input.splits.length > 0) {
    const showMaster = !SPLIT_CONTRACTS.has(contract.id) || input.splits.some((s) => s.masterPct > 0);
    const header = showMaster
      ? "| Contributor | Role | Publishing % | Master % | PRO / IPI |\n|---|---|---|---|---|"
      : "| Contributor | Role | Publishing % | PRO / IPI |\n|---|---|---|---|";
    const rows = input.splits.map((s) => {
      const pro = [s.pro, s.ipi].filter(Boolean).join(" · ") || "—";
      return showMaster
        ? `| ${clip(s.name, 120)} | ${clip(s.role, 60)} | ${s.publishingPct.toFixed(2)}% | ${s.masterPct.toFixed(2)}% | ${clip(pro, 80)} |`
        : `| ${clip(s.name, 120)} | ${clip(s.role, 60)} | ${s.publishingPct.toFixed(2)}% | ${clip(pro, 80)} |`;
    });
    schedules.push(
      [
        `## Schedule A: Ownership Splits${t.workTitle ? ` for "${clip(t.workTitle, 120)}"` : ""}`,
        "",
        "From the artist's catalog in The Artist Vault. All percentages must total 100%.",
        "",
        header,
        ...rows,
      ].join("\n"),
    );
    warnings.push(...splitWarnings(input.splits));
  }

  const qa = contract.intakeQuestions
    .map((q, i) => ({ q, a: clip(input.answers[i], 1200) }))
    .filter((x) => x.a);
  if (qa.length) {
    schedules.push(
      [
        `## Schedule ${input.splits.length ? "B" : "A"}: Deal Details Provided by the Parties`,
        "",
        ...qa.map((x) => `- **${x.q}**\n  ${x.a}`),
      ].join("\n"),
    );
  }

  if (!yourName) warnings.push("Your legal name is missing. Add it so the contract names you correctly.");
  if (!theirName) warnings.push(`The ${contract.parties[other] ?? "other party"}'s name is missing.`);
  if (!t.governingState) warnings.push("No governing state chosen. Pick the state whose law applies.");

  const markdown = [cover, body, ...(schedules.length ? ["", "---", "", schedules.join("\n\n")] : []), "", "---", "", `*${CONTRACT_DISCLAIMER}*`, ""].join("\n");

  return {
    markdown,
    filledTokens,
    openBlanks: countOpenBlanks(body),
    prefilledFromVault,
    warnings,
  };
}

/** Default deal terms for a new draft. */
export function defaultTerms(identity: BusinessIdentity, today = new Date()): DealTerms {
  return {
    effectiveDate: today.toISOString().slice(0, 10),
    governingState: identity.state,
    workTitle: "",
    isrc: "",
    fee: "",
    term: "",
  };
}

/** Which party the artist most likely is: the first role that reads like an artist/creator. */
export function defaultSide(parties: string[]): number {
  const idx = parties.findIndex((p) => /artist|band|talent|writer|creator|dj|licensor|subject|member|party a|client|renter/i.test(p));
  return idx >= 0 ? idx : 0;
}

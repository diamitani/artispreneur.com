/**
 * Contract review: a deterministic Green / Yellow / Red scan of contract text.
 *
 * Ported from the Contract Agent's review engine
 * (diamitani/contract_agent → backend/app/agent/review.py, RISK_PATTERNS and
 * the overall-risk rule) and the attorney-review triggers in the Music
 * Contract Agent skill (references/05-safety-and-legal-boundaries.md).
 *
 * No model call: the same text always gives the same flags, it runs in the
 * browser, and nothing is stored or sent anywhere. It flags phrases; it does
 * not decide whether a clause is legal or enforceable. Every result carries
 * the attorney-review notice.
 */

export type RiskLevel = "red" | "yellow" | "green";

export interface RiskRule {
  id: string;
  level: RiskLevel;
  /** Short name shown on the flag. */
  label: string;
  /** Matched against the text, case-insensitive. */
  pattern: RegExp;
  /** Why it matters, in plain English. */
  why: string;
  /** What to ask for instead. */
  ask: string;
  /** One of the situations where the skill always recommends an attorney. */
  attorney?: boolean;
}

export interface RiskFlag {
  id: string;
  level: RiskLevel;
  label: string;
  why: string;
  ask: string;
  attorney: boolean;
  /** The words around the first match, so the artist can find it. */
  excerpt: string;
  /** How many times it appears. */
  count: number;
}

export interface ContractReview {
  overall: RiskLevel;
  flags: RiskFlag[];
  red: number;
  yellow: number;
  green: number;
  attorneyRecommended: boolean;
  /** Words scanned, so an empty or tiny paste is obvious. */
  words: number;
}

/** Same notice the skill puts on every finished contract (05-safety-and-legal-boundaries.md). */
export const ATTORNEY_NOTICE =
  "This is a drafting and education tool, not legal advice. Music agreements can create long-term rights and money obligations. Before signing anything involving real money, ownership, exclusivity, publishing, masters or a long commitment, have a licensed entertainment attorney review it.";

/** Text longer than this is cut before scanning (about 60 pages). */
export const REVIEW_MAX_CHARS = 200_000;

export const RISK_RULES: RiskRule[] = [
  // ---- Red: high risk ----
  {
    id: "perpetuity",
    level: "red",
    label: "Forever (in perpetuity)",
    pattern: /\bin perpetuity\b|\bperpetual(ly)?\b|\bforever\b/i,
    why: "A grant with no end date means you never get these rights back.",
    ask: "A fixed term (for example 3 to 7 years) with the rights reverting to you after it.",
    attorney: true,
  },
  {
    id: "irrevocable",
    level: "red",
    label: "Irrevocable",
    pattern: /\birrevocabl[ey]\b/i,
    why: "Once signed you can't take it back, even if the other side stops performing.",
    ask: "Remove “irrevocable”, or add a right to terminate if they breach or stop paying.",
    attorney: true,
  },
  {
    id: "assignment",
    level: "red",
    label: "Full ownership transfer",
    pattern: /\bassigns?\b[^.]{0,80}\ball (of )?(its |his |her |their |the )?right,? title,? and interest\b|\btransfers? (all )?ownership\b/i,
    why: "You are giving away ownership, not lending it. The other side owns it after this.",
    ask: "A license (permission to use) instead of an assignment, limited by use, territory and time.",
    attorney: true,
  },
  {
    id: "masters-publishing",
    level: "red",
    label: "Masters or publishing ownership",
    pattern: /\b(ownership|own|owner)\b[^.]{0,60}\b(master recordings?|masters|publishing|copyrights? in the (composition|musical work))\b/i,
    why: "Who owns your masters or publishing decides who earns from your music for decades.",
    ask: "Keep ownership and grant a limited license, or get a reversion date and a fair price.",
    attorney: true,
  },
  {
    id: "360",
    level: "red",
    label: "360 / all-income share",
    pattern: /\b360\b|\ball (of )?(artist'?s? )?(gross )?(income|revenue|earnings) from (all|any) sources\b|\bancillary (income|rights|revenue)\b/i,
    why: "They take a share of income they didn't help create: touring, merch, brand deals.",
    ask: "Limit the share to the income the deal is actually about, with a lower rate on the rest.",
    attorney: true,
  },
  {
    id: "guarantee",
    level: "red",
    label: "Personal guarantee",
    pattern: /\bpersonal(ly)? guarant(ee|y|ees)\b|\bpersonally liable\b/i,
    why: "You'd owe the money yourself, beyond your company.",
    ask: "Remove the personal guarantee, or cap it at a fixed amount.",
    attorney: true,
  },

  // ---- Yellow: needs attention ----
  {
    id: "work-for-hire",
    level: "yellow",
    label: "Work made for hire",
    pattern: /\bworks? (made )?for hire\b|\bwork-for-hire\b/i,
    why: "The other side owns what you make from the start, as if they made it.",
    ask: "A fee that reflects giving up ownership, or a license instead.",
  },
  {
    id: "cross-collateral",
    level: "yellow",
    label: "Cross-collateralization",
    pattern: /\bcross[- ]?collateraliz/i,
    why: "Losses on one project are paid back out of your earnings on another.",
    ask: "Remove it, so each project recoups on its own.",
    attorney: true,
  },
  {
    id: "recoup",
    level: "yellow",
    label: "Recoupment / advance",
    pattern: /\brecoup(?:ment|able|ed|s)?\b|\badvances?\s+(?:of|against|payment|paid|in the amount)\b/i,
    why: "Money paid up front is taken back out of your royalties before you see more.",
    ask: "A clear list of what is recoupable, and a cap on it.",
    attorney: true,
  },
  {
    id: "net-profit",
    level: "yellow",
    label: "“Net profits”",
    pattern: /\bnet profits?\b/i,
    why: "“Net profits” is easy to shrink with accounting: costs come off before you're paid.",
    ask: "Pay on “net receipts” or gross, with a defined list of allowed deductions.",
  },
  {
    id: "non-compete",
    level: "yellow",
    label: "Non-compete",
    pattern: /\bnon[- ]?compet(e|ition)\b|\bshall not (work|perform|record) (for|with) any other\b/i,
    why: "It limits who else you can work with.",
    ask: "Narrow it: one project, one territory, a short time.",
    attorney: true,
  },
  {
    id: "exclusive",
    level: "yellow",
    label: "Exclusivity",
    // "non-exclusive" is the opposite, so it never counts here.
    pattern: /(?<!\bnon[- ]?)(?<![\w-])exclusiv(?:e|ely|ity)\b/i,
    why: "You're locked in to this one party.",
    ask: "Limit it to a specific project and a short, fixed time.",
  },
  {
    id: "first-refusal",
    level: "yellow",
    label: "Right of first refusal / options",
    pattern: /\bright of first (refusal|negotiation)\b|\boption periods?\b|\birrevocable option\b/i,
    why: "They can hold you to future deals or extend the term on their own say-so.",
    ask: "Fewer option periods, each needing your agreement, with a deadline to exercise.",
    attorney: true,
  },
  {
    id: "indemnify",
    level: "yellow",
    label: "Indemnification",
    pattern: /\bindemnif(y|ies|ied|ication)\b|\bhold harmless\b/i,
    why: "You promise to cover the other side's losses and legal costs.",
    ask: "Make it mutual, limit it to your own breach, and cap it.",
  },
  {
    id: "worldwide",
    level: "yellow",
    label: "Worldwide / universe rights",
    pattern: /\bthroughout the (world|universe)\b|\bworldwide\b/i,
    why: "Rights everywhere, including places they'll never use them.",
    ask: "Limit the territory to where they actually work.",
    attorney: true,
  },
  {
    id: "minor",
    level: "yellow",
    label: "Minor signing",
    pattern: /\b(?:is|are) (?:a )?minors?\b|\bunder (?:the age of )?(?:18|eighteen)\b|\bparent or (?:legal )?guardian\b/i,
    why: "Contracts with minors often need a guardian's signature or court approval to hold.",
    ask: "Check your state's rules for minors' entertainment contracts before signing.",
    attorney: true,
  },
  {
    id: "auto-renew",
    level: "yellow",
    label: "Automatic renewal",
    pattern: /\bautomatically renews?\b|\bauto[- ]?renew/i,
    why: "The deal keeps going unless you remember to cancel in time.",
    ask: "No auto-renewal, or a reminder and an easy way out each term.",
  },

  // ---- Green: standard clauses (worth knowing, usually fine) ----
  {
    id: "arbitration",
    level: "green",
    label: "Arbitration",
    pattern: /\barbitrat(ion|or|e)\b/i,
    why: "Disputes go to a private arbitrator, not court. Common in music deals.",
    ask: "Check where it happens and who pays the arbitrator.",
  },
  {
    id: "governing-law",
    level: "green",
    label: "Governing law",
    pattern: /\bgoverning law\b|\bgoverned by the laws of\b/i,
    why: "Which state's law applies if there's a dispute. Standard.",
    ask: "Your home state, if you can.",
  },
  {
    id: "severability",
    level: "green",
    label: "Severability",
    pattern: /\bseverab(le|ility)\b/i,
    why: "If one part is invalid, the rest still stands. Standard.",
    ask: "Nothing usually.",
  },
  {
    id: "entire-agreement",
    level: "green",
    label: "Entire agreement",
    pattern: /\bentire agreement\b/i,
    why: "Only what's written counts; spoken promises don't. Get every promise in writing.",
    ask: "Add anything they promised you out loud.",
  },
  {
    id: "force-majeure",
    level: "green",
    label: "Force majeure",
    pattern: /\bforce majeure\b/i,
    why: "Excuses either side for events no one controls, like a storm or a shutdown. Standard.",
    ask: "Make sure deposits are refunded if a show is cancelled this way.",
  },
];

function excerptAround(text: string, index: number, length: number): string {
  const start = Math.max(0, index - 70);
  const end = Math.min(text.length, index + length + 70);
  const clip = text.slice(start, end).replace(/\s+/g, " ").trim();
  return `${start > 0 ? "…" : ""}${clip}${end < text.length ? "…" : ""}`;
}

/** Scan contract text. Same text in, same flags out. */
export function reviewContractText(raw: string): ContractReview {
  const text = (raw ?? "").slice(0, REVIEW_MAX_CHARS);
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const flags: RiskFlag[] = [];
  for (const rule of RISK_RULES) {
    const global = new RegExp(rule.pattern.source, rule.pattern.flags.includes("g") ? rule.pattern.flags : `${rule.pattern.flags}g`);
    const matches = Array.from(text.matchAll(global));
    if (!matches.length) continue;
    const first = matches[0];
    flags.push({
      id: rule.id,
      level: rule.level,
      label: rule.label,
      why: rule.why,
      ask: rule.ask,
      attorney: Boolean(rule.attorney),
      excerpt: excerptAround(text, first.index ?? 0, first[0].length),
      count: matches.length,
    });
  }
  const red = flags.filter((f) => f.level === "red").length;
  const yellow = flags.filter((f) => f.level === "yellow").length;
  const green = flags.filter((f) => f.level === "green").length;
  // Contract Agent rule (review.py): any red or any yellow → not green; two reds → red.
  const overall: RiskLevel = red >= 2 ? "red" : red >= 1 || yellow >= 1 ? "yellow" : "green";
  const attorneyRecommended = overall !== "green" || flags.some((f) => f.attorney);
  return { overall, flags, red, yellow, green, attorneyRecommended, words };
}

export const RISK_LEVEL_LABELS: Record<RiskLevel, string> = {
  red: "High risk",
  yellow: "Needs attention",
  green: "Standard",
};

/* ------------------------------------------------------------------ workflow */

/** The contract journey, from the Music Contract Agent workflow, as statuses in the app. */
export const CONTRACT_STEPS = [
  { status: "draft", label: "Draft", next: "Fill every blank, check the flags, then mark it Final." },
  { status: "final", label: "Final", next: "Send it to the other side to sign, or download and send it yourself." },
  { status: "sent", label: "Sent", next: "When everyone has signed, upload the signed copy." },
  { status: "signed", label: "Signed", next: "Done. Keep it filed in a section so you can find it later." },
] as const;

export function contractStepIndex(status: string): number {
  const i = CONTRACT_STEPS.findIndex((s) => s.status === status);
  return i; // -1 for archived
}

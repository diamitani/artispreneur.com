/**
 * Contract analysis: the shapes, and the deterministic checks that make the
 * model's answer trustworthy. Pure (no server imports) so the browser, the
 * routes and the tests share it.
 *
 * The model reads a contract and fills in a structured analysis. It is never
 * trusted on its own word: every quote it cites must appear in the contract
 * text, and every amount must re-derive from it (the same source-readback rule
 * as lib/rostr/verification.ts). Anything that doesn't is kept, but marked
 * "couldn't verify", so the artist knows to check it by hand.
 */
import { z } from "zod";
import { unsourcedNumbers } from "@/lib/rostr/verification";
import { reviewContractText, type ContractReview, type RiskLevel } from "@/lib/contracts/review";

export const AnalysisSchema = z.object({
  documentType: z.string().describe("What kind of agreement this is, in plain words, e.g. 'Producer agreement'."),
  summary: z.string().describe("3 to 5 plain-English sentences: who is agreeing to what, for how long, for how much."),
  parties: z.array(z.object({ name: z.string(), role: z.string() })).max(10),
  term: z.string().nullable().describe("How long it lasts and how it ends, or null if the text doesn't say."),
  money: z
    .array(z.object({ item: z.string(), amount: z.string(), quote: z.string().describe("The exact words from the contract.") }))
    .max(15),
  rights: z
    .array(z.object({ what: z.string(), who: z.string(), quote: z.string().describe("The exact words from the contract.") }))
    .max(15),
  risks: z
    .array(
      z.object({
        level: z.enum(["red", "yellow", "green"]),
        title: z.string(),
        why: z.string().describe("Why it matters to the artist, in plain English."),
        askFor: z.string().describe("What to ask for instead."),
        quote: z.string().describe("The exact words from the contract this is about."),
      }),
    )
    .max(20),
  missing: z.array(z.string()).max(12).describe("Protections a deal like this normally has that this text doesn't."),
  questions: z.array(z.string()).max(10).describe("Questions the artist should ask the other side before signing."),
});
export type RawAnalysis = z.infer<typeof AnalysisSchema>;

export interface Verified<T> {
  item: T;
  /** True when the cited quote (and amount, if any) were found in the contract text. */
  verified: boolean;
}

export interface ContractAnalysis {
  documentType: string;
  summary: string;
  parties: RawAnalysis["parties"];
  term: string | null;
  money: Verified<RawAnalysis["money"][number]>[];
  rights: Verified<RawAnalysis["rights"][number]>[];
  risks: Verified<RawAnalysis["risks"][number]>[];
  missing: string[];
  questions: string[];
  /** The deterministic Green / Yellow / Red scan of the same text. */
  scan: ContractReview;
  attorneyRecommended: boolean;
  /** How the text was read. */
  source: "pasted" | "contract" | "pdf" | "docx" | "text" | "ocr";
  /** Words of the contract that were read, and whether it was cut short. */
  words: number;
  truncated: boolean;
  analyzedAt: string;
  model: string;
}

/** The longest text sent to the model (about 40 pages). */
export const ANALYSIS_MAX_CHARS = 60_000;

/** Lowercase, straighten quotes and dashes, collapse whitespace: so a quote survives line breaks and curly punctuation. */
export function normalizeForQuote(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‘’‚‛]/g, "'")
    .replace(/[“”„‟]/g, '"')
    .replace(/[‐-―−]/g, "-")
    .replace(/[^a-z0-9$%'"\-.,;:()/ ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** A quote counts as found when its normalized words appear in the normalized text. Quotes shorter than 12 characters are too weak to prove anything. */
export function quoteInText(text: string, quote: string): boolean {
  const q = normalizeForQuote(quote).replace(/^\.\.\.|\.\.\.$|^…|…$/g, "").trim();
  if (q.length < 12) return false;
  const haystack = normalizeForQuote(text);
  if (haystack.includes(q)) return true;
  // Models sometimes stitch two sentences or trim the ends: accept when the first and last 40 characters both appear, in order.
  if (q.length > 90) {
    const head = q.slice(0, 40);
    const tail = q.slice(-40);
    const i = haystack.indexOf(head);
    return i >= 0 && haystack.indexOf(tail, i) > i;
  }
  return false;
}

/**
 * Turn the model's raw answer into a ContractAnalysis: mark every quote and
 * amount that can't be found in the text, and attach the deterministic scan.
 * Never throws and never drops an item silently.
 */
export function verifyAnalysis(
  text: string,
  raw: RawAnalysis,
  meta: { source: ContractAnalysis["source"]; truncated: boolean; model: string; now?: Date },
): ContractAnalysis {
  const scan = reviewContractText(text);
  const risks = raw.risks.map((item) => ({ item, verified: quoteInText(text, item.quote) }));
  // A red/yellow flag from the model that the scan didn't see still counts for attorney review.
  const modelHigh = risks.some((r) => r.verified && r.item.level !== "green");
  return {
    documentType: raw.documentType,
    summary: raw.summary,
    parties: raw.parties,
    term: raw.term,
    money: raw.money.map((item) => ({
      item,
      verified: quoteInText(text, item.quote) && unsourcedNumbers(text, item.amount).length === 0,
    })),
    rights: raw.rights.map((item) => ({ item, verified: quoteInText(text, item.quote) })),
    risks,
    missing: raw.missing,
    questions: raw.questions,
    scan,
    attorneyRecommended: scan.attorneyRecommended || modelHigh,
    source: meta.source,
    words: scan.words,
    truncated: meta.truncated,
    analyzedAt: (meta.now ?? new Date()).toISOString(),
    model: meta.model,
  };
}

export function overallLevel(a: ContractAnalysis): RiskLevel {
  const verifiedRisks = a.risks.filter((r) => r.verified).map((r) => r.item.level);
  const reds = verifiedRisks.filter((l) => l === "red").length + a.scan.red;
  const yellows = verifiedRisks.filter((l) => l === "yellow").length + a.scan.yellow;
  return reds >= 2 ? "red" : reds >= 1 || yellows >= 1 ? "yellow" : "green";
}

/** Stored analyses come back from the database as untyped JSON: accept only the right shape. */
export function asStoredAnalysis(value: unknown): ContractAnalysis | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const ok =
    typeof v.summary === "string" &&
    typeof v.documentType === "string" &&
    Array.isArray(v.risks) &&
    Array.isArray(v.money) &&
    Array.isArray(v.rights) &&
    Array.isArray(v.parties) &&
    typeof v.analyzedAt === "string" &&
    v.scan !== null &&
    typeof v.scan === "object";
  return ok ? (value as ContractAnalysis) : null;
}

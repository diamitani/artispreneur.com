/**
 * Artist submissions: festivals, showcases, contests, playlist and blog
 * submissions, grants and sync briefs. Types, labels, validation and the
 * small rules the UI, the API, the agent and the tests share.
 *
 * Pure module (no server imports). Table: artist_submissions (migration 026).
 */
import { z } from "zod";

export const SUBMISSION_KINDS = ["festival", "showcase", "contest", "playlist", "blog", "radio", "grant", "sync", "other"] as const;
export type SubmissionKind = (typeof SUBMISSION_KINDS)[number];

export const SUBMISSION_STATUSES = ["idea", "preparing", "submitted", "accepted", "declined", "withdrawn"] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

export const KIND_LABELS: Record<SubmissionKind, string> = {
  festival: "Festival",
  showcase: "Showcase",
  contest: "Contest",
  playlist: "Playlist",
  blog: "Blog / press",
  radio: "Radio",
  grant: "Grant",
  sync: "Sync brief",
  other: "Other",
};

export const STATUS_LABELS: Record<SubmissionStatus, string> = {
  idea: "Want to apply",
  preparing: "Getting ready",
  submitted: "Submitted",
  accepted: "Accepted",
  declined: "Not this time",
  withdrawn: "Withdrawn",
};

/** Still to do: the artist hasn't submitted yet. */
export const OPEN_STATUSES: readonly SubmissionStatus[] = ["idea", "preparing"];

export const MAX_SUBMISSIONS_PER_USER = 500;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

const optionalDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  .optional()
  .nullable()
  .or(z.literal("").transform(() => null));

/** Entry fee in dollars from forms/agent (e.g. 25 or "25.00"); stored as cents. */
const optionalFee = z
  .union([z.number(), z.string()])
  .optional()
  .nullable()
  .transform((v, ctx) => {
    if (v === undefined) return undefined;
    if (v === null || v === "") return null;
    const n = typeof v === "number" ? v : Number(String(v).replace(/[$,\s]/g, ""));
    if (!Number.isFinite(n) || n < 0 || n > 10_000) {
      ctx.addIssue({ code: "custom", message: "Fee must be a dollar amount between 0 and 10,000" });
      return z.NEVER;
    }
    return Math.round(n * 100);
  });

/** No defaults here: PATCH must never reset what it didn't send. */
const submissionFields = {
  title: z.string().trim().min(1, "Name the opportunity").max(160),
  kind: z.enum(SUBMISSION_KINDS),
  url: optionalText(500),
  deadline: optionalDate,
  fee: optionalFee,
  status: z.enum(SUBMISSION_STATUSES),
  notes: optionalText(2000),
};

export const SubmissionCreateSchema = z.object({
  ...submissionFields,
  kind: submissionFields.kind.default("other"),
  status: submissionFields.status.default("idea"),
});

export const SubmissionUpdateSchema = z.object(submissionFields).partial();

export type SubmissionCreateInput = z.infer<typeof SubmissionCreateSchema>;
export type SubmissionUpdateInput = z.infer<typeof SubmissionUpdateSchema>;

export interface ArtistSubmission {
  id: string;
  title: string;
  kind: SubmissionKind;
  url: string | null;
  deadline: string | null;
  /** Dollars, or null when free/unknown. */
  fee: number | null;
  status: SubmissionStatus;
  submittedAt: string | null;
  notes: string | null;
  updatedAt: string;
}

export function submissionFromRow(row: Record<string, unknown>): ArtistSubmission {
  const kind = SUBMISSION_KINDS.includes(row.kind as SubmissionKind) ? (row.kind as SubmissionKind) : "other";
  const status = SUBMISSION_STATUSES.includes(row.status as SubmissionStatus) ? (row.status as SubmissionStatus) : "idea";
  const cents = typeof row.fee_cents === "number" ? row.fee_cents : null;
  return {
    id: String(row.id),
    title: String(row.title ?? ""),
    kind,
    url: (row.url as string | null) ?? null,
    deadline: (row.deadline as string | null) ?? null,
    fee: cents === null ? null : cents / 100,
    status,
    submittedAt: (row.submitted_at as string | null) ?? null,
    notes: (row.notes as string | null) ?? null,
    updatedAt: String(row.updated_at ?? ""),
  };
}

/**
 * Validated input -> DB columns. Only keys the caller sent are included.
 * Moving to "submitted" stamps submitted_at.
 */
export function submissionRowFromInput(input: SubmissionUpdateInput, now = new Date()): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (input.title !== undefined) row.title = input.title;
  if (input.kind !== undefined) row.kind = input.kind;
  if (input.url !== undefined) row.url = input.url;
  if (input.deadline !== undefined) row.deadline = input.deadline;
  if (input.fee !== undefined) row.fee_cents = input.fee;
  if (input.status !== undefined) {
    row.status = input.status;
    if (input.status === "submitted") row.submitted_at = now.toISOString();
  }
  if (input.notes !== undefined) row.notes = input.notes;
  return row;
}

/** Days from today to the deadline (negative = passed). Null without a deadline. */
export function daysUntil(deadline: string | null, today = new Date()): number | null {
  if (!deadline) return null;
  const d = Date.parse(`${deadline}T00:00:00Z`);
  const t = Date.parse(`${today.toISOString().slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(d)) return null;
  return Math.round((d - t) / 86_400_000);
}

/**
 * Open submissions with a deadline from today through `withinDays`, soonest
 * first. Passed deadlines aren't "coming up"; they're missed.
 */
export function upcomingDeadlines(items: ArtistSubmission[], today = new Date(), withinDays = 14): ArtistSubmission[] {
  return items
    .filter((s) => OPEN_STATUSES.includes(s.status))
    .filter((s) => {
      const d = daysUntil(s.deadline, today);
      return d !== null && d >= 0 && d <= withinDays;
    })
    .sort((a, b) => String(a.deadline).localeCompare(String(b.deadline)));
}

/** "Free", "$25" or "$12.50". */
export function formatFee(fee: number | null): string {
  if (fee === null) return "Fee unknown";
  if (fee === 0) return "Free";
  return Number.isInteger(fee) ? `$${fee}` : `$${fee.toFixed(2)}`;
}

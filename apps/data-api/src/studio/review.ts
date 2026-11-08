/**
 * The review queue: every deliverable an agent submits is checked by code
 * (lib/rostr/verification.ts) against what the artist actually supplied,
 * then waits for the artist's approval. Pure functions, unit-tested.
 */
import { HUMAN_REVIEW_CRITERION } from "@/lib/rostr/pal";
import { DRAFT_CRITERIA, checkDraft, verifyCompletion, type VerificationCheck, type VerificationReceipt } from "@/lib/rostr/verification";

export const REVIEW_CRITERIA = [
  DRAFT_CRITERIA.nonEmpty,
  DRAFT_CRITERIA.noClaims,
  DRAFT_CRITERIA.numbersSourced,
  DRAFT_CRITERIA.claimsSourced,
  HUMAN_REVIEW_CRITERION,
] as const;

export type ReviewStatus = "pending" | "approved" | "changes_requested";

export interface ReviewItem {
  id: string;
  path: string;
  title: string;
  summary: string;
  agent: string;
  status: ReviewStatus;
  checks: VerificationCheck[];
  receipt: VerificationReceipt;
  note: string | null;
  createdAt: string;
  decidedAt: string | null;
}

export const DELIVERABLES_DIR = "/workspace/deliverables/";
export const APPROVED_DIR = "/workspace/approved/";
export const MAX_DELIVERABLE_CHARS = 12000;

/** Paths an agent may submit: files inside /workspace/deliverables only. */
export function isDeliverablePath(path: string): boolean {
  return path.startsWith(DELIVERABLES_DIR) && !path.includes("..") && /\.(md|txt|csv|json|html)$/i.test(path) && path.length < 300;
}

export function createReview(input: {
  id: string;
  path: string;
  title: string;
  summary: string;
  agent: string;
  content: string;
  sources: string;
  now?: Date;
}): ReviewItem {
  const checks = checkDraft(input.sources, input.content, REVIEW_CRITERIA, `file:${input.path}`);
  return {
    id: input.id,
    path: input.path,
    title: input.title.slice(0, 120),
    summary: input.summary.slice(0, 500),
    agent: input.agent,
    status: "pending",
    checks,
    receipt: verifyCompletion(`Deliverable ${input.path}`, REVIEW_CRITERIA, checks),
    note: null,
    createdAt: (input.now ?? new Date()).toISOString(),
    decidedAt: null,
  };
}

export function decideReview(item: ReviewItem, decision: "approve" | "request_changes", by: string, note: string | null, now = new Date()): ReviewItem {
  if (item.status !== "pending") throw new Error(`review is already ${item.status}`);
  if (decision === "request_changes") {
    return { ...item, status: "changes_requested", note: note?.slice(0, 1000) ?? null, decidedAt: now.toISOString() };
  }
  const human: VerificationCheck = { criterion: HUMAN_REVIEW_CRITERION, state: "passed", kind: "human_review", evidenceId: `human_review:${by}:${now.toISOString()}` };
  const checks = [...item.checks.filter((c) => c.criterion !== HUMAN_REVIEW_CRITERION), human];
  return {
    ...item,
    status: "approved",
    checks,
    receipt: verifyCompletion(`Deliverable ${item.path}`, REVIEW_CRITERIA, checks),
    note: note?.slice(0, 1000) ?? null,
    decidedAt: now.toISOString(),
  };
}

export function approvedPath(path: string): string {
  return APPROVED_DIR + path.slice(DELIVERABLES_DIR.length);
}

/** What counts as "the artist's facts" for the checker: their facts file
 * plus everything they typed in this conversation. Agent text never counts. */
export function artistSources(factsFile: string, userMessages: string[]): string {
  return [factsFile, ...userMessages].join("\n\n");
}

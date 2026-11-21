/**
 * Label HQ: the operating view of the artist's label, built from the system
 * of record (contacts + the agent's action log). Shown on Home.
 *
 *   pipeline         where every contact stands (to contact -> booked/placed)
 *   followUpsDue     people waiting on a follow-up, oldest first
 *   pendingApprovals things the team prepared that need the artist's OK
 *   recentActivity   what the team actually did, newest first
 *   deadlinesSoon    submissions due in the next 14 days, soonest first
 *
 * Pure and client-safe so it can be unit tested.
 */
import {
  CONTACT_STAGES,
  STAGE_LABELS,
  isFollowUpDue,
  type ArtistContact,
  type ContactStage,
} from "@/lib/contacts";
import { ACTION_TTL_MS, type ActionStatus } from "@/lib/integrations/actions";
import { OPEN_STATUSES, upcomingDeadlines, type ArtistSubmission } from "@/lib/submissions";

export interface HqAction {
  id: string;
  summary: string;
  app: string;
  status: ActionStatus;
  createdAt: string;
}

export interface PipelineStage {
  stage: ContactStage;
  label: string;
  count: number;
}

export interface HqView {
  totalContacts: number;
  pipeline: PipelineStage[];
  followUpsDue: ArtistContact[];
  pendingApprovals: HqAction[];
  recentActivity: HqAction[];
  deadlinesSoon: ArtistSubmission[];
  /** Submissions the artist still means to apply for. */
  openSubmissions: number;
  /** Completed actions in the supplied log window, not a send or full-period count. */
  completedActionsLast30Days: number;
  actionLogRows: number;
  /** True when there's nothing yet, so Home can show a starter prompt. */
  empty: boolean;
}

/** "Not a fit" is history, not pipeline, so it isn't shown as a column. */
const PIPELINE_STAGES = CONTACT_STAGES.filter((s) => s !== "dead");

export function buildHq(
  input: { contacts: ArtistContact[]; actions: HqAction[]; submissions?: ArtistSubmission[] },
  now = new Date(),
): HqView {
  const { contacts, actions } = input;
  const submissions = input.submissions ?? [];

  const pipeline = PIPELINE_STAGES.map((stage) => ({
    stage,
    label: STAGE_LABELS[stage],
    count: contacts.filter((c) => c.stage === stage).length,
  }));

  const followUpsDue = contacts
    .filter((c) => isFollowUpDue(c, now))
    .sort((a, b) => String(a.nextFollowUp).localeCompare(String(b.nextFollowUp)))
    .slice(0, 5);

  const fresh = (a: HqAction) => {
    const t = Date.parse(a.createdAt);
    return Number.isFinite(t) && t <= now.getTime() && now.getTime() - t <= ACTION_TTL_MS;
  };
  const byNewest = (a: HqAction, b: HqAction) => b.createdAt.localeCompare(a.createdAt);

  const pendingApprovals = actions.filter((a) => a.status === "pending" && fresh(a)).sort(byNewest).slice(0, 5);
  const recentActivity = actions
    .filter((a) => a.status === "done" || a.status === "failed")
    .sort(byNewest)
    .slice(0, 5);

  const monthAgo = now.getTime() - 30 * 24 * 60 * 60 * 1000;
  const completedActionsLast30Days = actions.filter((a) => a.status === "done" && Date.parse(a.createdAt) >= monthAgo && Date.parse(a.createdAt) <= now.getTime()).length;

  return {
    totalContacts: contacts.length,
    pipeline,
    followUpsDue,
    pendingApprovals,
    recentActivity,
    completedActionsLast30Days,
    actionLogRows: actions.length,
    deadlinesSoon: upcomingDeadlines(submissions, now).slice(0, 5),
    openSubmissions: submissions.filter((s) => OPEN_STATUSES.includes(s.status)).length,
    empty: contacts.length === 0 && actions.length === 0 && submissions.length === 0,
  };
}

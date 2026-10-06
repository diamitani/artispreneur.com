/**
 * Label HQ: the operating view of the artist's label, built from the system
 * of record (contacts + the agent's action log). Shown on Home.
 *
 *   pipeline         where every contact stands (to contact -> booked/placed)
 *   followUpsDue     people waiting on a follow-up, oldest first
 *   pendingApprovals things the team prepared that need the artist's OK
 *   recentActivity   what the team actually did, newest first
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
  /** Pitches that went out in the last 30 days (from the action log). */
  sentLast30Days: number;
  /** True when there's nothing yet, so Home can show a starter prompt. */
  empty: boolean;
}

/** "Not a fit" is history, not pipeline, so it isn't shown as a column. */
const PIPELINE_STAGES = CONTACT_STAGES.filter((s) => s !== "dead");

export function buildHq(input: { contacts: ArtistContact[]; actions: HqAction[] }, now = new Date()): HqView {
  const { contacts, actions } = input;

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
    return Number.isFinite(t) && now.getTime() - t <= ACTION_TTL_MS;
  };
  const byNewest = (a: HqAction, b: HqAction) => b.createdAt.localeCompare(a.createdAt);

  const pendingApprovals = actions.filter((a) => a.status === "pending" && fresh(a)).sort(byNewest).slice(0, 5);
  const recentActivity = actions
    .filter((a) => a.status === "done" || a.status === "failed")
    .sort(byNewest)
    .slice(0, 5);

  const monthAgo = now.getTime() - 30 * 24 * 60 * 60 * 1000;
  const sentLast30Days = actions.filter((a) => a.status === "done" && Date.parse(a.createdAt) >= monthAgo).length;

  return {
    totalContacts: contacts.length,
    pipeline,
    followUpsDue,
    pendingApprovals,
    recentActivity,
    sentLast30Days,
    empty: contacts.length === 0 && actions.length === 0,
  };
}

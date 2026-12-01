/**
 * Server side of app actions: queue an outward action for approval, and run
 * it once the artist approves. Table: agent_actions (migration 023).
 *
 * The model can only ever *propose* a write. Running it happens here, from
 * the approval route, after the signed-in owner presses Approve. A row moves
 * pending -> running exactly once (compare-and-set on status), so a double
 * click or a replayed request can never send the same email twice.
 */
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { executeTool, listConnectedAccounts } from "@/lib/composio";
import {
  compactResult,
  approvalBinding, actionArguments, actionWords,
  followUpDate,
  nextStatus,
  type ActionStatus,
  type Decision,
} from "@/lib/integrations/actions";

const TABLE = "agent_actions";

export interface AgentActionRow {
  id: string;
  user_id: string;
  tool_slug: string;
  toolkit_slug: string;
  summary: string;
  arguments: Record<string, unknown>;
  status: ActionStatus;
  result: unknown;
  error: string | null;
  contact_id: string | null;
  desk_id: string | null;
  created_at: string;
  decided_at: string | null;
  completed_at: string | null;
}

/** Postgres "relation does not exist" or PostgREST schema-cache miss. */
export function isMissingTable(error: { code?: string } | null | undefined): boolean {
  return error?.code === "42P01" || error?.code === "PGRST205";
}

export async function createPendingAction(
  sb: SupabaseClient,
  input: {
    userId: string;
    toolSlug: string;
    toolkitSlug: string;
    summary: string;
    args: Record<string, unknown>;
    connectedAccountId: string;
    contactId?: string | null;
    deskId?: string | null;
  },
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  if (!input.connectedAccountId || "__approval" in input.args || JSON.stringify(input.args).length > 20_000) return { ok: false, error: "Action needs one selected account and complete inputs under 20,000 characters." };
  const { data, error } = await sb
    .from(TABLE)
    .insert({
      user_id: input.userId,
      tool_slug: input.toolSlug,
      toolkit_slug: input.toolkitSlug,
      summary: input.summary.slice(0, 300),
      arguments: { ...input.args, __approval: { version: 1, accountId: input.connectedAccountId } },
      contact_id: input.contactId ?? null,
      desk_id: input.deskId ?? null,
    })
    .select("id")
    .single();
  if (error || !data) {
    if (isMissingTable(error)) {
      return { ok: false, error: "Approvals aren't set up yet (database migration 023 hasn't been run)." };
    }
    console.error("[agent_actions] create:", error?.message ?? "no row");
    return { ok: false, error: "Couldn't queue the action for approval." };
  }
  return { ok: true, id: String(data.id) };
}

export async function getOwnedAction(
  sb: SupabaseClient,
  userId: string,
  id: string,
): Promise<{ row: AgentActionRow | null; error: { code?: string; message?: string } | null }> {
  const { data, error } = await sb
    .from(TABLE)
    .select("*")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  return { row: (data as AgentActionRow | null) ?? null, error };
}

export type DecideOutcome =
  | { ok: true; row: AgentActionRow }
  | { ok: false; status: 404 | 409 | 410 | 502 | 503; error: string };

/**
 * Apply the artist's decision. Approve runs the action through Composio and
 * records the result; cancel just closes it. Ownership is checked on every
 * query (user_id), and the status change is a compare-and-set.
 */
export async function decideAction(
  sb: SupabaseClient,
  userId: string,
  id: string,
  decision: Decision,
  now = new Date(),
): Promise<DecideOutcome> {
  const { row, error } = await getOwnedAction(sb, userId, id);
  if (error) {
    if (isMissingTable(error)) return { ok: false, status: 503, error: "Approvals aren't set up yet." };
    return { ok: false, status: 502, error: "Couldn't load that action." };
  }
  if (!row) return { ok: false, status: 404, error: "Action not found." };

  const move = nextStatus({ status: row.status, createdAt: row.created_at }, decision, now);
  if (!move.ok) {
    if (move.reason === "expired") {
      await sb.from(TABLE).update({ status: "expired", decided_at: now.toISOString() })
        .eq("id", id).eq("user_id", userId).eq("status", "pending");
      return { ok: false, status: 410, error: "This request expired. Ask the agent to set it up again." };
    }
    return { ok: false, status: 409, error: `This action was already ${row.status}.` };
  }

  const binding = approvalBinding(row.arguments ?? {});
  if (decision === "approve") {
    if (!binding) return { ok: false, status: 409, error: "This older request has no selected account. Cancel it and ask for a new review." };
    const accounts = await listConnectedAccounts(userId);
    if (!accounts.configured || accounts.error) return { ok: false, status: 503, error: "Could not verify the selected app account. Nothing was run." };
    if (!accounts.accounts.some(a => a.id === binding.accountId && a.toolkit_slug === row.toolkit_slug && a.status.toUpperCase() === "ACTIVE")) return { ok: false, status: 409, error: "The selected app account is no longer active. Create a new request." };
  }

  // Compare-and-set: only the request that flips it from pending wins.
  const { data: claimed, error: claimError } = await sb
    .from(TABLE)
    .update({ status: move.status, decided_at: now.toISOString() })
    .eq("id", id)
    .eq("user_id", userId)
    .eq("status", "pending")
    .select("*")
    .maybeSingle();
  if (claimError) return { ok: false, status: 502, error: "Couldn't update that action." };
  if (!claimed) return { ok: false, status: 409, error: "This action was already handled." };
  if (move.status === "cancelled") return { ok: true, row: claimed as AgentActionRow };

  const run = await executeTool(userId, row.tool_slug, { args: actionArguments(row.arguments ?? {}), connectedAccountId: binding!.accountId });
  const finishedAt = new Date().toISOString();
  const update = !run.configured
    ? { status: "failed", error: "App connections aren't switched on for this site.", completed_at: finishedAt }
    : run.ok
      ? { status: "done", result: compactResult(run.data, 4000), error: null, completed_at: finishedAt }
      : { status: "failed", error: run.error.slice(0, 1000), completed_at: finishedAt };
  const { data: finished } = await sb
    .from(TABLE)
    .update(update)
    .eq("id", id)
    .eq("user_id", userId)
    .select("*")
    .maybeSingle();

  // CRM: a pitch that went out moves the contact to "pitched" with a follow-up.
  if (update.status === "done" && row.contact_id && row.toolkit_slug === "gmail" && ["SEND", "REPLY", "FORWARD"].includes(actionWords(row.tool_slug, row.toolkit_slug)[0])) {
    await markContactPitched(sb, userId, row.contact_id, new Date()).catch((e) =>
      console.error("[agent_actions] contact update:", e instanceof Error ? e.message : e),
    );
  }

  return { ok: true, row: ((finished as AgentActionRow | null) ?? { ...claimed, ...update }) as AgentActionRow };
}

/**
 * After a successful outreach send: stage -> pitched, stamp last contacted,
 * and set a follow-up 7 days out unless one is already planned. Contacts that
 * already replied or closed keep their stage.
 */
export async function markContactPitched(
  sb: SupabaseClient,
  userId: string,
  contactId: string,
  now: Date,
): Promise<void> {
  const { data: contact } = await sb
    .from("artist_contacts")
    .select("id, stage, next_follow_up")
    .eq("id", contactId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!contact) return;
  const keepStage = contact.stage === "replied" || contact.stage === "won" || contact.stage === "dead";
  await sb
    .from("artist_contacts")
    .update({
      ...(keepStage ? {} : { stage: "pitched" }),
      last_contacted_at: now.toISOString(),
      ...(contact.next_follow_up ? {} : { next_follow_up: followUpDate(now) }),
      updated_at: now.toISOString(),
    })
    .eq("id", contactId)
    .eq("user_id", userId);
}

/** The artist's latest actions (for the activity list). */
export async function listRecentActions(
  sb: SupabaseClient,
  userId: string,
  limit = 20,
): Promise<{ rows: AgentActionRow[]; missing: boolean }> {
  const { data, error } = await sb
    .from(TABLE)
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) return { rows: [], missing: isMissingTable(error) };
  return { rows: (data ?? []) as AgentActionRow[], missing: false };
}

/**
 * Agent tools for the artist's connected apps and contacts CRM.
 *
 *   find_app_actions  what can I do in the artist's connected apps?
 *   run_app_action    do it. Reads run now; sends/posts/changes wait for
 *                     the artist to press Approve (see lib/integrations).
 *   manage_contacts   read and update the artist's contacts (the CRM), the
 *                     system of record for every booker, curator and editor.
 *
 * All three are scoped to the signed-in artist on the server. The model never
 * sees credentials and can never skip the approval step for a write.
 */
import { tool } from "ai";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  activeToolkitSlugs,
  executeTool,
  getTool,
  listConnectedAccounts,
  listTools,
} from "@/lib/composio";
import { confirmField, gateWrite, type WriteTurn } from "./write-gate";
import {
  classifyAction,
  compactInputSchema,
  compactResult,
  humanizeSlug,
  isValidToolSlug,
  isValidToolkitSlug,
  previewArgs,
} from "@/lib/integrations/actions";
import { createPendingAction, isMissingTable } from "@/lib/integrations/server";
import {
  CONTACT_ROLES,
  CONTACT_STAGES,
  ContactCreateSchema,
  ContactUpdateSchema,
  MAX_CONTACTS_PER_USER,
  contactFromRow,
  isFollowUpDue,
  rowFromInput,
} from "@/lib/contacts";
import {
  MAX_SUBMISSIONS_PER_USER,
  SUBMISSION_KINDS,
  SUBMISSION_STATUSES,
  SubmissionCreateSchema,
  SubmissionUpdateSchema,
  submissionFromRow,
  submissionRowFromInput,
  upcomingDeadlines,
} from "@/lib/submissions";

export const FIND_APP_ACTIONS_TOOL_NAME = "find_app_actions";
export const RUN_APP_ACTION_TOOL_NAME = "run_app_action";
export const CONTACTS_TOOL_NAME = "manage_contacts";
export const SUBMISSIONS_TOOL_NAME = "manage_submissions";

export interface AppToolContext {
  userId: string;
  /** Needed to queue writes for approval and for the CRM. Null = reads only. */
  sb: SupabaseClient | null;
  deskId: string | null;
}

const CONNECT_URL = "/app/connections";
const NOT_ON = { configured: false, note: "App connections aren't switched on for this site yet. Do the work in chat instead (drafts, documents)." };

async function connectedSlugs(userId: string): Promise<string[] | null> {
  const res = await listConnectedAccounts(userId);
  if (!res.configured) return null;
  return activeToolkitSlugs(res.accounts);
}

export function createFindAppActionsTool(ctx: AppToolContext) {
  return tool({
    description:
      "Find actions you can take in the artist's connected apps (Gmail, Google Drive, Calendar, Sheets, Instagram, Spotify, Notion, Slack and hundreds more). " +
      "Call this before run_app_action to get the exact action slug and its inputs. Returns which apps are connected; if the app you need isn't, tell the artist to connect it at /app/connections (one click).",
    inputSchema: z.object({
      task: z.string().min(2).max(200).describe("What you want to do, in plain words, e.g. 'send an email', 'find emails from venues', 'create calendar event'."),
      app: z.string().max(60).optional().describe("Limit to one app by slug, e.g. 'gmail', 'googlecalendar', 'googledrive'. Omit to search all connected apps."),
    }),
    execute: async ({ task, app }) => {
      const accountList = await listConnectedAccounts(ctx.userId);
      if (!accountList.configured) return NOT_ON;
      if (accountList.error) return { error: accountList.error };
      const connected = activeToolkitSlugs(accountList.accounts);
      if (connected === null) return NOT_ON;
      if (connected.length === 0) {
        return {
          connected_apps: [],
          note: `The artist hasn't connected any apps yet. Explain what connecting would let you do for this task, and send them to ${CONNECT_URL}.`,
        };
      }
      const wanted = app ? app.trim().toLowerCase() : null;
      if (wanted && (!isValidToolkitSlug(wanted) || !connected.includes(wanted))) {
        return {
          connected_apps: connected,
          note: `"${app}" isn't connected. Ask the artist to connect it at ${CONNECT_URL}, or use one of the connected apps.`,
        };
      }
      const apps = wanted ? [wanted] : connected.slice(0, 6);
      const lists = await Promise.all(apps.map((slug) => listTools({ toolkitSlug: slug, query: task, limit: wanted ? 10 : 5 })));
      const actions = lists
        .flatMap((l) => (l.configured ? l.tools : []))
        .slice(0, 14)
        .map((t) => ({
          action: t.slug,
          app: t.toolkitSlug,
          name: t.name || humanizeSlug(t.slug, t.toolkitSlug),
          what_it_does: t.description.slice(0, 220),
          kind: classifyAction(t) === "read" ? "read (runs now)" : "needs the artist's approval",
          inputs: compactInputSchema(t.inputSchema).fields,
        }));
      return {
        connected_apps: connected,
        accounts: accountList.accounts.filter(a => a.status.toUpperCase() === "ACTIVE").map(a => ({id:a.id, app:a.toolkit_slug, alias:a.alias})),
        actions,
        note:
          actions.length === 0
            ? "No matching actions. Try different words, or another connected app."
            : "Pick the best action and call run_app_action with its slug and arguments. Fill required inputs from the artist's record and the conversation; ask if anything required is missing. Never invent email addresses.",
      };
    },
  });
}

export function createRunAppActionTool(ctx: AppToolContext) {
  return tool({
    description:
      "Run an action in one of the artist's connected apps, using an action slug from find_app_actions. " +
      "Reading (searching an inbox, listing events, reading a file) runs immediately. " +
      "Anything that sends, posts, creates, changes or deletes is NOT run by you: it becomes an approval card the artist must press Approve on. " +
      "After a write, tell the artist it's ready for their approval. Never say it was sent until they approve.",
    inputSchema: z.object({
      action: z.string().min(3).max(120).describe("Action slug from find_app_actions, e.g. 'GMAIL_SEND_EMAIL'."),
      connected_account_id: z.string().max(200).optional().describe("Exact account id from discovery. Required when more than one account is active for this app."),
      arguments: z.record(z.string(), z.unknown()).describe("The action's inputs, as named in find_app_actions."),
      summary: z.string().min(3).max(200).describe("One plain line the artist approves, e.g. 'Email booking pitch to Sam at The Hideout'."),
      contact_id: z.string().uuid().optional().describe("For outreach: the manage_contacts id of the person this goes to. When the send is approved and succeeds, that contact moves to 'pitched' with a follow-up date."),
    }),
    execute: async ({ action, arguments: args, summary, contact_id, connected_account_id }) => {
      if (!isValidToolSlug(action)) return { error: "That isn't a valid action slug. Call find_app_actions first." };
      const [listed, found] = await Promise.all([listConnectedAccounts(ctx.userId), getTool(action)]);
      if (!listed.configured || !found.configured) return NOT_ON;
      if (listed.error) return { error: listed.error };
      const def = found.tool;
      if (!def) return { error: "Unknown action. Call find_app_actions first." };
      const matches = listed.accounts.filter(a => a.toolkit_slug === def.toolkitSlug && a.status.toUpperCase() === "ACTIVE");
      const selected = connected_account_id ? matches.find(a => a.id === connected_account_id) : matches.length === 1 ? matches[0] : undefined;
      if (!selected) return { error: "Choose one active account before running this action.", accounts: matches.map(a => ({ id: a.id, alias: a.alias, app: a.toolkit_slug })) };

      if (classifyAction(def) === "read") {
        const run = await executeTool(ctx.userId, action, { args, connectedAccountId: selected.id });
        if (!run.configured) return NOT_ON;
        if (!run.ok) return { kind: "read", app: def.toolkitSlug, action, ok: false, error: run.error };
        return { kind: "read", app: def.toolkitSlug, app_name: def.toolkitName, action, ok: true, data: compactResult(run.data) };
      }

      // Write: queue it. The artist's Approve press is what runs it.
      if (!ctx.sb) {
        return { error: "Sending and posting need approvals, which need the database. Draft it in chat for the artist to send themselves." };
      }
      let contactId: string | null = null;
      if (contact_id) {
        const { data } = await ctx.sb.from("artist_contacts").select("id").eq("id", contact_id).eq("user_id", ctx.userId).maybeSingle();
        contactId = data ? String(data.id) : null;
      }
      const queued = await createPendingAction(ctx.sb, {
        userId: ctx.userId,
        toolSlug: action,
        connectedAccountId: selected.id,
        toolkitSlug: def.toolkitSlug,
        summary,
        args,
        contactId,
        deskId: ctx.deskId,
      });
      if (!queued.ok) return { error: queued.error };
      return {
        needs_approval: true,
        action_id: queued.id,
        app: def.toolkitSlug,
        app_name: def.toolkitName || def.toolkitSlug,
        action,
        action_name: def.name || humanizeSlug(action, def.toolkitSlug),
        summary,
        arguments: [{ key: "selected account", value: selected.alias ? `${selected.alias} (${selected.id})` : selected.id }, ...previewArgs(args)],
        linked_contact: contactId !== null,
        note: "Shown to the artist as an approval card. Nothing has been sent yet. Tell them it's ready to review and approve, and don't queue the same action again.",
      };
    },
  });
}

/* ------------------------------------------------------------------ */
/* Contacts CRM                                                          */
/* ------------------------------------------------------------------ */

const contactInput = z.object({
  name: z.string().max(120).optional(),
  role: z.enum(CONTACT_ROLES).optional().describe("booker, press, curator, label, collaborator or other"),
  email: z.string().max(200).optional(),
  url: z.string().max(500).optional(),
  stage: z.enum(CONTACT_STAGES).optional().describe("to_contact, pitched, replied, won (booked/placed) or dead (not a fit)"),
  notes: z.string().max(2000).optional(),
  nextFollowUp: z.string().max(10).optional().describe("YYYY-MM-DD"),
});

/** Escape LIKE wildcards so a search for "100%" matches literally. */
function likePattern(q: string): string {
  return `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

export function createContactsTool(ctx: { sb: SupabaseClient; userId: string } & WriteTurn) {
  const table = "artist_contacts";
  const notReady = { error: "The contacts list isn't set up yet (database migration 021). Keep a list in a document for now." };
  return tool({
    description:
      "The artist's contacts (their CRM): every booker, journalist, curator, label and collaborator they work with, and where each one stands. " +
      "Use it as the source of truth: check it before outreach (who was already pitched, who is due a follow-up), add people the artist wants to reach, and update stages when things happen. " +
      "Actions: list (optional query, stage, due_only), add (contact), update (id + contact fields). " +
      "add and update change the account, so they're two-turn: call without confirm to propose, ask the artist \"Go ahead?\", then repeat the same call with confirm=true after they agree.",
    inputSchema: z.object({
      action: z.enum(["list", "add", "update"]),
      query: z.string().max(80).optional().describe("list: name contains this text"),
      stage: z.enum(CONTACT_STAGES).optional().describe("list: only this stage"),
      due_only: z.boolean().optional().describe("list: only contacts whose follow-up is due"),
      id: z.string().uuid().optional().describe("update: the contact's id"),
      contact: contactInput.optional().describe("add/update: the fields to set"),
      confirm: z.boolean().optional().describe(confirmField),
    }),
    execute: async ({ action, query, stage, due_only, id, contact, confirm }) => {
      if (action === "list") {
        let q = ctx.sb.from(table).select("*").eq("user_id", ctx.userId).order("updated_at", { ascending: false }).limit(100);
        if (stage) q = q.eq("stage", stage);
        if (query?.trim()) q = q.ilike("name", likePattern(query.trim()));
        const { data, error } = await q;
        if (error) return isMissingTable(error) ? notReady : { error: "Couldn't load contacts." };
        let rows = (data ?? []).map(contactFromRow);
        if (due_only) rows = rows.filter((c) => isFollowUpDue(c));
        return { count: rows.length, contacts: rows.slice(0, 50) };
      }

      if (action === "add") {
        const parsed = ContactCreateSchema.safeParse(contact ?? {});
        if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Contact is invalid." };
        if (parsed.data.email) {
          const { data: existing } = await ctx.sb.from(table).select("*").eq("user_id", ctx.userId).ilike("email", parsed.data.email.replace(/[\\%_]/g, (c) => `\\${c}`)).limit(1);
          if (existing && existing.length > 0) {
            return { duplicate: true, contact: contactFromRow(existing[0]), note: "Already in contacts. Update it instead of adding again." };
          }
        }
        const { count, error: countError } = await ctx.sb.from(table).select("id", { count: "exact", head: true }).eq("user_id", ctx.userId);
        if (countError) return isMissingTable(countError) ? notReady : { error: "Couldn't save the contact." };
        if ((count ?? 0) >= MAX_CONTACTS_PER_USER) return { error: `The contacts list is full (${MAX_CONTACTS_PER_USER}).` };
        const who = [parsed.data.name, parsed.data.role].filter(Boolean).join(", ");
        const gated = await gateWrite(ctx, `${CONTACTS_TOOL_NAME}:add`, parsed.data, `I'll add ${who || "this contact"} to your contacts.`, confirm);
        if (gated) return gated;
        const { data, error } = await ctx.sb.from(table).insert({ ...rowFromInput(parsed.data), user_id: ctx.userId }).select("*").single();
        if (error || !data) return isMissingTable(error) ? notReady : { error: "Couldn't save the contact." };
        return { ok: true, changed: true, added: true, contact: contactFromRow(data), view_at: "/app/workspace?tab=contacts" };
      }

      if (!id) return { error: "update needs the contact's id (list first)." };
      const parsed = ContactUpdateSchema.safeParse(contact ?? {});
      if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Contact is invalid." };
      const changes = rowFromInput(parsed.data);
      if (Object.keys(changes).length === 0) return { error: "Nothing to update." };
      const found = await ctx.sb.from(table).select("name").eq("id", id).eq("user_id", ctx.userId).maybeSingle();
      if (found.error) return isMissingTable(found.error) ? notReady : { error: "Couldn't update the contact." };
      if (!found.data) return { error: "Contact not found." };
      const gated = await gateWrite(ctx, `${CONTACTS_TOOL_NAME}:update`, { id, ...parsed.data },
        `I'll update ${found.data.name || "this contact"} (${Object.keys(parsed.data).join(", ")}).`, confirm);
      if (gated) return gated;
      const { data, error } = await ctx.sb
        .from(table)
        .update({ ...changes, updated_at: new Date().toISOString() })
        .eq("id", id)
        .eq("user_id", ctx.userId)
        .select("*")
        .maybeSingle();
      if (error) return isMissingTable(error) ? notReady : { error: "Couldn't update the contact." };
      if (!data) return { error: "Contact not found." };
      return { ok: true, changed: true, updated: true, contact: contactFromRow(data), view_at: "/app/workspace?tab=contacts" };
    },
  });
}

/* ------------------------------------------------------------------ */
/* Submissions tracker                                                  */
/* ------------------------------------------------------------------ */

const submissionInput = z.object({
  title: z.string().max(160).optional().describe("The opportunity, e.g. 'SXSW 2027 showcase'"),
  kind: z.enum(SUBMISSION_KINDS).optional().describe("festival, showcase, contest, playlist, blog, radio, grant, sync or other"),
  url: z.string().max(500).optional().describe("Where to apply"),
  deadline: z.string().max(10).optional().describe("YYYY-MM-DD"),
  fee: z.number().min(0).max(10000).optional().describe("Entry fee in dollars (0 = free). Only a fee the artist or the official page states."),
  status: z.enum(SUBMISSION_STATUSES).optional().describe("idea, preparing, submitted, accepted, declined or withdrawn"),
  notes: z.string().max(2000).optional(),
});

export function createSubmissionsTool(ctx: { sb: SupabaseClient; userId: string } & WriteTurn) {
  const table = "artist_submissions";
  const notReady = { error: "The submissions tracker isn't set up yet (database migration 026). Keep a list in a document for now." };
  return tool({
    description:
      "The artist's submissions tracker: festivals, showcases, contests, playlist and blog submissions, radio, grants and sync briefs, with deadlines, fees and status. " +
      "Check it before suggesting opportunities (skip what's already tracked), add the ones the artist wants to go for, and update status as they apply. " +
      "Actions: list (optional upcoming_only for deadlines in the next 14 days), add (submission), update (id + fields). " +
      "Never invent deadlines or fees; only record what the artist or the official page states. The artist submits each form themselves and pays any fee themselves. " +
      "This is NOT the roadmap (use add_roadmap_step for that). add and update are two-turn: propose without confirm, ask \"Go ahead?\", then repeat with confirm=true after they agree.",
    inputSchema: z.object({
      action: z.enum(["list", "add", "update"]),
      upcoming_only: z.boolean().optional().describe("list: only open items with a deadline in the next 14 days"),
      id: z.string().uuid().optional().describe("update: the submission's id"),
      submission: submissionInput.optional().describe("add/update: the fields to set"),
      confirm: z.boolean().optional().describe(confirmField),
    }),
    execute: async ({ action, upcoming_only, id, submission, confirm }) => {
      if (action === "list") {
        const { data, error } = await ctx.sb
          .from(table)
          .select("*")
          .eq("user_id", ctx.userId)
          .order("updated_at", { ascending: false })
          .limit(200);
        if (error) return isMissingTable(error) ? notReady : { error: "Couldn't load submissions." };
        let rows = (data ?? []).map(submissionFromRow);
        if (upcoming_only) rows = upcomingDeadlines(rows);
        return { count: rows.length, submissions: rows.slice(0, 50) };
      }

      if (action === "add") {
        const parsed = SubmissionCreateSchema.safeParse(submission ?? {});
        if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Submission is invalid." };
        const { count, error: countError } = await ctx.sb.from(table).select("id", { count: "exact", head: true }).eq("user_id", ctx.userId);
        if (countError) return isMissingTable(countError) ? notReady : { error: "Couldn't save the submission." };
        if ((count ?? 0) >= MAX_SUBMISSIONS_PER_USER) return { error: `The tracker is full (${MAX_SUBMISSIONS_PER_USER}).` };
        const gated = await gateWrite(ctx, `${SUBMISSIONS_TOOL_NAME}:add`, parsed.data,
          `I'll add "${parsed.data.title ?? "this opportunity"}"${parsed.data.deadline ? ` (deadline ${parsed.data.deadline})` : ""} to your submissions tracker.`, confirm);
        if (gated) return gated;
        const { data, error } = await ctx.sb
          .from(table)
          .insert({ ...submissionRowFromInput(parsed.data), user_id: ctx.userId })
          .select("*")
          .single();
        if (error || !data) return isMissingTable(error) ? notReady : { error: "Couldn't save the submission." };
        return { ok: true, changed: true, added: true, submission: submissionFromRow(data), view_at: "/app/workspace?tab=submissions" };
      }

      if (!id) return { error: "update needs the submission's id (list first)." };
      const parsed = SubmissionUpdateSchema.safeParse(submission ?? {});
      if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Submission is invalid." };
      const changes = submissionRowFromInput(parsed.data);
      if (Object.keys(changes).length === 0) return { error: "Nothing to update." };
      const found = await ctx.sb.from(table).select("title").eq("id", id).eq("user_id", ctx.userId).maybeSingle();
      if (found.error) return isMissingTable(found.error) ? notReady : { error: "Couldn't update the submission." };
      if (!found.data) return { error: "Submission not found." };
      const gated = await gateWrite(ctx, `${SUBMISSIONS_TOOL_NAME}:update`, { id, ...parsed.data },
        `I'll update "${found.data.title || "this submission"}" (${Object.keys(parsed.data).join(", ")}).`, confirm);
      if (gated) return gated;
      const { data, error } = await ctx.sb
        .from(table)
        .update({ ...changes, updated_at: new Date().toISOString() })
        .eq("id", id)
        .eq("user_id", ctx.userId)
        .select("*")
        .maybeSingle();
      if (error) return isMissingTable(error) ? notReady : { error: "Couldn't update the submission." };
      if (!data) return { error: "Submission not found." };
      return { ok: true, changed: true, updated: true, submission: submissionFromRow(data), view_at: "/app/workspace?tab=submissions" };
    },
  });
}

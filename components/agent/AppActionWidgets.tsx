"use client";

import { makeAssistantToolUI } from "@assistant-ui/react";
import {
  AddressBook,
  CalendarCheck,
  CheckCircle,
  MagnifyingGlass,
  PaperPlaneTilt,
  Plug,
  SpinnerGap,
  WarningCircle,
  XCircle,
} from "@phosphor-icons/react/dist/ssr";
import { useCallback, useEffect, useState } from "react";

/* ------------------------------------------------------------------ */
/* Shared chip                                                          */
/* ------------------------------------------------------------------ */

function Chip({ running, icon, children }: { running: boolean; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="my-2 flex w-fit max-w-full items-center gap-2 rounded-full border border-line bg-muted px-3 py-1.5 text-xs text-ink-soft">
      {running ? <SpinnerGap className="size-3.5 animate-spin text-brand" weight="bold" /> : icon}
      <span className="truncate">{children}</span>
    </div>
  );
}

/** Plain app names for chips: "googlecalendar" -> "Google Calendar". */
const APP_NAMES: Record<string, string> = {
  gmail: "Gmail",
  googledrive: "Google Drive",
  googlecalendar: "Google Calendar",
  googlesheets: "Google Sheets",
  googledocs: "Google Docs",
  googleslides: "Google Slides",
  instagram: "Instagram",
  spotify: "Spotify",
  youtube: "YouTube",
  tiktok: "TikTok",
  notion: "Notion",
  slack: "Slack",
  mailchimp: "Mailchimp",
  dropbox: "Dropbox",
  one_drive: "OneDrive",
  canva: "Canva",
};

export function appName(slug?: string | null, fallback?: string | null): string {
  if (fallback) return fallback;
  if (!slug) return "your app";
  return APP_NAMES[slug] ?? slug.charAt(0).toUpperCase() + slug.slice(1);
}

/* ------------------------------------------------------------------ */
/* find_app_actions                                                     */
/* ------------------------------------------------------------------ */

interface FindArgs {
  task?: string;
  app?: string;
}
interface FindResult {
  connected_apps?: string[];
  actions?: unknown[];
  configured?: boolean;
}

export const FindAppActionsToolUI = makeAssistantToolUI<FindArgs, FindResult>({
  toolName: "find_app_actions",
  render: ({ args, result, status }) => {
    const running = status?.type === "running" || !result;
    const where = args?.app ? appName(args.app) : "your apps";
    if (!running && result?.connected_apps && result.connected_apps.length === 0) {
      return (
        <div className="my-2 flex w-fit max-w-full items-center gap-2 rounded-full border border-line bg-muted px-3 py-1.5 text-xs text-ink-soft">
          <Plug className="size-3.5 text-brand" weight="bold" />
          <span>No apps connected yet ·</span>
          <a href="/app/connections" className="font-semibold text-brand hover:underline">
            Connect apps
          </a>
        </div>
      );
    }
    return (
      <Chip running={running} icon={<MagnifyingGlass className="size-3.5 text-brand" weight="bold" />}>
        {running ? <>Looking through {where}…</> : <>Checked {where}{Array.isArray(result?.actions) ? ` · ${result.actions.length} ways to do it` : ""}</>}
      </Chip>
    );
  },
});

/* ------------------------------------------------------------------ */
/* run_app_action: read chip, or the approval card for anything outward */
/* ------------------------------------------------------------------ */

interface RunArgs {
  action?: string;
  summary?: string;
}

interface ArgPreview {
  key: string;
  value: string;
}

interface RunResult {
  kind?: "read";
  ok?: boolean;
  app?: string;
  app_name?: string;
  needs_approval?: boolean;
  action_id?: string;
  action_name?: string;
  summary?: string;
  arguments?: ArgPreview[];
  linked_contact?: boolean;
  error?: string;
}

type CardStatus = "pending" | "running" | "done" | "failed" | "cancelled" | "expired";

interface ActionView {
  status: CardStatus;
  error: string | null;
  arguments?: ArgPreview[];
}

function ApprovalCard({ result }: { result: RunResult }) {
  const id = result.action_id!;
  const [view, setView] = useState<ActionView>({ status: "pending", error: null });
  const [busy, setBusy] = useState<"approve" | "cancel" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  // After a reload the card must show what really happened, not "pending".
  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/agent/actions/${encodeURIComponent(id)}`, { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data?.action) setView({ status: data.action.status, error: data.action.error ?? null, arguments: data.action.arguments });
    } catch {
      /* keep the optimistic pending state; the buttons still work */
    }
  }, [id]);
  useEffect(() => {
    load();
  }, [load]);

  async function decide(decision: "approve" | "cancel") {
    setBusy(decision);
    setProblem(null);
    if (decision === "approve") setView({ status: "running", error: null });
    try {
      const res = await fetch(`/api/agent/actions/${encodeURIComponent(id)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      const data = await res.json();
      if (res.ok && data?.action) {
        setView({ status: data.action.status, error: data.action.error ?? null, arguments: data.action.arguments });
      } else {
        setProblem(typeof data?.error === "string" ? data.error : "That didn't go through. Try again.");
        await load();
      }
    } catch {
      setProblem("Couldn't reach the server. Check your connection and try again.");
      await load();
    } finally {
      setBusy(null);
    }
  }

  const reviewedArgs = view.arguments ?? [];
  const name = appName(result.app, result.app_name);
  const done = view.status === "done";
  const closed = view.status === "cancelled" || view.status === "expired";
  const failed = view.status === "failed";

  return (
    <div className="my-3 w-full max-w-lg overflow-hidden rounded-ap border border-line bg-card shadow-ap">
      <div className="flex items-start gap-3 p-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-ap bg-ink text-white">
          {view.status === "running" ? (
            <SpinnerGap className="size-5 animate-spin" weight="bold" />
          ) : done ? (
            <CheckCircle className="size-5 text-gold" weight="fill" />
          ) : failed ? (
            <WarningCircle className="size-5 text-gold" weight="fill" />
          ) : closed ? (
            <XCircle className="size-5" weight="fill" />
          ) : (
            <PaperPlaneTilt className="size-5" weight="duotone" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
            {done ? `Done in ${name}` : failed ? `${name} couldn't do it` : closed ? (view.status === "expired" ? "Expired" : "Cancelled") : `Needs your OK · ${name}`}
          </p>
          <p className="mt-0.5 font-display text-sm font-bold text-ink">{result.summary ?? result.action_name}</p>
          {result.action_name && <p className="text-xs text-ink-faint">{result.action_name}</p>}
        </div>
      </div>

      {reviewedArgs.length > 0 && (
        <dl className="max-h-64 space-y-2 overflow-y-auto border-t border-line bg-muted/50 px-4 py-3 text-xs">
          {reviewedArgs.map((a) => (
            <div key={a.key}>
              <dt className="font-semibold capitalize text-ink-soft">{a.key}</dt>
              <dd className="whitespace-pre-wrap break-words text-ink">{a.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {(view.error || problem) && (
        <p role="alert" className="border-t border-line px-4 py-2.5 text-xs text-danger">
          {problem ?? view.error}
        </p>
      )}

      {view.status === "pending" && (
        <div className="flex items-center gap-2 border-t border-line px-4 py-3">
          <button
            type="button"
            onClick={() => decide("approve")}
            disabled={busy !== null || reviewedArgs.length === 0}
            className="inline-flex items-center gap-1.5 rounded-ap bg-brand px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-deep disabled:opacity-60"
          >
            {busy === "approve" ? <SpinnerGap className="size-3.5 animate-spin" /> : <CheckCircle className="size-3.5" weight="bold" />}
            Approve &amp; send
          </button>
          <button
            type="button"
            onClick={() => decide("cancel")}
            disabled={busy !== null}
            className="rounded-ap px-3 py-2 text-xs font-semibold text-ink-soft transition hover:text-ink disabled:opacity-60"
          >
            Cancel
          </button>
          <span className="ml-auto text-[11px] text-ink-faint">Nothing happens until you approve.</span>
        </div>
      )}
      {done && result.linked_contact && (
        <p className="border-t border-line px-4 py-2.5 text-xs text-ink-soft">
          Marked as pitched in your <a href="/app/workspace?tab=contacts" className="font-semibold text-brand hover:underline">contacts</a>, with a follow-up in 7 days.
        </p>
      )}
    </div>
  );
}

export const RunAppActionToolUI = makeAssistantToolUI<RunArgs, RunResult>({
  toolName: "run_app_action",
  render: ({ result, status }) => {
    const running = status?.type === "running" || !result;
    if (!running && result?.needs_approval && result.action_id) return <ApprovalCard result={result} />;
    const name = appName(result?.app, result?.app_name);
    if (!running && (result?.error || result?.ok === false)) {
      return (
        <Chip running={false} icon={<WarningCircle className="size-3.5 text-brand" weight="fill" />}>
          {name} couldn&apos;t do that
        </Chip>
      );
    }
    return (
      <Chip running={running} icon={<CheckCircle className="size-3.5 text-green-700" weight="fill" />}>
        {running ? "Working in your apps…" : <>Checked {name}</>}
      </Chip>
    );
  },
});

/* ------------------------------------------------------------------ */
/* manage_contacts                                                      */
/* ------------------------------------------------------------------ */

interface ContactsArgs {
  action?: "list" | "add" | "update";
  contact?: { name?: string };
}
interface ContactsResult {
  count?: number;
  added?: boolean;
  updated?: boolean;
  duplicate?: boolean;
  contact?: { name?: string };
  error?: string;
}

export const ContactsToolUI = makeAssistantToolUI<ContactsArgs, ContactsResult>({
  toolName: "manage_contacts",
  render: ({ args, result, status }) => {
    const running = status?.type === "running" || !result;
    const who = result?.contact?.name ?? args?.contact?.name;
    let label: React.ReactNode = "Checking your contacts…";
    if (!running) {
      if (result?.error) label = "Contacts aren't available right now";
      else if (result?.added) label = <>Added <b className="text-ink">{who}</b> to your contacts</>;
      else if (result?.updated) label = <>Updated <b className="text-ink">{who}</b> in your contacts</>;
      else if (result?.duplicate) label = <><b className="text-ink">{who}</b> is already in your contacts</>;
      else label = <>Checked your contacts{typeof result?.count === "number" ? ` · ${result.count} found` : ""}</>;
    }
    return (
      <Chip running={running} icon={<AddressBook className="size-3.5 text-brand" weight="bold" />}>
        {label}
      </Chip>
    );
  },
});

/* ------------------------------------------------------------------ */
/* manage_submissions                                                   */
/* ------------------------------------------------------------------ */

interface SubmissionsArgs {
  action?: "list" | "add" | "update";
  submission?: { title?: string };
}
interface SubmissionsResult {
  count?: number;
  added?: boolean;
  updated?: boolean;
  submission?: { title?: string };
  error?: string;
}

export const SubmissionsToolUI = makeAssistantToolUI<SubmissionsArgs, SubmissionsResult>({
  toolName: "manage_submissions",
  render: ({ args, result, status }) => {
    const running = status?.type === "running" || !result;
    const what = result?.submission?.title ?? args?.submission?.title;
    let label: React.ReactNode = "Checking your submissions…";
    if (!running) {
      if (result?.error) label = "Submissions aren't available right now";
      else if (result?.added) label = <>Added <b className="text-ink">{what}</b> to your submissions</>;
      else if (result?.updated) label = <>Updated <b className="text-ink">{what}</b></>;
      else label = <>Checked your submissions{typeof result?.count === "number" ? ` · ${result.count} found` : ""}</>;
    }
    return (
      <Chip running={running} icon={<CalendarCheck className="size-3.5 text-brand" weight="bold" />}>
        {label}
      </Chip>
    );
  },
});

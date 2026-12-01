import Link from "next/link";
import { ArrowRight, Bell, CalendarCheck, CheckCircle, PaperPlaneTilt, WarningCircle } from "@phosphor-icons/react/dist/ssr";
import type { HqView } from "@/lib/label/hq";

/** Plain app names for the activity list. */
function appLabel(slug: string): string {
  const names: Record<string, string> = {
    gmail: "Gmail",
    googlecalendar: "Google Calendar",
    googledrive: "Google Drive",
    googlesheets: "Google Sheets",
    googledocs: "Google Docs",
    instagram: "Instagram",
    spotify: "Spotify",
    youtube: "YouTube",
    slack: "Slack",
    notion: "Notion",
  };
  return names[slug] ?? slug.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Label HQ (Home): the label's operating view. Pipeline of contacts, who is
 * due a follow-up, what's waiting for the artist's OK, and what the team did.
 * Server component; all data comes in through `view`.
 */
export function LabelHq({ view }: { view: HqView }) {
  if (view.empty) {
    return (
      <section className="rounded-ap border border-line bg-card p-5 shadow-ap">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand">Your label</p>
        <h2 className="mt-1 font-display text-xl font-bold text-ink">Start working your contacts</h2>
        <p className="mt-1 max-w-2xl text-sm text-ink-soft">
          Every venue, journalist, curator and brand you reach out to gets tracked here: who you pitched, who replied and
          who needs a follow-up, plus the festivals, contests and grants you&apos;re applying for and their deadlines. Your
          Outreach Manager can find the right people and write the emails for you to approve.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/app/desks/go?kind=outreach"
            className="inline-flex items-center gap-2 rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep"
          >
            <PaperPlaneTilt className="h-4 w-4" /> Open your Outreach Manager
          </Link>
          <Link href="/label" className="inline-flex items-center gap-1 rounded-ap px-2 py-2 text-sm font-semibold text-brand hover:underline">
            Set up your label business <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-ap border border-line bg-card p-5 shadow-ap">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand">Your label</p>
          <h2 className="mt-1 font-display text-xl font-bold text-ink">Where everything stands</h2>
        </div>
        <div className="flex flex-wrap gap-3 text-sm">
          <Link href="/app/workspace?tab=contacts" className="font-semibold text-brand hover:underline">
            All contacts
          </Link>
          <Link href="/app/desks/go?kind=outreach" className="font-semibold text-brand hover:underline">
            Outreach Manager
          </Link>
        </div>
      </div>

      {/* Pipeline */}
      <ol className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {view.pipeline.map((p) => (
          <li key={p.stage} className="rounded-ap border border-line bg-bg p-3">
            <span className="block font-display text-2xl font-bold text-ink">{p.count}</span>
            <span className="block text-xs text-ink-soft">{p.label}</span>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-xs text-ink-faint">
        {view.totalContacts} contact{view.totalContacts === 1 ? "" : "s"} · {view.completedActionsLast30Days} completed actions dated in the last 30 days within {view.actionLogRows} loaded action rows (up to 50). This is not a sent-message count ·{" "}
        {view.openSubmissions} submission{view.openSubmissions === 1 ? "" : "s"} to apply for
      </p>

      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {/* Waiting for your OK */}
        <div className="rounded-ap border border-line p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
            <Bell className="h-4 w-4 text-brand" weight="fill" /> Waiting for your OK
          </h3>
          {view.pendingApprovals.length === 0 ? (
            <p className="mt-2 text-sm text-ink-faint">Nothing waiting.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {view.pendingApprovals.map((a) => (
                <li key={a.id} className="text-sm">
                  <span className="block font-semibold text-ink">{a.summary}</span>
                  <span className="block text-xs text-ink-faint">{appLabel(a.app)}</span>
                </li>
              ))}
              <li>
                <Link href="/app/connections" className="text-sm font-semibold text-brand hover:underline">
                  Review and approve
                </Link>
              </li>
            </ul>
          )}
        </div>

        {/* Follow-ups due */}
        <div className="rounded-ap border border-line p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
            <PaperPlaneTilt className="h-4 w-4 text-brand" weight="fill" /> Follow-ups due
          </h3>
          {view.followUpsDue.length === 0 ? (
            <p className="mt-2 text-sm text-ink-faint">No one is waiting on you.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {view.followUpsDue.map((c) => (
                <li key={c.id} className="text-sm">
                  <span className="block font-semibold text-ink">{c.name}</span>
                  <span className="block text-xs text-ink-faint">Due {c.nextFollowUp}</span>
                </li>
              ))}
              <li>
                <Link href="/app/desks/go?kind=outreach" className="text-sm font-semibold text-brand hover:underline">
                  Have the Outreach Manager draft them
                </Link>
              </li>
            </ul>
          )}
        </div>

        {/* Deadlines coming up */}
        <div className="rounded-ap border border-line p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
            <CalendarCheck className="h-4 w-4 text-brand" weight="fill" /> Deadlines coming up
          </h3>
          {view.deadlinesSoon.length === 0 ? (
            <p className="mt-2 text-sm text-ink-faint">Nothing due in the next 2 weeks.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {view.deadlinesSoon.map((s) => (
                <li key={s.id} className="text-sm">
                  <span className="block font-semibold text-ink">{s.title}</span>
                  <span className="block text-xs text-ink-faint">Due {s.deadline}</span>
                </li>
              ))}
            </ul>
          )}
          <Link href="/app/workspace?tab=submissions" className="mt-2 inline-block text-sm font-semibold text-brand hover:underline">
            All submissions
          </Link>
        </div>

        {/* What your team did */}
        <div className="rounded-ap border border-line p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
            <CheckCircle className="h-4 w-4 text-brand" weight="fill" /> What your team did
          </h3>
          {view.recentActivity.length === 0 ? (
            <p className="mt-2 text-sm text-ink-faint">Nothing sent yet.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {view.recentActivity.map((a) => (
                <li key={a.id} className="flex items-start gap-2 text-sm">
                  {a.status === "done" ? (
                    <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" weight="fill" aria-label="Done" />
                  ) : (
                    <WarningCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand" weight="fill" aria-label="Didn't go through" />
                  )}
                  <span>
                    <span className="block font-semibold text-ink">{a.summary}</span>
                    <span className="block text-xs text-ink-faint">
                      {appLabel(a.app)} · {new Date(a.createdAt).toLocaleDateString()}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

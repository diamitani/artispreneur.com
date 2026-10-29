import type { Metadata } from "next";
import Link from "next/link";
import { createServerAuthClient, createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { getTier } from "@/lib/entitlements";
import { EmptyState, PageHeader, Panel, StatTile } from "@/components/console/kit";
import { loadRoster } from "@/lib/spine/server";
import { listInstallations } from "@/lib/skills/installations-server";
import type { InstalledSkill } from "@/lib/skills/installations";
import { InstalledToolsPanel } from "@/components/tools/InstalledToolsPanel";

export const metadata: Metadata = {
  title: "Label roster",
  description: "Multi artist rollup for label and enterprise workspaces.",
};
export const dynamic = "force-dynamic";

export default async function LabelOsPage() {
  let userId: string | null = null;
  if (isSupabaseConfigured()) {
    try {
      const { data: { user } } = await createServerAuthClient().auth.getUser();
      userId = user?.id ?? null;
    } catch {
      userId = null;
    }
  }
  if (!userId || !isSupabaseConfigured()) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8">
        <PageHeader eyebrow="Label OS" title="Label roster" subtitle="Sign in to see your roster." />
      </div>
    );
  }
  const sb = createServiceClient();
  const tier = await getTier(sb, userId);
  if (tier !== "label") {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8">
        <PageHeader eyebrow="Label OS" title="Label roster" subtitle="The roster workspace is part of the Label plan. The Label plan is currently planned and waitlist only." />
        <div className="mt-8">
          <EmptyState title="Roster workspace" body="When your Label workspace is active, this page shows every roster artist: coverage, open gaps, deadlines and estimated recoverable ranges with their basis. Nothing here is purchasable yet." href="/pricing" cta="See plans" />
        </div>
      </div>
    );
  }
  const roster = await loadRoster(sb, userId);
  const r = roster.rollup;
  // The owner's armed tools run on this workspace's desks. Roster-wide tool
  // sharing (owner installs for every artist) is a separate product decision.
  let installs: InstalledSkill[] = [];
  try {
    installs = (await listInstallations(sb, userId)).installs;
  } catch {
    installs = [];
  }
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <PageHeader eyebrow="Label OS" title={roster.name} subtitle="Every number below re-derives from spine and audit rows for your roster. Estimated recoverable is shown as a range with its basis, or not at all." />
      {!roster.available && (
        <Panel title="Roster setup pending" className="mt-6">
          <p className="text-sm text-ink-soft">Your workspace table is not active yet, so this view shows just you. Once the workspace is provisioned, invited roster artists appear here against your {roster.seats} seats.</p>
        </Panel>
      )}
      <div className="mt-6">
        <InstalledToolsPanel installs={installs} />
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-4">
        <StatTile value={r.totalArtists} label="Roster artists" />
        <StatTile value={`${r.averageCoveragePct}%`} label="Average coverage" />
        <StatTile value={r.totalGaps} label="Open cited gaps" />
        <StatTile value={r.totalDeadlines} label="Upcoming deadlines" />
      </div>
      <Panel title="Estimated recoverable across the roster" className="mt-6">
        {r.estimatedLowUsd !== null && r.estimatedHighUsd !== null ? (
          <p className="text-sm text-ink-soft">Range: ${r.estimatedLowUsd} to ${r.estimatedHighUsd}. Basis: sum of cited finding ranges from the latest audit per artist. Estimates only, computed on amounts actually recovered if filings proceed.</p>
        ) : (
          <p className="text-sm text-ink-soft">Not enough cited audit data yet to state a range. Run coverage audits per artist first.</p>
        )}
      </Panel>
      <div className="mt-6 space-y-3">
        {r.artists.map((a) => (
          <Panel key={a.artistUserId} title={a.artistName}>
            <div className="flex flex-wrap gap-6 text-sm text-ink-soft">
              <span>Coverage {a.coveragePct}%</span>
              <span>{a.gapCount} gaps</span>
              <span>{a.deadlineCount} deadlines</span>
              <span>{a.estimatedLowUsd !== null ? `Estimated $${a.estimatedLowUsd} to $${a.estimatedHighUsd}` : "No estimate yet"}</span>
              <Link href="/app/worth" className="font-semibold text-brand">Drill down</Link>
            </div>
          </Panel>
        ))}
      </div>
    </div>
  );
}

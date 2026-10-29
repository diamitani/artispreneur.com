import type { Metadata } from "next";
import Link from "next/link";
import { createServerAuthClient, createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { EmptyState, PageHeader, Panel, ProgressBar, StatTile } from "@/components/console/kit";
import { loadProfileBridge, loadWorth } from "@/lib/spine/server";
import { MISSION_ANCHORS, SUBTYPE_MODULE_LABELS, moduleOrderForSubtypes, type MusicSubtype, type WorthModule } from "@/lib/spine/model";

export const metadata: Metadata = {
  title: "Your worth",
  description: "What your catalog is worth, what is unclaimed, and what needs attention first.",
};
export const dynamic = "force-dynamic";

const MODULE_TITLES: Record<WorthModule, string> = {
  coverage: "Registration coverage",
  unclaimed: "Estimated unclaimed",
  deadlines: "Deadline queue",
  catalog: "Catalog value view",
  credits: "Credits and splits",
};

export default async function WorthPage() {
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
        <PageHeader eyebrow="Label OS" title="Your worth" subtitle="Sign in to see your catalog worth, coverage and deadlines." />
      </div>
    );
  }
  const sb = createServiceClient();
  const [worth, bridge] = await Promise.all([loadWorth(sb, userId), loadProfileBridge(sb, userId)]);
  const order = moduleOrderForSubtypes(bridge.musicSubtypes);
  const subtype = bridge.musicSubtypes[0] as MusicSubtype | undefined;

  const moduleBody = (m: WorthModule) => {
    switch (m) {
      case "coverage":
        return (
          <div>
            <p className="font-display text-2xl font-bold text-ink">{worth.coveragePct}%</p>
            <ProgressBar value={worth.coveragePct} label="Registration coverage" />
            <p className="mt-2 text-sm text-ink-soft">Across {worth.workCount} works and seven collection routes. Included in All-Access: every release registered and watched.</p>
          </div>
        );
      case "unclaimed":
        return worth.estimatedLowUsd !== null && worth.estimatedHighUsd !== null ? (
          <div>
            <p className="font-display text-2xl font-bold text-ink">${worth.estimatedLowUsd} to ${worth.estimatedHighUsd}</p>
            <p className="mt-2 text-sm text-ink-soft">{worth.estimateBasis}</p>
          </div>
        ) : (
          <p className="text-sm text-ink-soft">Not enough data yet. Run the coverage audit and cited findings will produce a range here, with the basis stated. No range is shown without one.</p>
        );
      case "deadlines":
        return worth.deadlines.length ? (
          <ul className="space-y-2 text-sm text-ink-soft">
            {worth.deadlines.map((f: (typeof worth.deadlines)[number], i: number) => (
              <li key={i}><span className="font-semibold text-ink">{f.deadline}</span> {f.title}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-soft">No dated deadline cases right now.</p>
        );
      case "catalog":
        return (
          <div className="text-sm text-ink-soft">
            <p>Estimated from DSP sync: ${worth.catalogEstimatedUsd}. Unclaimed in sync data: ${worth.catalogUnclaimedUsd}.</p>
            <p className="mt-2">Source: {worth.catalogSourceLabel}{worth.catalogRefreshDate ? `, refreshed ${String(worth.catalogRefreshDate).slice(0, 10)}` : ""}. These are distributor estimates, not statement earnings.</p>
          </div>
        );
      case "credits":
        return (
          <div className="text-sm text-ink-soft">
            <p>Profile and spine completeness: {bridge.completeness.pct}%.</p>
            <ProgressBar value={bridge.completeness.pct} label="Profile completeness" />
            <p className="mt-2">Completing your profile earns points toward All-Access in your profile settings.</p>
          </div>
        );
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <PageHeader
        eyebrow="Label OS"
        title="Your worth"
        subtitle="Coverage, unclaimed money and deadlines for your catalog, every figure traced to a source."
        action={<Link href="/app/catalog" className="rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white">Open catalog</Link>}
      />
          <Panel title="Your path to $20,000 a year from your music" >
            {worth.progress.annualIncomeUsd !== null && worth.progress.pct !== null && worth.progress.distanceUsd !== null ? (
              <div>
                <p className="font-display text-2xl font-bold text-ink">
                  ${worth.progress.annualIncomeUsd.toLocaleString("en-US")} of $20,000
                </p>
                <ProgressBar value={worth.progress.pct} label="Progress to $20,000 a year" />
                <p className="mt-2 text-sm text-ink-soft">
                  {worth.progress.reached
                    ? "You are at or past $20,000 a year from your music on ledger income. The work now is keeping every release registered so it stays there."
                    : `Distance to close: $${worth.progress.distanceUsd.toLocaleString("en-US")}. Basis: ${worth.progress.incomeBasis}`}
                </p>
              </div>
            ) : (
              <p className="text-sm text-ink-soft">
                Your distance to $20,000 a year appears here once royalty income lands in your ledger. Distributor estimates are not counted as income, so this number is never dressed up. The closing actions below are how the gap gets closed.
              </p>
            )}
            {worth.progress.closingActions.length > 0 && (
              <div className="mt-4">
                <p className="text-sm font-semibold text-ink">Next actions that close the gap</p>
                <ul className="mt-2 space-y-2 text-sm text-ink-soft">
                  {worth.progress.closingActions.map((a) => (
                    <li key={a.id}><span className="font-semibold text-ink">{a.label}.</span> {a.detail}</li>
                  ))}
                </ul>
              </div>
            )}
            <p className="mt-4 text-sm text-ink-soft">
              The mission: help more artists reach $20,000 a year or more from their music. For context, {MISSION_ANCHORS.source} counts about {MISSION_ANCHORS.artistsAt10kPlus.toLocaleString("en-US")} artists earning $10,000 or more, {MISSION_ANCHORS.artistsAt100kPlus.toLocaleString("en-US")} at $100,000 or more, and {MISSION_ANCHORS.artistsAt1mPlus.toLocaleString("en-US")} at $1,000,000 or more.
            </p>
            <p className="mt-2 text-sm font-semibold text-ink">We share in your wealth and growth. Not just another taker.</p>
          </Panel>
      {worth.workCount === 0 ? (
        <div className="mt-8">
          <EmptyState title="No catalog yet" body="Add your songs to your catalog, then run the royalty coverage audit from your home checklist. Your worth view fills in from real audit findings, never from placeholder numbers." href="/app/catalog" cta="Add your catalog" />
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <StatTile value={`${worth.coveragePct}%`} label="Registration coverage" />
            <StatTile value={worth.workCount} label="Works in your spine" />
            <StatTile value={worth.deadlines.length} label="Deadline cases" />
          </div>
          <Panel title="Next best action" className="mt-6">
            <p className="text-sm text-ink-soft">{worth.nextAction}</p>
          </Panel>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {order.map((m) => (
              <Panel key={m} title={(subtype ? SUBTYPE_MODULE_LABELS[subtype]?.[m] : undefined) ?? MODULE_TITLES[m]}>
                {moduleBody(m)}
              </Panel>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

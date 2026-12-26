import type { Metadata } from "next";
import { createServerAuthClient, createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { EmptyState, PageHeader, Panel } from "@/components/console/kit";
import { NameRosterForm } from "@/components/roster/RosterForms";
import { RosterDashboard } from "@/components/roster/RosterDashboard";
import { getTier } from "@/lib/entitlements";
import { LABEL_PRICE_CENTS } from "@/lib/products";
import { labelCheckoutEnabled, rosterEnabled } from "@/lib/roster/flags";
import { PILOT_SEATS, type RosterSnapshot } from "@/lib/roster/model";
import { loadRosterSnapshot } from "@/lib/roster/server";

export const metadata: Metadata = {
  title: "Roster",
  description: "Your artists, what each one needs to fix, and what to do first.",
};
export const dynamic = "force-dynamic";

export default async function RosterPage() {
  const shell = (subtitle: string, children: React.ReactNode, title = "Your roster") => (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <PageHeader eyebrow="Managers and labels" title={title} subtitle={subtitle} />
      {children}
    </div>
  );

  if (!rosterEnabled()) {
    return shell("See every artist you look after in one place.", (
      <div className="mt-8">
        <EmptyState title="Not open yet" body="The roster workspace isn't available yet, and there's nothing to buy. You can read what's planned." href="/for-managers" cta="See what's planned" />
      </div>
    ));
  }

  // The (app) layout already sends signed-out visitors to /login.
  const { data: { user } } = await createServerAuthClient().auth.getUser();
  if (!user || !isSupabaseConfigured()) return shell("Sign in to see your roster.", null);

  const sb = createServiceClient();
  let roster: RosterSnapshot | null;
  try {
    roster = await loadRosterSnapshot(sb, user.id);
  } catch {
    return shell("See every artist you look after in one place.", (
      <div className="mt-8"><EmptyState title="Your roster couldn't be loaded" body="Nothing has been lost or changed. Please try again in a minute." href="/app/label-os" cta="Try again" /></div>
    ));
  }
  if (!roster) {
    return shell("See every artist you look after in one place, and what each one needs to fix first.", (
      <Panel title="Set up your roster" className="mt-8">
        <p className="mb-5 max-w-xl text-sm text-ink-soft">
          Name it, then invite up to {PILOT_SEATS} artists for free. Each artist keeps their own account and picks what you can see.
        </p>
        <NameRosterForm />
      </Panel>
    ));
  }
  // Seats are offered only while they can be bought. Label members change theirs in Settings, Billing.
  const tier = await getTier(sb, user.id);
  const seatPrice = labelCheckoutEnabled() && tier !== "label" ? LABEL_PRICE_CENTS / 100 : null;
  return shell("Everything here comes from records your artists saved and chose to share.", <RosterDashboard roster={roster} seatPrice={seatPrice} canBuy={tier === "free"} />, roster.workspace.name);
}

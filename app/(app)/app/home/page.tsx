import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle, Circle } from "@phosphor-icons/react/dist/ssr";
import { createServerAuthClient, createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type { LibraryItem } from "@/lib/library/map";
import { loadArtistState } from "@/lib/roadmap-server";
import { buildRoadmap, type Roadmap } from "@/lib/roadmap";
import { buildHome, factsFromLibrary } from "@/lib/home";
import { getSkill } from "@/lib/skills/catalog";
import { listInstallations } from "@/lib/skills/installations-server";
import type { InstalledSkill } from "@/lib/skills/installations";
import { InstalledToolsPanel } from "@/components/tools/InstalledToolsPanel";
import { EmptyState, PageHeader, Panel, ProgressBar, StatTile } from "@/components/console/kit";
import { QuickConnect } from "@/components/integrations/QuickConnect";
import { GetOfficialCta } from "@/components/official/GetOfficialCta";
import { HomeContractsPanel } from "@/components/vault/HomeContractsPanel";
import { contactFromRow, type ArtistContact } from "@/lib/contacts";
import { listRecentActions } from "@/lib/integrations/server";
import { buildHq, type HqAction } from "@/lib/label/hq";
import { submissionFromRow, type ArtistSubmission } from "@/lib/submissions";
import { LabelHq } from "@/components/label/LabelHq";
import { OnboardingChecklist } from "@/components/home/OnboardingChecklist";
import { AgentTeamRow } from "@/components/home/AgentTeamRow";
import { JumpBackIn } from "@/components/home/JumpBackIn";
import { ProjectsPeek } from "@/components/home/ProjectsPeek";
import { ensureDefaultDesks } from "@/lib/desks/server";
import { loadHomeAgents, loadHomeChats, type HomeAgent, type HomeChat } from "@/lib/home-agents";
import { FreeMessagesPanel } from "@/components/home/FreeMessagesPanel";
import { ActivationPanel } from "@/components/release/ActivationPanel";
import { getTier } from "@/lib/entitlements";
import type { Tier } from "@/lib/tiers";


export const metadata: Metadata = {
  title: "Home",
  description: "Where your career stands and your next three moves.",
};
export const dynamic = "force-dynamic";

export default async function HomePage() {
  let library: LibraryItem[] = [];
  let artistName = "";
  let hasRecord = false;
  let tier: Tier = "free"; // fail closed, same rule as lib/entitlements
  let contractCount: number | null = null; // null = could not load (or migration 024 not applied)
  let songCount: number | null = null; // null = could not load, which is not the same as zero
  let contacts: ArtistContact[] = [];
  let actions: HqAction[] = [];
  let submissions: ArtistSubmission[] = [];
  let installs: InstalledSkill[] = []; // workspace tool installs; empty until migration 037 lands
  let homeAgents: HomeAgent[] = []; // the artist's AI team; empty until desks provision
  let homeChats: HomeChat[] = []; // recent agent chats across the team
  let homeLoaded = false;
  // Same roadmap Ask Artie reads (lib/roadmap.ts). Empty starter view until loaded.
  let roadmap: Roadmap = buildRoadmap({ hasProfile: false, trackCount: 0, contractCount: 0, epkCount: 0, hasReadyEpk: false, hasStripeConnect: false });

  if (isSupabaseConfigured()) {
    try {
      const {
        data: { user },
      } = await createServerAuthClient().auth.getUser();
      if (user) {
        const sb = createServiceClient();
        const [state, contactRows, recent, submissionRows] = await Promise.all([
          loadArtistState(sb, user.id),
          // Label HQ reads the system of record. Missing tables just mean empty.
          sb.from("artist_contacts").select("*").eq("user_id", user.id).limit(500),
          listRecentActions(sb, user.id, 50).catch(() => ({ rows: [], missing: true })),
          sb.from("artist_submissions").select("*").eq("user_id", user.id).limit(500),
        ]);
        library = state.library;
        songCount = state.unavailable.includes("catalog") ? null : state.facts.trackCount;
        contractCount = state.unavailable.includes("contracts") ? null : state.facts.contractCount;
        roadmap = state.roadmap;
        contacts = (contactRows.data ?? []).map(contactFromRow);
        submissions = (submissionRows.data ?? []).map(submissionFromRow);
        actions = recent.rows.map((r) => ({
          id: r.id,
          summary: r.summary,
          app: r.toolkit_slug,
          status: r.status,
          createdAt: r.created_at,
        }));
        artistName = state.profile?.artistName?.trim() ?? "";
        hasRecord = state.profileComplete;
        homeLoaded = state.unavailable.length === 0;
        tier = await getTier(sb, user.id).catch(() => "free" as Tier);
        // Workspace tool installs. Missing table just means none yet, same
        // honest-empty posture as the other panels above.
        try {
          const installed = await listInstallations(sb, user.id);
          installs = installed.installs;
        } catch {
          installs = [];
        }
        // The agent team + recent chats. ensureDefaultDesks provisions the
        // seven roles on first visit; a missing table just means an empty team.
        try {
          await ensureDefaultDesks(sb, user.id);
          homeAgents = await loadHomeAgents(sb, user.id);
          homeChats = await loadHomeChats(sb, user.id, homeAgents);
        } catch {
          homeAgents = [];
          homeChats = [];
        }
      }
    } catch {
      /* show the starter view rather than an error page */
    }
  }

  const view = buildHome(factsFromLibrary(library, hasRecord));
  const hq = buildHq({ contacts, actions, submissions });
  const doneCount = roadmap.doneCount;
  const nextMove = homeLoaded ? view.nextActions[0] : null;
  // EIN comes first for every artist until they tell us they have it.
  const needsEin = homeLoaded && roadmap.next?.id === "ein";

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <PageHeader
        eyebrow="Your music business"
        title={artistName ? `Welcome back, ${artistName}` : "Your career, in motion"}
        subtitle="Pick up where you left off, make your next move, and keep your work together."
        action={
          <Link
            href="/app"
            className="inline-flex items-center gap-1.5 rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
          >
            Open Ask Artie <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        }
      />

      {needsEin && (
        <section aria-labelledby="ein-step-title" className="rounded-2xl border border-brand/30 bg-brand/5 p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Step 1</p>
          <h2 id="ein-step-title" className="mt-2 font-display text-2xl font-bold text-ink">Get your free EIN</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-ink-soft">Your business tax number, free from the IRS. Then your PRO and songs.</p>
          <Link href="/app/ein" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white">
            Start EIN setup <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </section>
      )}

      <section aria-labelledby="next-move-title" className="overflow-hidden rounded-2xl bg-ink text-white shadow-ap">
        <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Your next move</p>
            <h2 id="next-move-title" className="mt-3 font-display text-2xl font-bold sm:text-3xl">
              {nextMove?.title ?? (homeLoaded ? "What would you like to work on?" : "Let’s get to work.")}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/80">
              {nextMove?.why ?? (homeLoaded ? "Artie can help you choose a goal and make a plan." : "Your recommendations could not be loaded. You can still ask Artie for help.")}
            </p>
            {nextMove && <p className="mt-4 text-xs font-medium text-white/70">About {nextMove.minutes} minutes · Review your work before using it</p>}
          </div>
          <Link href={nextMove ? `/app/desks/go?skill=${nextMove.skill}` : "/app"} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-ink transition hover:bg-gold-soft">
            {nextMove ? "Start this move" : "Ask Artie"} <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <JumpBackIn chats={homeChats} />
        <ProjectsPeek />
      </div>

      {homeLoaded && <OnboardingChecklist roadmap={roadmap} artistName={artistName} />}

      {homeLoaded && <StatTile value={`${doneCount} of ${roadmap.total}`} label="roadmap milestones done" />}

      <AgentTeamRow agents={homeAgents} />

      <FreeMessagesPanel />

      {/* WS3: release countdown + royalty audit gate + activation steps.
          /app/overview redirects here, so this is the activation checklist surface. */}
      <ActivationPanel tier={tier} artistName={artistName} hasDeliverable={library.length > 0 || (songCount ?? 0) > 0} />

      <LabelHq view={hq} />

      <InstalledToolsPanel installs={installs} />

      <QuickConnect />

      {!needsEin && <GetOfficialCta from="app-home" variant="card" />}
      <Panel
        title="Your music catalogue"
        action={
          songCount ? (
            <Link href="/app/catalog" className="text-sm font-semibold text-brand hover:underline">
              Open catalogue
            </Link>
          ) : undefined
        }
      >
        {songCount === null ? (
          <p className="text-sm text-ink-soft">
            We couldn&apos;t load your catalogue just now.{" "}
            <Link href="/app/catalog" className="font-semibold text-brand hover:underline">
              Open it directly
            </Link>
            .
          </p>
        ) : songCount === 0 ? (
          <EmptyState
            title="No songs in your catalogue yet"
            body="Upload a finished song, or paste a YouTube or SoundCloud link, and keep its details, splits and files in one place."
            href="/app/catalog/upload"
            cta="Add your first song"
          />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-soft">
              <span className="font-display text-2xl font-bold text-ink">{songCount}</span>{" "}
              {songCount === 1 ? "song" : "songs"} in your catalogue. Review each track for missing audio, splits and metadata, or export the details you have saved.
            </p>
            <Link
              href="/app/catalog/upload"
              className="inline-flex items-center gap-1.5 rounded-ap border border-line bg-card px-4 py-2 text-sm font-semibold text-ink transition hover:border-brand/60 hover:text-brand"
            >
              Add a song <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        )}
      </Panel>

      {homeLoaded && <div className="grid gap-6 lg:grid-cols-5">
        <Panel title="Your next moves" className="lg:col-span-3">
          <ol className="space-y-3">
            {view.nextActions.map((a, i) => (
              <li key={a.skill}>
                <Link
                  href={`/app/desks/go?skill=${a.skill}`}
                  className="group flex items-center gap-4 rounded-ap border border-line bg-bg p-4 transition hover:border-brand/60"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-soft font-display text-base font-bold text-brand">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink">{a.title}</span>
                    <span className="block text-sm text-ink-soft">{a.why}</span>
                    <span className="mt-1 block text-xs text-ink-faint">
                      About {a.minutes} min · {getSkill(a.skill)?.name ?? a.skill} · free
                    </span>
                  </span>
                  <ArrowRight className="h-5 w-5 shrink-0 text-ink-faint transition group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden />
                </Link>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel title="Your saved business materials" className="lg:col-span-2">
          <p className="mb-3 text-sm text-ink-soft">Your profile and saved outputs, separate from the roadmap above. A saved document is not a completed registration or signed agreement.</p>
          <ProgressBar value={view.wholeness * 100} label="Business materials saved" />
          <ul className="mt-4 space-y-2.5">
            {view.foundation.map((f) => (
              <li key={f.key} className="flex items-start gap-3 text-sm">
                {f.done ? (
                  <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" weight="fill" aria-label="Done" />
                ) : (
                  <Circle className="mt-0.5 h-5 w-5 shrink-0 text-ink-faint" aria-label="Not done yet" />
                )}
                <span>
                  <span className={f.done ? "font-semibold text-ink" : "font-semibold text-ink-soft"}>{f.label}</span>
                  <span className="block text-xs text-ink-faint">{f.why}</span>
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>}

      <HomeContractsPanel contractCount={contractCount} trackCount={songCount} />

      <Panel
        title="Recent work"
        action={library.length > 0 ? <Link href="/app/workspace" className="text-sm font-semibold text-brand hover:underline">Open workspace</Link> : undefined}
      >
        {library.length === 0 ? (
          <EmptyState
            title="Nothing saved yet"
            body="Run your first skill and the finished work lands here, saved and ready to reuse."
            href="/app/shop"
            cta="Browse skills"
          />
        ) : (
          <ul className="divide-y divide-line">
            {library.slice(0, 5).map((i) => (
              <li key={i.id}>
                <Link href={i.href} className="flex items-center gap-3 py-2.5 text-sm transition hover:text-brand">
                  <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-soft">{i.typeLabel}</span>
                  <span className="min-w-0 flex-1 truncate font-medium text-ink">{i.title}</span>
                  <time className="shrink-0 text-xs text-ink-faint" dateTime={i.updatedAt}>
                    {new Date(i.updatedAt).toLocaleDateString()}
                  </time>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

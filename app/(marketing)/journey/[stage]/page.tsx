import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { SkillIconTile } from "@/components/skills/SkillIcon";
import { JOURNEY, getJourneyStage, journeyCards } from "@/lib/journey";
import { pageMetadata } from "@/lib/seo/site";

const WORKSPACE_LINKS = {
  start: [
    { href: "/app/contracts", label: "Open contracts", description: "Draft, review and organize agreements." },
    { href: "/official", label: "Business setup", description: "Explore the steps to get your business ready." },
  ],
  run: [
    { href: "/app/epk", label: "Open EPK builder", description: "Build a press kit from your own facts and assets." },
    { href: "/directory", label: "Research contacts", description: "Explore venues, curators and other industry contacts." },
  ],
  grow: [
    { href: "/app/crm", label: "Manage contacts", description: "Keep your relationships and outreach organized." },
    { href: "/app/workspace?tab=submissions", label: "Track submissions", description: "Record where you have submitted your music." },
    { href: "/app/connections", label: "Connected apps", description: "Review available connections and their status." },
  ],
} as const;

export function generateStaticParams() {
  return JOURNEY.map((s) => ({ stage: s.id }));
}

export function generateMetadata({ params }: { params: { stage: string } }) {
  const s = getJourneyStage(params.stage);
  if (!s) return {};
  return pageMetadata({
    title: `${s.label}: ${s.title}`,
    description: s.summary,
    path: `/journey/${s.id}`,
  });
}

export default function JourneyStagePage({ params }: { params: { stage: string } }) {
  const stage = getJourneyStage(params.stage);
  if (!stage) notFound();
  const cards = journeyCards(stage);
  const idx = JOURNEY.findIndex((s) => s.id === stage.id);
  const next = JOURNEY[(idx + 1) % JOURNEY.length];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionHeading as="h1" eyebrow={`${stage.step} · ${stage.label}`} title={stage.title} sub={stage.summary} className="mb-6" />
      <ul className="mb-10 flex flex-wrap gap-2">
        {stage.points.map((p) => (
          <li key={p} className="rounded-full border border-line bg-white px-3.5 py-1.5 text-sm text-ink-soft">
            {p}
          </li>
        ))}
      </ul>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <li key={c.slug}>
            <Link href={c.href} className="ap-card ap-card-interactive group flex h-full flex-col p-6">
              <div className="flex items-start justify-between gap-2">
                <SkillIconTile icon={c.icon as never} category={c.category} />
                <span className="rounded-full bg-muted px-2.5 py-1 text-sm font-bold tabular-nums text-ink">{c.price}</span>
              </div>
              <h2 className="mt-5 font-display text-xl font-semibold text-ink">{c.name}</h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">{c.tagline}</p>
              <span className="mt-5 inline-flex items-center gap-1.5 border-t border-line pt-4 text-xs font-bold text-brand">
                Open playbook <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <section aria-labelledby="workspace-title" className="mt-12 border-t border-line pt-8">
        <h2 id="workspace-title" className="font-display text-2xl text-ink">Keep the work together</h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">Use your workspace to organize the materials and activity behind this stage.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {WORKSPACE_LINKS[stage.id].map((link) => (
            <Link key={link.href} href={link.href} className="rounded-xl border border-line bg-card p-4 transition hover:border-brand/50">
              <span className="font-semibold text-ink">{link.label} →</span>
              <span className="mt-1 block text-sm text-ink-soft">{link.description}</span>
            </Link>
          ))}
        </div>
        {stage.id === "grow" && <p className="mt-4 text-sm leading-6 text-ink-soft">Connected actions depend on the service and your authorization. Review outbound actions before they are sent. Keep passwords and recovery codes in a trusted password manager.</p>}
      </section>
      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
        <Link href="/" className="text-sm font-semibold text-brand hover:underline">
          Back to home
        </Link>
        <Link href={`/journey/${next.id}`} className="inline-flex items-center gap-2 text-sm font-semibold text-brand hover:underline">
          Next: {next.label} <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

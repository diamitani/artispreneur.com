import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { SkillIconTile } from "@/components/skills/SkillIcon";
import { JOURNEY, getJourneyStage, journeyCards } from "@/lib/journey";
import { pageMetadata } from "@/lib/seo/site";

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

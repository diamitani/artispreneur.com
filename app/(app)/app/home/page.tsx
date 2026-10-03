import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, Lightning, Sparkle } from "@phosphor-icons/react/dist/ssr";
import { loadRecordForPage, formatRelative } from "@/lib/record-page";
import { getFlagshipSkills } from "@/lib/skills/flagship";
import { skillRunHref } from "@/lib/skills/run";
import { Badge, Card, EmptyState, Notice, ProgressRing, SectionTitle, StatTile } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Home",
  description: "Your next moves, career progress and latest work on Artispreneur.",
};

export const dynamic = "force-dynamic";

function greeting(): string {
  const h = new Date().getUTCHours() - 5; // Central time; good enough for a greeting
  const hour = (h + 24) % 24;
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default async function HomePage() {
  const { record } = await loadRecordForPage();
  const quickRun = getFlagshipSkills().slice(0, 6);
  const name = record?.artistName;
  const count = (n: number | null | undefined) => (n === null || n === undefined ? "—" : n);

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 sm:py-10">
      {/* Hero: greeting + record completeness */}
      <section className="ap-card overflow-hidden">
        <div className="grid gap-8 p-6 sm:p-8 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="ap-eyebrow">{greeting()}</p>
            <h1 className="mt-2 font-display text-3xl font-bold leading-tight text-ink sm:text-[2.6rem]">
              {name ? <>{name}, here’s your next move.</> : <>Let’s build your business.</>}
            </h1>
            <span className="ap-rule mt-4" />
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-soft">
              {record?.profile
                ? `Career stage: ${record.profile.careerStage || "not set"}. Goal: ${record.profile.primaryGoal || "not set"}.`
                : "Set up your artist record once. Every agent reads it, every deliverable builds from it."}
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <ButtonLink href={record?.nextActions[0]?.href ?? "/intake"}>
                {record?.nextActions[0]?.cta ?? "Start setup"} <ArrowRight className="h-4 w-4" />
              </ButtonLink>
              <ButtonLink href="/app/record" variant="secondary">
                View my record
              </ButtonLink>
            </div>
          </div>
          <div className="flex items-center gap-5 md:flex-col md:items-center md:text-center">
            <ProgressRing value={record?.completeness ?? 0} size={112} label="Artist record completeness" />
            <div>
              <p className="text-sm font-semibold text-ink">Record strength</p>
              <p className="text-xs text-ink-soft">
                {record ? `${record.filledFields}/${record.totalFields} profile facts` : "Sign-in data unavailable"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {!record && <Notice tone="warn">We couldn’t load your record right now. Your data is safe; try refreshing in a minute.</Notice>}

      {/* Next actions */}
      <section>
        <SectionTitle title="Next actions" action={<Link href="/app/marketplace" className="text-sm font-semibold text-brand hover:underline">All skills</Link>} />
        <ol className="grid gap-3 md:grid-cols-2">
          {(record?.nextActions ?? []).map((a, i) => (
            <li key={a.id}>
              <Link href={a.href} className="ap-card ap-card-interactive flex h-full items-start gap-4 p-5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink font-display text-sm font-bold text-gold">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-ink">{a.title}</span>
                  <span className="mt-1 block text-sm text-ink-soft">{a.why}</span>
                  <span className="mt-3 flex items-center gap-3 text-xs">
                    <span className="font-semibold text-brand">{a.cta} →</span>
                    {a.minutes && (
                      <span className="inline-flex items-center gap-1 text-ink-faint">
                        <Clock className="h-3.5 w-3.5" /> ~{a.minutes} min
                      </span>
                    )}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      {/* Record snapshot */}
      <section>
        <SectionTitle title="Your record" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile label="Tracks in catalog" value={count(record?.counts.tracks)} href="/app/catalog" />
          <StatTile label="Saved outputs" value={count(record?.counts.outputs)} href="/app/library" />
          <StatTile label="EPKs" value={count(record?.counts.epks)} href="/app/epk" />
          <StatTile label="Private materials" value={count(record?.counts.materials)} href="/app/profile" />
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        {/* Recent outputs */}
        <section>
          <SectionTitle title="Recent work" action={<Link href="/app/library" className="text-sm font-semibold text-brand hover:underline">Open Library</Link>} />
          {record && record.recent.length > 0 ? (
            <Card className="divide-y divide-[var(--ap-line)]">
              {record.recent.map((r) => (
                <Link key={`${r.kind}-${r.id}`} href={r.href} className="flex items-center gap-3 px-5 py-4 transition-colors hover:bg-muted">
                  <Badge tone={r.kind === "epk" ? "red" : "neutral"}>{r.typeLabel}</Badge>
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{r.title}</span>
                  <span className="shrink-0 text-xs text-ink-faint">{formatRelative(r.updatedAt)}</span>
                </Link>
              ))}
            </Card>
          ) : (
            <EmptyState
              icon={<Sparkle className="h-5 w-5" weight="fill" />}
              title="Nothing saved yet"
              description="Run your first skill. The finished deliverable lands here automatically."
              action={<ButtonLink href={skillRunHref("create-an-artist-bio")} size="sm">Write my bio</ButtonLink>}
            />
          )}
        </section>

        {/* Quick run */}
        <section>
          <SectionTitle title="Quick run" />
          <Card className="p-2">
            <ul>
              {quickRun.map((s) => (
                <li key={s.slug}>
                  <Link href={skillRunHref(s.slug)} className="flex items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-muted">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gold-soft text-gold-ink">
                      <Lightning className="h-4 w-4" weight="fill" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">{s.name}</span>
                      <span className="block truncate text-xs text-ink-soft">~{s.minutes} min · {s.price === "$0" || s.amountCents === 0 ? "Free" : s.price}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-ink-faint" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      </div>
    </div>
  );
}

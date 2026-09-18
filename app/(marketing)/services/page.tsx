import Link from "next/link";
import {
  DEPARTMENTS,
  getServicesByDepartment,
  MARKETPLACE_GROUPS,
  getMarketplaceSkillCount,
  type MarketplaceSkill,
} from "@/lib/content";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { ServiceCard } from "@/components/marketing/ServiceCard";

export const metadata = {
  title: "Welcome to the Artist Shop",
  description:
    "Your one stop shop for artist development. Label-style services plus the Artist Shop: 33 bot-powered skills across studio, contracts, and label ops — the agent runs them, deliverables land in your workspace.",
};

function MarketplaceSkillCard({ skill }: { skill: MarketplaceSkill }) {
  return (
    <article className="flex h-full flex-col rounded-ap border border-line bg-card p-5 shadow-ap">
      <h3 className="font-display text-lg font-bold text-ink">{skill.name}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">
        {skill.blurb}
      </p>
      <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
        <span className="rounded-full bg-gold-soft px-3 py-1 text-sm font-semibold text-ink">
          {skill.price}
        </span>
        <Link
          href="/app"
          className="rounded-ap bg-ink px-3 py-1.5 text-sm font-medium text-bg transition-colors hover:bg-brand"
        >
          Run it
        </Link>
      </div>
    </article>
  );
}

export default function ServicesIndex() {
  const skillCount = getMarketplaceSkillCount();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionHeading
        eyebrow="Services"
        title="Welcome to the Artist Shop."
        sub="Your one stop shop for artist development. Departments, like a label's services arm — plus 33 bot-powered skills below. Preview anything free; the agent runs it and the deliverable lands in your workspace."
        className="mb-10"
      />

      {/* How the shop works */}
      <div className="mb-14 grid gap-4 rounded-ap border border-line bg-muted p-6 sm:grid-cols-3 sm:p-8">
        {[
          {
            step: "1",
            title: "Pick a service",
            body: "Browse departments or the skill catalog. Every card shows exactly what you get and what it costs.",
          },
          {
            step: "2",
            title: "The agent runs it",
            body: "Hit Run it and the Artispreneur agent works it with you in chat — asking what it needs, searching the live directory, doing the work.",
          },
          {
            step: "3",
            title: "Keep the deliverable",
            body: "EPKs, bios, rollout plans, pitch lists — finished documents land in your workspace, ready to download and use.",
          },
        ].map((s) => (
          <div key={s.step} className="flex gap-4">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
              {s.step}
            </span>
            <div>
              <h3 className="font-display text-base font-bold text-ink">{s.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">{s.body}</p>
            </div>
          </div>
        ))}
      </div>

      {/* EPK content standard */}
      <section aria-label="EPK content standard" className="mb-14 rounded-ap border border-line bg-card p-6 shadow-ap sm:p-8">
        <p className="type-overline">Our EPK standard</p>
        <h2 className="mt-2 font-display text-2xl font-bold text-ink">
          Nothing in your press kit is invented.
        </h2>
        <p className="mt-2 max-w-2xl leading-relaxed text-ink-soft">
          Bookers and press smell filler instantly. So every EPK we build follows
          a verification gate — what you get is proof, not puffery.
        </p>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {[
            "One EPK per audience — press, booking, brands, festivals, release campaigns.",
            "Material claims (streams, awards, venues, placements) need a source you supply — or they're left out.",
            "Missing stats are dropped, never estimated.",
            "You review every draft before it ships.",
          ].map((item) => (
            <li key={item} className="flex items-start gap-2 text-sm leading-relaxed text-ink-soft">
              <svg
                className="mt-0.5 h-5 w-5 shrink-0 text-brand"
                viewBox="0 0 256 256"
                fill="none"
                stroke="currentColor"
                strokeWidth="16"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="128" cy="128" r="112" opacity="0.25" />
                <polyline points="88 136 120 168 168 104" />
              </svg>
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-sm text-ink-faint">
          The rotating EPK previews on the homepage are real templates filled
          with sample artist content — so you can see the structure before you
          build yours.
        </p>
      </section>

      <div className="space-y-14">
        {DEPARTMENTS.map((dept) => {
          const services = getServicesByDepartment(dept);
          if (services.length === 0) return null;
          return (
            <section key={dept} aria-label={dept}>
              <div className="mb-6 flex items-baseline justify-between border-b border-line pb-3">
                <h2 className="font-display text-2xl font-bold text-ink">{dept}</h2>
                <span className="text-sm text-ink-faint">
                  {services.length} service{services.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {services.map((service) => (
                  <ServiceCard key={service.slug} service={service} />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* Artist Shop — skills catalog */}
      <section aria-label="Artist Shop" className="mt-20">
        <SectionHeading
          eyebrow="Artist Shop"
          title={`${skillCount} skills. One dashboard.`}
          sub="Every skill is a bot-powered service. Click one, and the Artispreneur agent runs it with you in chat — the finished document lands in your workspace. Pay per service, or subscribe."
          align="center"
          className="mb-10"
        />
        <div className="space-y-12">
          {MARKETPLACE_GROUPS.map((group) => (
            <section key={group.name} aria-label={group.name}>
              <div className="mb-5 flex items-baseline justify-between border-b border-line pb-3">
                <h3 className="font-display text-xl font-bold text-ink">
                  {group.name}
                </h3>
                <span className="text-sm text-ink-faint">
                  {group.skills.length} skill{group.skills.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {group.skills.map((skill) => (
                  <MarketplaceSkillCard key={skill.slug} skill={skill} />
                ))}
              </div>
            </section>
          ))}
        </div>
        <div className="mt-14 rounded-ap border border-line bg-muted p-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
            Go unlimited
          </p>
          <p className="mx-auto mt-3 max-w-xl text-lg text-ink-soft">
            All {skillCount} skills, unlimited. Pay per service — or go
            All-Access at $9.99/mo for unlimited runs of everything. Running
            a roster? Label is $99/mo per artist.
          </p>
          <Link
            href="/app"
            className="mt-6 inline-block rounded-ap bg-brand px-6 py-3 font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
          >
            Open your workspace
          </Link>
        </div>
      </section>

      <div className="mt-16 rounded-ap border border-dashed border-line bg-elevated p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
          New in the lab
        </p>
        <p className="mx-auto mt-3 max-w-xl text-ink-soft">
          More services unlock behind the lab — cover art, video concepts, DM
          playbooks, press outreach, and the rest of the artist-development
          menu. Come back soon; we ship weekly.
        </p>
      </div>
    </div>
  );
}

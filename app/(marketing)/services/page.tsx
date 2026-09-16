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
  title: "Your one stop shop for artist development",
  description:
    "Label-style artist development, AI-powered and on demand — plus the skills marketplace: 33 bot-powered services across studio, contracts, and label ops.",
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
        title="Your one stop shop for artist development."
        sub="Departments, like a label's services arm — plus the skills marketplace below. Preview anything free; save it to your workspace to run it with the agent."
        className="mb-12"
      />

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

      {/* Skills marketplace */}
      <section aria-label="Skills marketplace" className="mt-20">
        <SectionHeading
          eyebrow="Skills marketplace"
          title={`${skillCount} skills. One dashboard.`}
          sub="Every skill is a bot-powered service. Click one, and the Artispreneur agent team runs it — the artifact lands in your workspace. Pay per service, or subscribe."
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
            Buy the whole label
          </p>
          <p className="mx-auto mt-3 max-w-xl text-lg text-ink-soft">
            All {skillCount} skills, one bundle. Pay per service — or grab the
            Label Pass subscription for monthly credit and 20% off flagships.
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

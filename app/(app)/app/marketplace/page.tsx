import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, GraduationCap, Handshake, UsersThree } from "@phosphor-icons/react/dist/ssr";
import { getSkills } from "@/lib/skills/catalog";
import { isFlagshipSkill, FLAGSHIP_SLUGS } from "@/lib/skills/flagship";
import { skillRunHref, skillRunLabel } from "@/lib/skills/run";
import { getSection } from "@/lib/ia";
import { PageHeader, SubNav } from "@/components/ui/primitives";
import MarketplaceClient, { type MarketSkill } from "@/components/marketplace/MarketplaceClient";

export const metadata: Metadata = {
  title: "Marketplace",
  description: "Run a skill and get a finished, saved deliverable — EPKs, bios, split sheets, EIN, PRO registration and more.",
};

export default function MarketplacePage() {
  const order = new Map<string, number>(FLAGSHIP_SLUGS.map((s, i) => [s, i]));
  const skills: MarketSkill[] = getSkills()
    .map((s) => ({
      slug: s.slug,
      name: s.name,
      tagline: s.tagline,
      category: s.category,
      icon: s.icon,
      minutes: s.minutes,
      deliverables: s.deliverables.slice(0, 3),
      price: s.amountCents === 0 ? "Free" : s.price,
      flagship: isFlagshipSkill(s.slug),
      runHref: skillRunHref(s.slug),
      runLabel: skillRunLabel(s.slug),
      detailHref: `/services/${s.slug}`,
    }))
    .sort((a, b) => (order.get(a.slug) ?? 99) - (order.get(b.slug) ?? 99));

  const section = getSection("marketplace");
  const shelves = [
    { href: "/services", icon: Handshake, title: "Human services", body: "Book an expert for a mix review, legal check or PR campaign." },
    { href: "/directory", icon: UsersThree, title: "Industry directory", body: "Find curators, venues, press and labels. Contacts free when signed in." },
    { href: "/academy", icon: GraduationCap, title: "Academy", body: "Short lessons on the business behind every skill." },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow="Marketplace"
        title="Pick a job. Get it done."
        description="Every skill ends in a finished deliverable saved to your Library, built from your artist record."
      />
      <SubNav label="Marketplace pages" active="/app/marketplace" items={section.links.map((l) => ({ href: l.href, label: l.label }))} />
      
      {/* Grand Music Industry Economy Showcase Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-amber-500/15 via-slate-900 to-indigo-950/30 border border-amber-500/30 p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-xs font-bold uppercase tracking-wider border border-amber-500/30">
            ⚡ Two-Sided Music Economy Live
          </div>
          <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">
            Hire Vocal Features, Session Musicians, Beat Producers & Book Studios
          </h2>
          <p className="text-xs md:text-sm text-slate-300">
            List your creative fees or hire top-tier talent with direct Stripe Connect payouts, escrow protection, and automated split sheet agreements.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <Link
            href="/marketplace"
            className="px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs text-center transition shadow-lg shadow-amber-500/20 whitespace-nowrap"
          >
            Explore Grand Economy ↗
          </Link>
          <Link
            href="/connect/services/new"
            className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs text-center transition whitespace-nowrap"
          >
            + List Your Rates
          </Link>
        </div>
      </div>

      <MarketplaceClient skills={skills} />
      <section aria-labelledby="more-shelves" className="pt-2">
        <h2 id="more-shelves" className="mb-4 font-display text-xl font-bold text-ink">More ways to get it done</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {shelves.map((s) => (
            <Link key={s.href} href={s.href} className="ap-card ap-card-interactive flex flex-col p-5">
              <s.icon className="h-6 w-6 text-brand" />
              <p className="mt-3 font-semibold text-ink">{s.title}</p>
              <p className="mt-1 text-sm text-ink-soft">{s.body}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand">
                Open <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

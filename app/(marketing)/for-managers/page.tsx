import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Buildings, CheckCircle } from "@phosphor-icons/react/dist/ssr";
import { CONTACT_EMAIL } from "@/lib/contact";
import { LABEL_PRICE_CENTS } from "@/lib/products";
import { formatPrice } from "@/components/billing/format";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "For managers & labels",
  description:
    "Run the business side for every artist you manage. Explore artist-development tools and planned team features. Keep private artist records in separate accounts.",
  path: "/for-managers",
});

const POINTS = [
  {
    title: "Artist records stay separate",
    body: "Each artist account holds its own profile and saved work. Multi-artist manager access is still developing; do not combine private artist records in one account.",
  },
  {
    title: "48+ music business playbooks, custom-fit to your roster",
    body: "Prepare press kits, split sheets, outreach pitches, registration checklists and budgets for an artist using their own account and facts.",
  },
  {
    title: "Transparent per-seat billing",
    body: `The Label plan is ${formatPrice(LABEL_PRICE_CENTS)} per month per artist seat. This is planned pricing; seats are not available to buy yet.`,
  },
];

export default function ForManagersPage() {
  return (
    <div className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f1dc8a] bg-gold-soft px-3 py-1 text-xs font-bold text-gold-ink">
            <Buildings className="h-3.5 w-3.5" weight="fill" />
            Managers &amp; Labels
          </span>
          <h1 className="mt-4 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
            Handle the business side for every artist you manage.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-ink-soft sm:text-lg">
            Artists can organize their own songs, contracts, press kit and contacts. Full shared-roster features are planned, not a promise of current team access.
          </p>
        </div>

        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {POINTS.map((p) => (
            <li key={p.title} className="rounded-[20px] border border-line bg-muted/30 p-6">
              <CheckCircle className="h-5 w-5 text-brand" weight="fill" />
              <h2 className="mt-3 font-display text-xl font-bold text-ink">{p.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{p.body}</p>
            </li>
          ))}
        </ul>

        <div className="mt-12 rounded-[24px] border border-line bg-parchment p-8 text-center sm:p-10">
          <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
            Managing multiple artists on a roster?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-ink-soft sm:text-base">
            Launch your Enterprise workspace today or contact our team to configure custom Artispreneur playbooks for your roster.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/signup?next=/app/rostr"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white shadow-ap hover:bg-brand-deep"
            >
              Explore artist tools <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex h-11 items-center rounded-full border border-line bg-white px-6 text-sm font-semibold text-ink hover:border-ink/40"
            >
              See Label pricing
            </Link>
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Label plan: managing multiple artists")}`}
              className="inline-flex h-11 items-center rounded-full border border-line bg-white px-6 text-sm font-semibold text-ink-soft hover:text-ink"
            >
              Email us
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

import Link from "next/link";
import type { Metadata } from "next";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { CONTACT_EMAIL } from "@/lib/contact";
import { LABEL_PRICE_CENTS } from "@/lib/products";
import { formatPrice } from "@/components/billing/format";

export const metadata: Metadata = {
  title: "For managers & labels",
  description:
    "Run the business side for the artists you manage. Each artist gets their own Artispreneur Workspace; the Label plan is priced per artist seat.",
};

const POINTS = [
  {
    title: "Same Workspace concept — multi-artist UI",
    body: "Artists get seven teams with agents. Managers and labels get the same underlying Workspace, surfaced as a roster you can run like a project board — not a single-artist chat.",
    title: "One Workspace per artist",
    body: "Every artist you manage gets their own profile, saved files, press kit, contracts and to-do list, so nothing about one artist leaks into another.",
  },
  {
    title: "Everything the artist needs, ready to use",
    body: "Press kits, split sheets, pitches, registration steps, the Academy and the industry contact directory are all included, the same tools independent artists use.",
  },
  {
    title: "Pay per artist seat",
    body: `The Label plan is ${formatPrice(LABEL_PRICE_CENTS)} per month per artist seat. See exactly what's included on the pricing page.`,
  },
];

export default function ForManagersPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-20">
      <SectionHeading
        eyebrow="Managers & labels"
        title="Handle the business side for every artist you manage."
        sub="Artispreneur gives each artist a Workspace that keeps their songs, contracts, press kit and contacts in one place."
        className="mb-10"
      />

      <ul className="space-y-4">
        {POINTS.map((p) => (
          <li key={p.title} className="rounded-ap border border-line bg-card p-6 shadow-ap">
            <h2 className="font-display text-xl font-bold text-ink">{p.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{p.body}</p>
          </li>
        ))}
      </ul>

      <div className="mt-12 rounded-ap bg-brand p-8 text-center sm:p-10">
        <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">Managing more than a couple of artists?</h2>
        <p className="mx-auto mt-3 max-w-xl text-white/90">
          Tell us how many artists you work with and we&apos;ll set up your seats and walk you through getting each artist started.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <a
            href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Label plan: managing multiple artists")}`}
            className="rounded-ap bg-white px-6 py-3 font-semibold text-brand shadow-ap transition-transform hover:-translate-y-0.5"
          >
            Email us
          </a>
          <Link
            href="/pricing"
            className="rounded-ap border border-white/40 px-6 py-3 font-semibold text-white transition-colors hover:bg-white/10"
          >
            See Label pricing
          </Link>
        </div>
      </div>
    </div>
  );
}

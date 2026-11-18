import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Buildings, CheckCircle } from "@phosphor-icons/react/dist/ssr";
import { CONTACT_EMAIL } from "@/lib/contact";
import { LABEL_PRICE_CENTS } from "@/lib/products";
import { formatPrice } from "@/components/billing/format";

export const metadata: Metadata = {
  title: "For managers & labels",
  description:
    "Run the business side for every artist you manage. Isolated workspaces per artist seat on the Artispreneur Label & Enterprise plan.",
};

const POINTS = [
  {
    title: "Isolated Workspace per artist",
    body: "Every artist you manage gets their own profile, saved files, press kit, contracts, and to-do list with Postgres RLS boundaries.",
  },
  {
    title: "48+ ROSTR skills & custom playbooks",
    body: "Press kits, split sheets, outreach pitches, registration steps, Academy lessons, and the industry contact directory are ready across your roster.",
  },
  {
    title: "Transparent per-seat billing",
    body: `The Label plan is ${formatPrice(LABEL_PRICE_CENTS)} per month per artist seat. Add or remove seats cleanly as your roster evolves.`,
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
            Artispreneur gives each roster artist a dedicated Workspace that keeps their songs, contracts, press kit, and contacts organized.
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
            Launch your Enterprise workspace today or contact our team to configure custom ROSTR playbooks for your roster.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/signup?next=/app/rostr"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white shadow-ap hover:bg-brand-deep"
            >
              Launch Label Workspace <ArrowRight className="h-4 w-4" />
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

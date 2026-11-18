import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  Buildings,
  CheckCircle,
  Disc,
  Guitar,
  MicrophoneStage,
  SlidersHorizontal,
  UsersThree,
} from "@phosphor-icons/react/dist/ssr";
import { ALL_ACCESS_PRICE_CENTS, LABEL_PRICE_CENTS } from "@/lib/products";
import { formatPrice } from "@/components/billing/format";

export const metadata: Metadata = {
  title: "Solutions · Independent Artists & Enterprise Labels",
  description:
    "How independent artists, producers, managers, and record labels run their music business on Artispreneur.",
};

const INDIE_SOLUTIONS = [
  {
    icon: MicrophoneStage,
    role: "Recording Artists",
    headline: "From demo to tour-ready business.",
    points: [
      "Generate audience-tuned EPKs and 3-page print PDFs",
      "Pitch verified venues, press, and playlist curators",
      "Launch an EIN ($0 federal) and LLC with guided checklists",
    ],
    href: "/intake",
    cta: "Build my career plan",
  },
  {
    icon: SlidersHorizontal,
    role: "Producers & Beatmakers",
    headline: "Protect every master and producer split.",
    points: [
      "Separate Composition and Sound Recording 100% pools",
      "Pre-fill beat leases, work-for-hire, and split sheets",
      "Ingest stems and export full catalogue valuation sheets",
    ],
    href: "/contracts",
    cta: "Open contract tools",
  },
  {
    icon: Guitar,
    role: "Songwriters",
    headline: "Register works and collect every royalty.",
    points: [
      "Walk through ASCAP, BMI, or SESAC writer/publisher setup",
      "Track missing CAE/IPI numbers and unclaimed royalties",
      "Organize lyrics, co-writer shares, and sync briefs",
    ],
    href: "/official",
    cta: "Start royalty setup",
  },
];

const ENTERPRISE_CAPABILITIES = [
  {
    title: "Isolated per-artist workspaces",
    body: "Every roster artist receives a dedicated Supabase workspace with RLS boundaries so splits, contracts, and inbox actions never cross-contaminate.",
  },
  {
    title: "Custom ROSTR skill registration",
    body: "Encode your label or agency standard operating procedures as live ROSTR skills that activate across selected artist seats.",
  },
  {
    title: "Composio + Cloudflare durable dispatch",
    body: "Connect team Gmail, Drive, and Calendar accounts with human approval gates and offload bulk catalog audits to Cloudflare Durable Agents.",
  },
  {
    title: "Predictable per-seat Stripe billing",
    body: `Scale up or down cleanly at ${formatPrice(LABEL_PRICE_CENTS)}/mo per artist seat with consolidated roster oversight.`,
  },
];

export default function SolutionsPage() {
  const allAccess = formatPrice(ALL_ACCESS_PRICE_CENTS);
  const labelPrice = formatPrice(LABEL_PRICE_CENTS);

  return (
    <div className="bg-white text-ink">
      {/* Header */}
      <section className="border-b border-line bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="ap-eyebrow">Solutions</p>
            <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-6xl">
              Built for solo independents. Ready for full label rosters.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-ink-soft">
              Start as an independent creator for free, or run an entire roster of artists with enterprise workspace governance.
            </p>
          </div>
        </div>
      </section>

      {/* Independent Creators Track */}
      <section id="independent" className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold text-ink sm:text-4xl">
              For independent artists, producers &amp; songwriters
            </h2>
            <p className="mt-3 text-base text-ink-soft">
              Start free, or unlock all 7 AI teams and unlimited skills with All-Access at {allAccess}/month.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {INDIE_SOLUTIONS.map((sol) => (
              <article
                key={sol.role}
                className="flex flex-col justify-between rounded-[22px] border border-line bg-muted/30 p-7"
              >
                <div>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-line text-brand shadow-sm">
                    <sol.icon className="h-5 w-5" weight="duotone" />
                  </span>
                  <p className="mt-4 text-xs font-bold uppercase tracking-[0.12em] text-brand">
                    {sol.role}
                  </p>
                  <h3 className="mt-1.5 font-display text-2xl font-bold text-ink">
                    {sol.headline}
                  </h3>
                  <ul className="mt-4 space-y-2.5">
                    {sol.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2 text-sm text-ink-soft">
                        <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-success" weight="fill" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href={sol.href}
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:underline"
                >
                  {sol.cta} <ArrowRight className="h-4 w-4" />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Enterprise / Agency / Label Layer */}
      <section id="enterprise" className="scroll-mt-20 border-t border-line bg-parchment py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f1dc8a] bg-gold-soft px-3 py-1 text-xs font-bold text-gold-ink">
                <Buildings className="h-3.5 w-3.5" weight="fill" />
                Enterprise &amp; Agency Layer
              </span>
              <h2 className="mt-4 font-display text-3xl font-bold leading-tight text-ink sm:text-5xl">
                Operate every artist on your roster from one command plane.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-ink-soft">
                Designed for independent record labels, management companies, and music agencies. Keep every artist&apos;s contracts, audio, and outreach strictly separated while standardizing execution quality.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/app/rostr"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white shadow-ap hover:bg-brand-deep"
                >
                  Launch Enterprise Workspace <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/for-managers"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-white px-6 text-sm font-semibold text-ink hover:border-ink/40"
                >
                  Manager overview
                </Link>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {ENTERPRISE_CAPABILITIES.map((cap) => (
                <div key={cap.title} className="rounded-2xl border border-line bg-white p-5 shadow-ap">
                  <h3 className="font-display text-lg font-bold text-ink">{cap.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-ink-soft">{cap.body}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-12 rounded-2xl border border-line bg-white p-6 sm:p-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand/10 text-brand">
                <UsersThree className="h-6 w-6" weight="duotone" />
              </span>
              <div>
                <p className="font-display text-xl font-bold text-ink">
                  Label &amp; Agency Plan · {labelPrice}/month per artist seat
                </p>
                <p className="text-sm text-ink-soft">
                  Includes isolated artist workspaces, custom ROSTR skills, and consolidated royalty governance.
                </p>
              </div>
            </div>
            <Link
              href="/pricing"
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-black"
            >
              Compare plans <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

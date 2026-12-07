import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Buildings, MapPin, RocketLaunch, UsersThree } from "@phosphor-icons/react/dist/ssr";
import { CONTACT_EMAIL } from "@/lib/contact";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "Enterprise · Forward-deployed artist development",
  description:
    "Artispreneur Enterprise: forward-deployed artist development managers embed with your label or management team to roll out AI integration across your roster.",
  path: "/enterprise",
});

const ROLE = [
  {
    icon: MapPin,
    title: "Embeds with your team",
    body: "A forward-deployed artist development manager works inside your label or management company — your artists, your release calendar, your way of working.",
  },
  {
    icon: RocketLaunch,
    title: "Rolls out the AI integration",
    body: "Sets up Artispreneur for every artist on the roster: artist records, agents, playbooks, Vault, and the directory — configured to how your team already operates.",
  },
  {
    icon: UsersThree,
    title: "Trains and stays",
    body: "Gets your people fluent, runs the first campaigns with them, and stays engaged through the rollout — not a handoff PDF.",
  },
];

export default function EnterprisePage() {
  return (
    <div className="bg-white text-ink">
      <section className="border-b border-line bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="ap-eyebrow">Enterprise</p>
            <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-6xl">
              Forward-deployed artist development, built on AI.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-ink-soft">
              Artispreneur Enterprise puts an artist development manager inside your
              label or management team to roll out AI integration across your roster —
              on top of the same platform independent artists use every day.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={`mailto:${CONTACT_EMAIL}?subject=Enterprise`}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
              >
                Talk to us <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                href="/solutions#enterprise"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-white px-6 text-sm font-semibold text-ink hover:border-ink/40"
              >
                The roster platform
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-line py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold text-ink">What a forward-deployed manager does</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-3">
            {ROLE.map((r) => (
              <div key={r.title} className="rounded-2xl border border-line bg-white p-6">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand/10 text-brand">
                  <r.icon className="h-5 w-5" weight="duotone" />
                </span>
                <h3 className="mt-4 font-display text-xl text-ink">{r.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{r.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-line py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <h2 className="font-display text-3xl font-bold text-ink">What they deploy</h2>
            <p className="mt-4 text-base leading-relaxed text-ink-soft">
              The AI integration is the Artispreneur platform itself: one workspace per
              artist where agents handle contracts, press kits, catalog splits, PRO
              registration, outreach and the live industry directory — with every outward
              action behind the artist&apos;s approval. For rosters, the command plane
              keeps every artist&apos;s work separated while standardizing quality.
            </p>
            <p className="mt-4 text-base leading-relaxed text-ink-soft">
              Per-seat Label plans are planned, not sold yet — Enterprise conversations
              shape them. <Link href="/solutions#enterprise" className="font-semibold text-brand hover:underline">See the roster layer</Link> or{" "}
              <Link href="/for-managers" className="font-semibold text-brand hover:underline">the manager overview</Link>.
            </p>
          </div>
        </div>
      </section>

      <section className="border-b border-line py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <h2 className="font-display text-3xl font-bold text-ink">Who it is for</h2>
            <p className="mt-4 text-base leading-relaxed text-ink-soft">
              Independent record labels, management companies and music agencies that
              want every artist they represent running a real business — and want a
              person accountable for making the AI side actually happen.
            </p>
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f1dc8a] bg-gold-soft px-3 py-1 text-xs font-bold text-gold-ink">
              <Buildings className="h-3.5 w-3.5" weight="fill" />
              Start the conversation
            </span>
            <h2 className="mt-4 font-display text-3xl font-bold text-ink">How it starts</h2>
            <p className="mt-4 text-base leading-relaxed text-ink-soft">
              Email{" "}
              <a href={`mailto:${CONTACT_EMAIL}?subject=Enterprise`} className="font-semibold text-brand hover:underline">
                {CONTACT_EMAIL}
              </a>{" "}
              with the subject line &ldquo;Enterprise&rdquo; and a sentence about your roster.
              It reaches the founder directly; you will hear back about fit and next steps.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

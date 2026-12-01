import Link from "next/link";
import { ArrowRight, Bank, Buildings, IdentificationBadge, MusicNotes, VinylRecord } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

/**
 * "Get Official" call to action. Sends artists to /official (no account needed) and tags the
 * visit with `from` so the funnel shows which placement brought them in.
 *
 *  - variant "band": full-width homepage section
 *  - variant "card": compact card for the intake roadmap and the app home
 */

const ITEMS = [
  { icon: IdentificationBadge, title: "Free EIN", body: "Straight from IRS.gov, check eligibility" },
  { icon: Buildings, title: "LLC (optional)", body: "Your state's site or a filing service" },
  { icon: Bank, title: "Business bank", body: "Music money in its own account" },
  { icon: MusicNotes, title: "Join a PRO", body: "Compare eligibility, fees and terms" },
  { icon: VinylRecord, title: "Claim your tracks", body: "The MLC, SoundExchange, Spotify and more" },
];

export function GetOfficialCta({ from, variant = "band", className }: { from: string; variant?: "band" | "card"; className?: string }) {
  const href = `/official?from=${encodeURIComponent(from)}`;

  if (variant === "card") {
    return (
      <section className={cn("rounded-ap border border-brand/30 bg-brand/5 p-6", className)} aria-labelledby={`official-cta-${from}`}>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Get Official</p>
        <h2 id={`official-cta-${from}`} className="mt-2 font-display text-2xl font-bold text-ink">
          Make your music a real business
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          Get your free EIN, open a business bank account, join a PRO and claim your tracks. We link you straight to the official sites and
          keep a checklist for review. Completion time and requirements vary.
        </p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {ITEMS.map((i) => (
            <li key={i.title} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1 text-xs font-semibold text-ink">
              <i.icon className="h-3.5 w-3.5 text-brand" aria-hidden />
              {i.title}
            </li>
          ))}
        </ul>
        <Link
          href={href}
          className="mt-5 inline-flex items-center gap-2 rounded-ap bg-brand px-5 py-3 font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
        >
          Get my free EIN now <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </section>
    );
  }

  return (
    <section className={cn("border-y border-line bg-card", className)} aria-labelledby="official-cta-band">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">Get Official</p>
            <h2 id="official-cta-band" className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
              Become an official business in one sitting.
            </h2>
            <p className="mt-4 text-lg text-ink-soft">
              Labels, venues, brands and banks take you more seriously when you&apos;re official. Start with your free EIN right now, no account
              needed. We send you straight to IRS.gov and walk you through the rest.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={href}
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-brand px-6 font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
              >
                Get my free EIN now <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                href={`${href}&path=company`}
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-line px-6 font-semibold text-ink transition-colors hover:border-ink"
              >
                I want an LLC first
              </Link>
            </div>
            <p className="mt-3 text-sm text-ink-faint">Your EIN is always free from the IRS. Never pay a website for it.</p>
          </div>
          <ol className="grid gap-3 sm:grid-cols-2">
            {ITEMS.map((i, idx) => (
              <li key={i.title} className={cn("ap-card flex gap-3 p-4", idx === ITEMS.length - 1 && "sm:col-span-2")}>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink font-display text-sm font-bold text-gold">{idx + 1}</span>
                <span>
                  <span className="flex items-center gap-1.5 font-semibold text-ink">
                    <i.icon className="h-4 w-4 text-brand" aria-hidden />
                    {i.title}
                  </span>
                  <span className="mt-0.5 block text-sm text-ink-soft">{i.body}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

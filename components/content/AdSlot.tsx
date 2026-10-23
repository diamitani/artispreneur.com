import Link from "next/link";

/**
 * AdSlot (WS8E). Content pages only: never render inside the app, chat, or
 * checkout. Monetization order (Patrick, 2026-09-15): house ads first,
 * newsletter sponsorships second, ticket affiliates third, display ads last.
 *
 * - House ads are LIVE with no configuration.
 * - Sponsor, affiliate, and display slots stay DORMANT until Patrick sets
 *   the matching env flag AND id. A dormant slot renders nothing, so no
 *   empty box or layout shift appears on the page.
 * - Every paid slot is labeled "Sponsored" and reserves a fixed height so
 *   content never shifts when a network fills it (CLS safe).
 */

export type AdSurface = "blog" | "daily" | "directory" | "academy";

const HOUSE_ADS: Record<
  string,
  { eyebrow: string; title: string; body: string; href: string; cta: string }
> = {
  "all-access": {
    eyebrow: "Artispreneur All-Access",
    title: "Every skill, every agent, one price.",
    body: "All-Access is $96.45 per year, about $8.04 per month effective. Every Artist Shop skill is free for members, plus the full Academy and directory CSV export.",
    href: "/pricing",
    cta: "See All-Access",
  },
  academy: {
    eyebrow: "Artispreneur Academy",
    title: "Learn the business the industry never taught you.",
    body: "Free courses with video up top and the full written lesson underneath. Start the first lesson free, no card required.",
    href: "/academy",
    cta: "Browse free courses",
  },
  directory: {
    eyebrow: "Industry Directory",
    title: "53,612 music industry contacts, searchable free.",
    body: "Venues, curators, press, radio, and blogs. Browse free and sign in for contact details and CSV export.",
    href: "/directory",
    cta: "Search the directory",
  },
  audit: {
    eyebrow: "Free Artist Audit",
    title: "Find the money and the gaps in your career setup.",
    body: "Run the free audit: registrations, royalties, profiles, and release readiness checked in one pass.",
    href: "/audit",
    cta: "Run the free audit",
  },
};

function envOn(name: string): boolean {
  return process.env[name] === "true";
}

export function AdSlot({
  surface,
  house = "all-access",
  slot = "inline",
}: {
  surface: AdSurface;
  house?: keyof typeof HOUSE_ADS;
  slot?: string;
}) {
  // Display network (last priority). Dormant until Patrick provides an ID.
  const displayOn =
    envOn("NEXT_PUBLIC_ADS_DISPLAY_ENABLED") &&
    Boolean(process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID);
  // Ticket affiliates (third priority). Dormant until an affiliate ID exists.
  const affiliateOn =
    envOn("NEXT_PUBLIC_ADS_AFFILIATE_ENABLED") &&
    Boolean(process.env.NEXT_PUBLIC_TICKET_AFFILIATE_ID);
  // Newsletter sponsorship (second priority) renders in newsletter blocks,
  // not here; this slot falls through to house ads until display/affiliate
  // are configured, so the surface is never blank.

  if (displayOn) {
    return (
      <aside
        aria-label="Advertisement"
        data-ad-surface={surface}
        data-ad-slot={slot}
        className="my-10"
      >
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-faint">
          Sponsored
        </p>
        <div
          className="flex min-h-[120px] items-center justify-center rounded-ap border border-line bg-elevated text-sm text-ink-faint"
          style={{ minHeight: 120 }}
        >
          Display ad slot reserved. Network: AdSense (ID configured by owner).
        </div>
      </aside>
    );
  }

  if (affiliateOn) {
    return (
      <aside
        aria-label="Sponsored ticket links"
        data-ad-surface={surface}
        data-ad-slot={slot}
        className="my-10 rounded-ap border border-line bg-elevated p-6"
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-faint">
          Sponsored
        </p>
        <p className="mt-2 font-display text-xl font-bold text-ink">
          See the artists you read about, live.
        </p>
        <p className="mt-2 text-ink-soft">
          Ticket links on this page are affiliate links provided by our
          ticketing partner. Prices are set by the seller at checkout.
        </p>
        <Link
          href="/daily"
          className="mt-4 inline-block font-semibold text-brand hover:underline"
        >
          Browse today&apos;s music news
        </Link>
      </aside>
    );
  }

  const ad = HOUSE_ADS[house] ?? HOUSE_ADS["all-access"];
  return (
    <aside
      aria-label={ad.eyebrow}
      data-ad-surface={surface}
      data-ad-slot={slot}
      data-ad-kind="house"
      className="my-10 rounded-ap border border-brand/30 bg-brand/5 p-6 sm:p-8"
      style={{ minHeight: 120 }}
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
        {ad.eyebrow}
      </p>
      <p className="mt-2 font-display text-2xl font-bold text-ink">{ad.title}</p>
      <p className="mt-2 max-w-2xl text-ink-soft">{ad.body}</p>
      <Link
        href={ad.href}
        className="mt-4 inline-flex rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-deep"
      >
        {ad.cta}
      </Link>
    </aside>
  );
}

/**
 * Sponsorship slot for the newsletter surface. Dormant until a sponsor ID
 * is set; renders nothing while dormant so the email block stays clean.
 */
export function SponsorshipSlot() {
  const on =
    envOn("NEXT_PUBLIC_ADS_SPONSOR_ENABLED") &&
    Boolean(process.env.NEXT_PUBLIC_NEWSLETTER_SPONSOR_ID);
  if (!on) return null;
  return (
    <aside
      aria-label="Newsletter sponsor"
      className="my-6 rounded-ap border border-line bg-elevated p-5"
      style={{ minHeight: 90 }}
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-faint">
        Sponsored
      </p>
      <p className="mt-1 text-sm text-ink-soft">
        This edition of the Artispreneur Brief is sponsored by a partner
        selected by the Artispreneur team.
      </p>
    </aside>
  );
}

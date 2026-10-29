import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/primitives";
import { POINT_ACTIONS, MAX_POINTS_DISCOUNT_CENTS, POINTS_MONTHLY_FLOORS_CENTS } from "@/lib/points";
import {
  ALL_ACCESS_PRICE_CENTS,
  ALL_ACCESS_MINIMUM_CHECKOUT_CENTS,
  formatPriceCents,
} from "@/lib/products";
import { referralEarningCents } from "@/lib/referral";

/**
 * WS13 Campaign landing: C10 Points + Referral (public explainer).
 * Source of truth: CAMPAIGN-TEST-PACKAGE-2026-10-23.md, Campaign 10, Landing
 * page. Five required sections: hero with the exact hook and a live math
 * example, how points work, how referral works, stacking example, dashboard
 * preview and rules with the start building CTA.
 * Primary CTA: Build your profile and get your link.
 * The numbers on this page are not copy inventions: the earn table renders
 * from POINT_ACTIONS in lib/points.ts and every price and earning is
 * computed from lib/products.ts and lib/referral.ts constants.
 *
 * TODO(WS12): emit landing_view with the Part 1 attribution properties
 * through the WS12 client helper when it lands in tree. No WS12 landing
 * helper exists at build time; do not fork it here.
 */

export const metadata: Metadata = {
  title: "Build your profile, cut your price in half; your link pays you 20%",
  description:
    "Complete your Artispreneur artist profile to earn points worth up to 50% off a monthly All-Access payment, down to a $10 floor per month. Share your personal link and earn 20% credit on what artists actually pay each month.",
  alternates: { canonical: "/points-and-referrals" },
};

const BUILD_HREF = `/signup?next=${encodeURIComponent("/app/profile")}`;

const fullPrice = formatPriceCents(ALL_ACCESS_PRICE_CENTS);
const floorPrice = formatPriceCents(ALL_ACCESS_MINIMUM_CHECKOUT_CENTS);
const maxDiscount = formatPriceCents(MAX_POINTS_DISCOUNT_CENTS);
const fullPriceEarning = formatPriceCents(
  referralEarningCents(ALL_ACCESS_PRICE_CENTS),
);
const floorPriceEarning = formatPriceCents(
  referralEarningCents(ALL_ACCESS_MINIMUM_CHECKOUT_CENTS),
);
const proFloorPrice = formatPriceCents(POINTS_MONTHLY_FLOORS_CENTS.pro);
const labelFloorPrice = formatPriceCents(POINTS_MONTHLY_FLOORS_CENTS.label);

export default function PointsAndReferralsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      {/* Section 1: Hero with the exact hook and the math */}
      <section className="grid gap-10 lg:grid-cols-[1fr_380px] lg:items-start">
        <div>
          <Eyebrow>Points and referrals</Eyebrow>
          <h1 className="mt-4 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
            Build your profile, cut your price in half; your link pays you
            20%
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft">
            Finish your artist profile to earn points worth up to half off,
            then share your link and earn credit every time an artist joins
            through you.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href={BUILD_HREF} size="lg">
              Build your profile and get your link
            </ButtonLink>
            <ButtonLink href="#how-points-work" variant="secondary" size="lg">
              See how points work
            </ButtonLink>
          </div>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-soft">
            Your completed profile also becomes a public artist page people
            can find, with your referral link in its share buttons. One
            profile, two payoffs.
          </p>
        </div>

        <aside
          aria-label="Price math example"
          className="rounded-ap border border-line bg-elevated p-6"
        >
          <h2 className="font-display text-xl font-bold text-ink">
            The math, plainly
          </h2>
          <ul className="mt-4 space-y-3 text-sm">
            <li className="rounded-[10px] border border-line bg-card px-4 py-3">
              <span className="block font-medium text-ink">
                All-Access, full price
              </span>
              <span className="mt-1 block text-xs font-semibold text-ink-soft">
                {fullPrice} per month, billed monthly
              </span>
            </li>
            <li className="rounded-[10px] border border-line bg-card px-4 py-3">
              <span className="block font-medium text-ink">
                With max profile points
              </span>
              <span className="mt-1 block text-xs font-semibold text-ink-soft">
                {floorPrice} per month. Points save up to {maxDiscount}.
              </span>
            </li>
            <li className="rounded-[10px] border border-line bg-card px-4 py-3">
              <span className="block font-medium text-ink">
                Your link, at full price
              </span>
              <span className="mt-1 block text-xs font-semibold text-ink-soft">
                An artist pays {fullPrice} per month; you earn{" "}
                {fullPriceEarning} in account credit each month they pay.
              </span>
            </li>
          </ul>
          <p className="mt-4 text-xs leading-relaxed text-ink-faint">
            Real plan math from the live price and the 20 percent referral
            rule, not a promotion mock up.
          </p>
        </aside>
      </section>

      {/* Section 2: How points work */}
      <section id="how-points-work" className="mt-16 scroll-mt-24">
        <h2 className="font-display text-3xl font-bold text-ink">
          How points work
        </h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-ink-soft">
          Points are earned once for each part of your artist profile you
          build out: 1 point is 1 cent of discount. The
          discount is capped at 50 percent off a monthly payment, so the lowest
          monthly price points can reach on All-Access is {floorPrice} per
          month, the floor price. Draft floors on other tiers are{" "}
          {proFloorPrice} per month on Pro and {labelFloorPrice} per seat per
          month on Label. The table below is the live earn table, the same
          one your dashboard uses.
        </p>
        <div className="mt-8 overflow-x-auto rounded-ap border border-line bg-card">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line text-ink">
                <th className="px-5 py-3 font-semibold">Profile action</th>
                <th className="px-5 py-3 font-semibold">Points</th>
                <th className="px-5 py-3 font-semibold">Worth</th>
              </tr>
            </thead>
            <tbody className="text-ink-soft">
              {POINT_ACTIONS.map((a) => (
                <tr key={a.id} className="border-b border-line last:border-0">
                  <td className="px-5 py-3 font-medium text-ink">{a.label}</td>
                  <td className="px-5 py-3 tabular-nums">{a.points}</td>
                  <td className="px-5 py-3 tabular-nums">
                    {formatPriceCents(a.points)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm text-ink-soft">
          The full table earns more than the cap, so the maximum discount is
          honestly reachable. Points apply at monthly checkout, and an
          abandoned checkout consumes nothing.
        </p>
      </section>

      {/* Section 3: How referral works */}
      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold text-ink">
          How referral works
        </h2>
        <ul className="mt-8 grid gap-4 md:grid-cols-2">
          {[
            {
              title: "Your personal link",
              body: "Every artist gets a personal referral link. Share it in your bio, your posts, or straight to the artists in your circle. Signups through it are credited to you.",
            },
            {
              title: "20 percent of what they actually pay",
              body: "You earn 20 percent of the amount actually paid each month, after any points discount they used. Not 20 percent of a list price nobody paid: of the real monthly payment.",
            },
            {
              title: "Paid as account credit",
              body: "Earnings land as account credit by default, ready to spend inside Artispreneur. Fair rules, real math, no fine print tricks.",
            },
            {
              title: "No self referral, reverses on refund",
              body: "You cannot earn on your own signup. If a referred payment is refunded, the earning on it reverses. The loop rewards real artists joining, nothing else.",
            },
          ].map((c) => (
            <li
              key={c.title}
              className="rounded-ap border border-line bg-card p-6 shadow-ap"
            >
              <h3 className="font-display text-lg font-bold text-ink">
                {c.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {c.body}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* Section 4: Stacking example */}
      <section className="mt-16 rounded-ap border border-line bg-elevated p-8">
        <h2 className="font-display text-3xl font-bold text-ink">
          Points and referral stack independently
        </h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-ink-soft">
          One artist builds a full profile and pays with max points. Their
          referrer still earns on that monthly payment, computed on the amount
          actually paid. Both numbers, shown plainly:
        </p>
        <div className="mt-8 grid gap-4 text-center md:grid-cols-3">
          <div className="rounded-[10px] border border-line bg-card p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-faint">
              Full price
            </p>
            <p className="mt-2 font-display text-3xl font-bold text-ink">
              {fullPrice}
            </p>
            <p className="mt-1 text-sm text-ink-soft">per month, billed monthly</p>
          </div>
          <div className="rounded-[10px] border border-line bg-card p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-faint">
              Buyer pays, max points
            </p>
            <p className="mt-2 font-display text-3xl font-bold text-ink">
              {floorPrice}
            </p>
            <p className="mt-1 text-sm text-ink-soft">per month, with max points</p>
          </div>
          <div className="rounded-[10px] border border-line bg-card p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-faint">
              Referrer earns
            </p>
            <p className="mt-2 font-display text-3xl font-bold text-ink">
              {floorPriceEarning}
            </p>
            <p className="mt-1 text-sm text-ink-soft">
              20 percent of {floorPrice}, in account credit, each month
            </p>
          </div>
        </div>
        <p className="mt-6 text-sm text-ink-soft">
          At full price with no points, the same link earns {fullPriceEarning}{" "}
          on a {fullPrice} monthly payment. Points never reduce the referral rule; the
          referral is always 20 percent of the amount actually paid.
        </p>
      </section>

      {/* Section 5: Dashboard preview and rules + CTA */}
      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold text-ink">
          Your dashboard keeps score
        </h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-ink-soft">
          Inside your account, the points and referral dashboard shows your
          points balance and what it is worth at checkout, which profile
          actions you have completed and which are left, your personal link
          with a copy button, and your referral credit balance. It lives in{" "}
          <Link href="/app/settings" className="font-semibold text-brand hover:underline">
            Settings
          </Link>{" "}
          for signed-in artists, and your profile progress shows on{" "}
          <Link href="/app/profile" className="font-semibold text-brand hover:underline">
            your profile page
          </Link>
          .
        </p>
        <div className="mt-8 rounded-ap border border-line bg-card p-6 shadow-ap">
          <h3 className="font-display text-lg font-bold text-ink">
            The rules, in plain language
          </h3>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-soft">
            <li>Points and referral stack independently.</li>
            <li>
              Referral is 20 percent of the amount actually paid each month,
              paid as account credit by default.
            </li>
            <li>No self referral.</li>
            <li>Earnings reverse on a refund.</li>
            <li>
              Points are redeemable up to 50 percent off a monthly payment.
              Draft floors: All-Access {floorPrice} per month, Pro{" "}
              {proFloorPrice} per month, Label {labelFloorPrice} per seat per
              month.
            </li>
            <li>
              All paid tiers are billed monthly.
            </li>
          </ul>
        </div>
        <div className="mt-10 rounded-ap bg-brand p-10 text-center">
          <h2 className="font-display text-3xl font-bold text-white">
            Do the profile once. Let the link keep working.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-white/90">
            Start building today and watch your price drop as your profile
            fills in.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <ButtonLink
              href={BUILD_HREF}
              variant="secondary"
              size="lg"
              className="border-white bg-white text-brand hover:bg-white/90"
            >
              Build your profile and get your link
            </ButtonLink>
            <ButtonLink
              href="/pricing"
              variant="ghost"
              size="lg"
              className="text-white hover:bg-white/10 hover:text-white"
            >
              See pricing
            </ButtonLink>
          </div>
        </div>
      </section>
    </div>
  );
}

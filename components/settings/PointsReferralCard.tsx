import { headers } from "next/headers";
import { formatPriceCents } from "@/lib/products";
import { discountCentsForBalance, syncPointsAndBalance } from "@/lib/points";
import { ALL_ACCESS_PRICE_CENTS } from "@/lib/products";
import { ensureReferralCode, getReferralCreditBalance, referralLinkForCode } from "@/lib/referral";
import { ReferralLinkCopy } from "./ReferralLinkCopy";

/**
 * Settings section (WS4b): points balance, how to earn more, personal
 * referral link, and referral credit balance. Renders nothing when the
 * points and referral storage is unavailable (migration 034 not applied
 * yet): the feature hides rather than showing a fake balance.
 */
export async function PointsReferralCard({ userId }: { userId: string }) {
  const [points, referralBalance, code] = await Promise.all([
    syncPointsAndBalance(userId),
    getReferralCreditBalance(userId),
    ensureReferralCode(userId),
  ]);
  if (!points || referralBalance === null || !code) return null;

  const discount = discountCentsForBalance(points.balance, ALL_ACCESS_PRICE_CENTS);
  const host = headers().get("host");
  const origin = host ? `https://${host}` : "https://www.artispreneur.com";
  const link = referralLinkForCode(code, origin);

  return (
    <>
      <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
        <h2 className="font-display text-lg">Your points</h2>
        <p className="mt-2 text-sm text-ink-soft">
          You have <strong className="text-ink">{points.balance} points</strong>
          {discount > 0 ? (
            <> worth <strong className="text-ink">{formatPriceCents(discount)} off</strong> All-Access at checkout. Points apply automatically, up to 50 percent off a monthly payment.</>
          ) : (
            <>. Points apply automatically at All-Access checkout, up to 50 percent off a monthly payment.</>
          )}
        </p>
        <ul className="mt-4 space-y-2 text-sm">
          {points.actions.map((a) => (
            <li key={a.id} className="flex items-start justify-between gap-4">
              <span className={a.done ? "text-ink" : "text-ink-soft"}>
                <span className="mr-2 font-bold text-brand">{a.done ? "✓" : "·"}</span>
                {a.label}
                {a.done ? "" : <span className="block pl-6 text-xs text-ink-faint">{a.hint}</span>}
              </span>
              <span className="font-medium text-ink">{a.points} pts</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
        <h2 className="font-display text-lg">Refer artists, earn credit</h2>
        <p className="mt-2 text-sm text-ink-soft">
          Share your personal link. When an artist joins All-Access through it, you earn 20 percent of what they actually pay each month as account credit. Credit is not a cash payout. You cannot earn on your own signup, and earnings reverse if a payment is refunded.
        </p>
        <ReferralLinkCopy link={link} />
        <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-soft">Referral credit balance</dt>
            <dd className="font-medium text-ink">{formatPriceCents(referralBalance)}</dd>
          </div>
        </dl>
      </section>
    </>
  );
}

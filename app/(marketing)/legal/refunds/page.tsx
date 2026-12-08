import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "Refund Policy",
  description:
    "Artispreneur refund policy: all Artist Shop skills are free for members; subscriptions cancel anytime with no prorated refunds; how to request a refund.",
  path: "/legal/refunds",
});

const SECTIONS: Array<{ heading: string; body: string[] }> = [
  {
    heading: "Free skills",
    body: [
      "All Artist Shop skills except the paid EPK Builder are free for signed-in members, so there's nothing to refund on them. For the EPK Builder, tell us anyway if it fails to run because of a problem on our end. If a skill fails to run because of a problem on our end, tell us anyway. It helps us fix it for everyone.",
      "The one-time directory download ($19.99) is refundable within 7 days of purchase, as long as you haven't exported the CSV yet. Once the export is downloaded, the purchase is final.",
    ],
  },
  {
    heading: "Subscriptions (All-Access, Pro & Label)",
    body: [
      "Subscriptions are billed monthly and can be canceled anytime from the billing portal in your settings. One click, no phone calls, no retention maze.",
      "Cancellation stops future renewals. You keep unlimited runs until the end of the month you've already paid for. We don't issue prorated refunds for partial months. Subscriptions are priced for unlimited use, and unlimited is hard to prorate. Label seats you remove mid-month take effect on your next renewal, once Label launches.",
      "Label is planned, not available for purchase yet, so no Label charge can occur until it launches.",
    ],
  },
  {
    heading: "Free tier",
    body: [
      "The free tier: profiles, the business-registration wizard, directory browsing, Academy previews, and all Artist Shop skills, costs nothing, so there's nothing to refund. If something in the free tier didn't work, tell us anyway. It helps us fix it for everyone.",
    ],
  },
  {
    heading: "How to request a refund",
    body: [
      "Contact us through the workspace or the contact details on the site with your account email, what you bought, and the date of purchase. We'll confirm eligibility and process approved refunds to the original payment method within 5-10 business days.",
      "If your request falls outside this policy but you think there's a genuine problem: a billing error, a duplicate charge, a service that clearly didn't do what it said, write in anyway. We'd rather make it right than argue the fine print.",
    ],
  },
  {
    heading: "Chargebacks",
    body: [
      "If you file a chargeback instead of contacting us, the dispute process freezes the funds and usually takes longer for everyone. Talk to us first. In almost every case we can sort it out faster than your bank can.",
    ],
  },
];

export default function RefundsPage() {
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
        Legal
      </p>
      <h1 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">
        Refund Policy
      </h1>
      <p className="mt-3 text-sm text-ink-faint">Last updated: October 2026</p>
      <p className="mt-4 leading-relaxed text-ink-soft">
        Short version: all Artist Shop skills are free for members;
        subscriptions cancel anytime with access through the end of your
        paid month.
      </p>
      {SECTIONS.map((s) => (
        <section key={s.heading} className="mt-8">
          <h2 className="font-display text-xl font-bold text-ink">{s.heading}</h2>
          {s.body.map((p, i) => (
            <p key={i} className="mt-3 leading-relaxed text-ink-soft">
              {p}
            </p>
          ))}
        </section>
      ))}
    </>
  );
}

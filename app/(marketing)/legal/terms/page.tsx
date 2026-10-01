import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Sale",
  description:
    "Artispreneur Terms of Sale: what you're buying (digital AI-powered artist services), account terms, acceptable use, and the limits of what we promise.",
};

const SECTIONS: Array<{ heading: string; body: string[] }> = [
  {
    heading: "What you're buying",
    body: [
      "Artispreneur's 33 Artist Shop skills are free for signed-in members: guided runs of our services (EPKs, bios, release plans, royalty registration help, and similar). What you receive is a digital deliverable produced with you in your workspace — documents, plans, registrations-in-progress, and structured data. Nothing physical is shipped, and no government filing is ever submitted on your behalf: business filings are always reviewed and submitted by you.",
      "All-Access and Label are recurring subscriptions that renew each billing period until you cancel. All-Access adds a 5x token budget for AI runs, the 78K-contact directory with CSV export, and the full Academy. Label adds a multi-artist roster dashboard, team seats, and consolidated royalty analytics, billed per artist seat.",
    ],
  },
  {
    heading: "No guaranteed outcomes",
    body: [
      "We build the work product; we don't guarantee the result. Using a skill or holding a subscription does not guarantee streams, placements, bookings, royalty income, sync deals, or any specific business outcome. The music industry is unpredictable — anyone who promises you a hit is lying.",
      "Royalty estimates, venue lists, and directory data are provided as working tools, not financial or legal advice. Always verify filing details with the relevant agency (IRS, your PRO, your Secretary of State) before you submit anything.",
    ],
  },
  {
    heading: "Your account",
    body: [
      "You need an account to buy anything. You're responsible for keeping your sign-in credentials private and for everything done under your account.",
      "One account per person. All-Access is for a single artist — sharing your All-Access login so others can run services is a violation of these terms and can get the account suspended. Label plans include team seats: invite your people through the roster dashboard instead.",
      "You must be at least 18 (or the age of majority where you live) to make a purchase, or have a parent or guardian complete the purchase for you.",
    ],
  },
  {
    heading: "Acceptable use",
    body: [
      "Use the services for your own legitimate artist business. Don't use them to harass anyone, to generate spam or deceptive content, to infringe someone else's copyright or trademark, or to try to break, scrape, or overload the platform.",
      "The deliverables we produce with you are yours to use in your career — put them in press kits, pitches, and filings. What's not yours: the platform itself, our models, prompts, and software, which stay ours.",
    ],
  },
  {
    heading: "Payments",
    body: [
      "Payments are processed by Stripe. We never see or store your card number. Prices are in US dollars and shown before you pay; taxes may apply depending on where you live.",
      "Subscriptions renew automatically each billing period. You can cancel anytime from the billing portal in your settings — you keep access until the end of the period you've paid for, and there are no prorated refunds for partial periods. Label is billed per artist seat: adding or removing roster seats adjusts your subscription quantity automatically, prorated by Stripe.",
    ],
  },
  {
    heading: "Changes and termination",
    body: [
      "We may update these terms as the product evolves; the version in effect when you buy governs that purchase. If we make a material change, we'll say so plainly.",
      "We can suspend or close accounts that violate these terms, abuse the service, or engage in fraud. If we close your account for cause, any unused paid subscription time is refunded per the refund policy.",
    ],
  },
  {
    heading: "Limitation of liability",
    body: [
      "To the maximum extent the law allows, our liability for any claim related to a purchase is limited to what you actually paid for the service or subscription period in question. We're not liable for indirect or consequential damages — lost gigs, lost deals, lost royalties you hoped to earn.",
      "Nothing here limits rights you have under consumer-protection law that can't be waived.",
    ],
  },
  {
    heading: "Contact",
    body: [
      "Questions about these terms, your purchase, or your account: reach us through the workspace or the contact details on the site, and a human will get back to you.",
    ],
  },
];

export default function TermsPage() {
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
        Legal
      </p>
      <h1 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">
        Terms of Sale
      </h1>
      <p className="mt-3 text-sm text-ink-faint">Last updated: October 2026</p>
      <p className="mt-4 leading-relaxed text-ink-soft">
        Plain-English terms for buying services and subscriptions from
        Artispreneur. If any part of this conflicts with what a button said at
        checkout, what you saw at checkout wins for that purchase.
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

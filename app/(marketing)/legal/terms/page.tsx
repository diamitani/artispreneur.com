import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "Terms of Sale",
  description:
    "Artispreneur Terms of Sale from Diamitani Industries: plans and pricing (Free, All-Access $20/mo, Pro $200/mo, Label $25/seat/mo on waitlist), MCP and API key rules, acceptable use, and liability limits.",
  path: "/legal/terms",
});

const SECTIONS: Array<{ heading: string; body: string[] }> = [
  {
    heading: "Who we are",
    body: [
      "Artispreneur is operated by Diamitani Industries. Artispreneur is its music business name. These terms cover the Artispreneur platform: the website, the skills marketplace, the agents, the EPK builder, the Vault, the directory, the Academy, and the MCP server that connects Artispreneur to Meta Muse and other AI apps.",
      "Questions about these terms: email support@artispreneur.com.",
      "This page is a plain-language summary of the terms. It is a standard legal page, not legal advice.",
    ],
  },
  {
    heading: "What you're buying",
    body: [
      "Artispreneur's Artist Shop skills are free for signed-in members, except the EPK Builder (a one-time $19.99 purchase that includes your first kit; further kits are $5.99 EPK Updates; included with All-Access): guided runs of our services (bios, release plans, royalty registration help, and similar). What you receive is a digital deliverable produced with you in your workspace: documents, plans, registrations-in-progress, and structured data. Nothing physical is shipped, and no government filing is ever submitted on your behalf: business filings are always reviewed and submitted by you.",
      "Plans: Free costs $0. All-Access is $20 per month. Pro is $200 per month. Label is $25 per artist seat per month, and it is on a waitlist until roster features ship: you cannot buy it yet.",
      "All-Access and Pro are monthly subscriptions that renew each month until you cancel. All-Access adds a 5x token budget for AI runs, the 78K-contact directory with CSV export, and the full Academy. Pro includes everything in All-Access, plus higher limits (20x token capacity, up from 5x on All-Access), priority processing and expanded allowances. When Label launches, it will add a multi-artist roster dashboard, team seats, and consolidated royalty analytics, billed per artist seat per month.",
    ],
  },
  {
    heading: "MCP server and API keys",
    body: [
      "Paid plans include access to the Artispreneur MCP server, which lets Meta Muse and other AI apps use your skills and agents. Access uses an API key tied to your account. Free accounts can use the free-taste skills through the MCP server within the free allowance. Paid skills need the matching paid plan.",
      "Keep your key private. Do not share it, post it, or resell access to it. Anyone with your key can use your plan, and usage under your key counts against your account.",
      "We may revoke a key that is shared, resold, or used to abuse the service, and we may suspend the account behind it. If your key leaks, tell us at support@artispreneur.com and we will replace it.",
      "The MCP server is a read-and-build service for your own work. Do not use it to scrape the catalog, overload the platform, or access skills your plan does not include.",
    ],
  },
  {
    heading: "No guaranteed outcomes",
    body: [
      "We build the work product; we don't guarantee the result. Using a skill or holding a subscription does not guarantee streams, placements, bookings, royalty income, sync deals, or any specific business outcome. The music industry is unpredictable. Anyone who promises you a hit is lying.",
      "Royalty estimates, venue lists, and directory data are provided as working tools, not financial or legal advice. Always verify filing details with the relevant agency (IRS, your PRO, your Secretary of State) before you submit anything.",
    ],
  },
  {
    heading: "Your account",
    body: [
      "You need an account to buy anything. You're responsible for keeping your sign-in credentials private and for everything done under your account.",
      "One account per person. All-Access is for a single artist. Sharing your All-Access login so others can run services is a violation of these terms and can get the account suspended. When Label launches, Label plans will include team seats: invite your people through the roster dashboard instead.",
      "You must be at least 18 (or the age of majority where you live) to make a purchase, or have a parent or guardian complete the purchase for you.",
    ],
  },
  {
    heading: "Acceptable use",
    body: [
      "Use the services for your own legitimate artist business. Don't use them to harass anyone, to generate spam or deceptive content, to infringe someone else's copyright or trademark, or to try to break, scrape, or overload the platform.",
      "The deliverables we produce with you are yours to use in your career. Put them in press kits, pitches, and filings. What's not yours: the platform itself, our models, prompts, and software, which stay ours.",
    ],
  },
  {
    heading: "Intellectual property",
    body: [
      "What you make with the service is yours: your songs, lyrics, bios, EPKs, contracts, and plans belong to you.",
      "What makes the service is ours: the Artispreneur platform, its skills, agents, prompts, models, and software belong to Diamitani Industries and are proprietary. Do not copy, resell, or redistribute them, and do not use them to build a competing service.",
    ],
  },
  {
    heading: "Payments",
    body: [
      "Payments are processed by Stripe. We never see or store your card number. Prices are in US dollars and shown before you pay; taxes may apply depending on where you live.",
      "Subscriptions are billed monthly and renew automatically each month until you cancel. You can cancel anytime from the billing portal in your settings. You keep access until the end of the month you've paid for, and there are no prorated refunds for partial months. When Label launches, it will be billed per artist seat per month: adding or removing roster seats will adjust your subscription quantity automatically, prorated by Stripe.",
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
      "To the maximum extent the law allows, our liability for any claim related to a purchase is limited to what you actually paid for the service or subscription month in question. We're not liable for indirect or consequential damages: lost gigs, lost deals, lost royalties you hoped to earn.",
      "Nothing here limits rights you have under consumer-protection law that can't be waived.",
    ],
  },
  {
    heading: "Governing law",
    body: [
      "These terms are governed by the laws of Illinois, without regard to conflict-of-law rules. If we cannot resolve a dispute directly, it will be resolved under Illinois law in a court of competent jurisdiction in Illinois.",
    ],
  },
  {
    heading: "Contact",
    body: [
      "Questions about these terms, your purchase, or your account: email support@artispreneur.com, and a human will get back to you.",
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
      <p className="mt-3 text-sm text-ink-faint">Last updated: November 2026</p>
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

import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/site";
import { rosterEnabled } from "@/lib/roster/flags";

export const metadata: Metadata = pageMetadata({
  title: "Privacy Policy",
  description:
    "Artispreneur privacy policy from Diamitani Industries: what data we collect (account, usage, content, MCP and API keys), payments handled by Stripe, no sale of your data, and your rights.",
  path: "/legal/privacy",
});

const SECTIONS: Array<{ heading: string; body: string[] }> = [
  {
    heading: "Who we are",
    body: [
      "Artispreneur is operated by Diamitani Industries. Artispreneur is its music business name. Questions about this policy: email support@artispreneur.com.",
      "This page is a plain-language summary of how we handle data. It is a standard legal page, not legal advice.",
    ],
  },
  {
    heading: "What we collect",
    body: [
      "Account information: your email address and whatever profile details you choose to add. This is how you sign in and how we know which workspace is yours.",
      "Content you provide: the songs, bios, business details, and other material you give the agent to work with. The service can't build your EPK or register your works without it.",
      "Assistant conversations: what you type to Ask Artie and the other agents, plus the drafts they produce. We keep these in your workspace so you can return to them.",
      "Usage information: which services you run, when, and how they perform. We use this to keep the platform working, to count your free previews and subscription usage, and to decide what to build next.",
      "MCP and API keys: if you connect Artispreneur to Meta Muse or another AI app through our MCP server, we issue an API key tied to your account. We log which key made each request, when, and which tool ran, so we can enforce your plan, spot abuse, and help you if something goes wrong. Your key is a credential. Keep it private and do not share it.",
      "Technical information: standard details like device type, browser, and coarse location, collected to keep the site secure and working.",
    ],
  },
  {
    heading: "What we never collect (or never see)",
    body: [
      "Payments are processed by Stripe. We never see, handle, or store your card number, expiry date, or CVV. That goes straight to Stripe's systems.",
      "We never ask for your Social Security number, and we don't want it. For services that need an SSN-adjacent identifier (like EIN registration walkthroughs), it's encrypted locally in your session and shredded afterward. It never lands in our databases.",
    ],
  },
  {
    heading: "How we use your data",
    body: [
      "To run the service: sign you in, save your workspace, run the services you ask for, and process your purchases.",
      "To improve the product: aggregate, de-identified usage patterns help us see which services work and which need fixing.",
      "To communicate: receipts, service updates, and the occasional product note. No spam, no selling your inbox. You can opt out of non-essential emails anytime.",
    ],
  },
  {
    heading: "Who we share data with",
    body: [
      "We share data only with the vendors needed to run the service, under contracts that limit them to doing their job, or when the law requires it.",
      "Stripe processes payments. Vercel hosts the site and the MCP server. Supabase stores your account, workspace, and subscription records. PostHog provides product analytics.",
      "If you connect an AI app such as Meta Muse to our MCP server, that app sends your requests to our server and receives the skill or agent output you asked for. Your Artispreneur data is not sent to Meta or any other AI provider except as needed to answer the request you made.",
      "We don't sell your personal data. Not to advertisers, not to data brokers, not to anyone.",
      "We don't train AI models on your songs, lyrics, or business plans ourselves (see Free plan AI providers below for what those providers may do). We don't show your private workspace content to other users unless you choose to share it.",
    ],
  },
  {
    heading: "Free plan AI providers",
    body: [
      "Ask Artie runs on AI models from other companies. To answer you, we send the model's provider your messages and the account details Artie needs for the task.",
      "On the free plan, and in the no-signup trial, without your own AI key, those are free models offered through Groq, OpenRouter and NVIDIA (the last through Vercel's AI Gateway). Free providers may keep prompts and replies and use them to improve their models. Don't put anything in a free chat that you need to keep private.",
      "A chat with an attachment, or one that mentions contracts, agreements, licenses, split sheets or NDAs, is not sent to the NVIDIA model on Vercel's AI Gateway. It still goes to the other free providers.",
    ],
  },
  {
    heading: "Cookies and tracking",
    body: [
      "We use the minimum cookies needed: sign-in sessions and basic preferences. We don't run third-party ad trackers on the site.",
    ],
  },
  {
    heading: "How long we keep data",
    body: [
      "Your workspace content stays as long as your account is active. Delete your account and we delete your content within a reasonable period, except for the records we're legally required to keep (like purchase receipts for tax purposes).",
      "Backups may retain copies for a short window after deletion, then they age out.",
    ],
  },
  {
    heading: "Your rights",
    body: [
      "You can ask us at any time for a copy of the personal data we hold about you, to correct it, or to delete your account and its data. Email support@artispreneur.com and we'll handle it.",
      "If you're in a jurisdiction with specific privacy rights (California, the EU, and similar), those rights apply to you. This policy doesn't waive them.",
    ],
  },
  {
    heading: "MCP and AI assistant connections",
    body: [
      "You can connect Artispreneur to Meta Muse, ChatGPT, and other AI apps through our MCP server. The connection uses an API key tied to your Artispreneur account.",
      "The MCP tools serve the same public catalog content shown on this site, plus the skills and agents your plan unlocks. They do not read or write account data you did not ask them to use.",
      "If you use Artispreneur inside another AI app without signing in to Artispreneur, those requests are anonymous: we don't learn your identity in that app, and using the connector doesn't create an Artispreneur account.",
      "As with the rest of the site, our hosting provider keeps standard security and request logs (IP address, browser, timestamps) for a limited window to keep the service secure and reliable, and our per-key rate limiter holds recent request counts briefly in memory.",
      "Please don't send passwords, account credentials, or unreleased music files through a connected AI app. The tools don't need them, and we'd rather not receive them.",
    ],
  },
  {
    heading: "Children",
    body: [
      "Artispreneur is not directed at children under 13, and we don't knowingly collect personal data from them.",
      "You must be at least 18 (or the age of majority where you live) to make a purchase, or have a parent or guardian complete the purchase for you.",
    ],
  },
  {
    heading: "Security",
    body: [
      "We use industry-standard measures, encrypted connections, access controls, and least-privilege infrastructure, to protect your data. No system is perfectly secure, and we'll tell you promptly if something goes wrong on our end.",
    ],
  },
  {
    heading: "Changes to this policy",
    body: [
      "If we change how we handle your data in a meaningful way, we'll say so here and, for significant changes, notify you directly. The date at the top always shows the current version.",
    ],
  },
];

const ROSTER_SECTION = {
  heading: "Sharing with a manager or label",
  body: [
    "A manager or label can invite you to their roster. Nothing is shared unless you accept, and you choose what they can see: songs and splits, royalty gaps and deadlines, or contract status. They can't edit your records, and they don't get your audio files, contract wording, earnings, bank or tax details, or your collaborators' names and emails.",
    "You can change what you share or leave the roster at any time in Settings. Access ends when you do.",
  ],
};

export default function PrivacyPage() {
  const sections = rosterEnabled() ? [...SECTIONS, ROSTER_SECTION] : SECTIONS;
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
        Legal
      </p>
      <h1 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">
        Privacy Policy
      </h1>
      <p className="mt-3 text-sm text-ink-faint">Last updated: December 2026</p>
      <p className="mt-4 leading-relaxed text-ink-soft">
        Short version: we collect what we need to run your workspace, payments
        go through Stripe (we never see your card), and we never sell your data.
      </p>
      {sections.map((s) => (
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

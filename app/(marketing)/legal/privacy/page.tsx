import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Artispreneur privacy policy: what data we collect (account, usage, content you provide), payments handled by Stripe, no sale of your data, and your rights.",
};

const SECTIONS: Array<{ heading: string; body: string[] }> = [
  {
    heading: "What we collect",
    body: [
      "Account information: your email address and whatever profile details you choose to add. This is how you sign in and how we know which workspace is yours.",
      "Content you provide: the songs, bios, business details, and other material you give the agent to work with. The service can't build your EPK or register your works without it.",
      "Usage information: which services you run, when, and how they perform — we use this to keep the platform working, to count your free previews and subscription usage, and to decide what to build next.",
      "Technical information: standard stuff like device type, browser, and coarse location, collected to keep the site secure and working.",
    ],
  },
  {
    heading: "What we never collect (or never see)",
    body: [
      "Payments are processed by Stripe. We never see, handle, or store your card number, expiry date, or CVV — that goes straight to Stripe's systems.",
      "We never ask for your Social Security number, and we don't want it. For services that need an SSN-adjacent identifier (like EIN registration walkthroughs), it's encrypted locally in your session and shredded afterward — it never lands in our databases.",
    ],
  },
  {
    heading: "How we use your data",
    body: [
      "To run the service: sign you in, save your workspace, run the services you ask for, and process your purchases.",
      "To improve the product: aggregate, de-identified usage patterns help us see which services work and which need fixing.",
      "To communicate: receipts, service updates, and the occasional product note. No spam, no selling your inbox — and you can opt out of non-essential emails anytime.",
    ],
  },
  {
    heading: "What we don't do with your data",
    body: [
      "We don't sell your personal data. Not to advertisers, not to data brokers, not to anyone.",
      "We don't use your songs, lyrics, or business plans to train public models, and we don't show your private workspace content to other users.",
      "We share data only with the vendors needed to run the service (hosting, payments via Stripe, analytics) — under contracts that limit them to doing their job — or when the law requires it.",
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
      "You can ask us at any time for a copy of the personal data we hold about you, to correct it, or to delete your account and its data. Contact us through the workspace or the contact details on the site and we'll handle it.",
      "If you're in a jurisdiction with specific privacy rights (California, the EU, and similar), those rights apply to you — this policy doesn't waive them.",
    ],
  },
  {
    heading: "ChatGPT plugin (MCP) requests",
    body: [
      "If you use Artispreneur inside ChatGPT through our plugin (the MCP server at artispreneur.com/mcp), those requests are anonymous: we don't learn your ChatGPT identity, and using the plugin doesn't create an Artispreneur account.",
      "The release-readiness checklist runs only on the six statuses you pick in the conversation (ready, missing, or unknown). Your answers are used to compute the checklist in the moment; we don't save them to an account or profile.",
      "The desk, skill, and starter-prompt tools serve the same public catalog content shown on this site. They don't read or write any user account data.",
      "As with the rest of the site, our hosting provider keeps standard security and request logs (IP address, browser, timestamps) for a limited window to keep the service secure and reliable, and our per-IP rate limiter holds recent request counts briefly in memory.",
      "Please don't send passwords, account credentials, or unreleased music files through the plugin. The tools don't need them, and we'd rather not receive them.",
    ],
  },
  {
    heading: "Security",
    body: [
      "We use industry-standard measures — encrypted connections, access controls, least-privilege infrastructure — to protect your data. No system is perfectly secure, and we'll tell you promptly if something goes wrong on our end.",
    ],
  },
  {
    heading: "Changes to this policy",
    body: [
      "If we change how we handle your data in a meaningful way, we'll say so here and, for significant changes, notify you directly. The date at the top always shows the current version.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
        Legal
      </p>
      <h1 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">
        Privacy Policy
      </h1>
      <p className="mt-3 text-sm text-ink-faint">Last updated: October 2026</p>
      <p className="mt-4 leading-relaxed text-ink-soft">
        Short version: we collect what we need to run your workspace, payments
        go through Stripe (we never see your card), and we never sell your data.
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

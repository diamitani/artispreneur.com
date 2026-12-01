import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "Support",
  description:
    "Get help with Artispreneur: account, billing, product, and ChatGPT plugin support.",
  path: "/support",
});

const SECTIONS: Array<{ heading: string; body: string[] }> = [
  {
    heading: "Email us",
    body: [
      "The fastest way to reach us is email: pat@artispreneur.com. Include the email you signed up with and a short description of what's wrong, and we'll get back to you, usually within one business day.",
    ],
  },
  {
    heading: "Account and billing",
    body: [
      "For subscription changes, cancellations, and refund questions, email us with the account email and the last four digits of the card if it's a charge question. Refunds are handled under the refund policy linked below.",
    ],
  },
  {
    heading: "Using Artispreneur inside ChatGPT",
    body: [
      "Our ChatGPT plugin is free and read-only: it checks release readiness from the statuses you pick and serves our public artist playbooks. It never asks for a password or account access. If it behaves unexpectedly, tell us what you asked and what it answered.",
    ],
  },
];

export default function SupportPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <article className="rounded-ap border border-line bg-card p-8 shadow-ap sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
          Support
        </p>
        <h1 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">
          How can we help?
        </h1>
        <p className="mt-4 leading-relaxed text-ink-soft">
          Real humans run Artispreneur. If something is broken, confusing, or
          charged wrong, tell us and we will fix it or explain it.
        </p>
        {SECTIONS.map((s) => (
          <section key={s.heading} className="mt-8">
            <h2 className="font-display text-xl font-bold text-ink">
              {s.heading}
            </h2>
            {s.body.map((p, i) => (
              <p key={i} className="mt-3 leading-relaxed text-ink-soft">
                {p}
              </p>
            ))}
          </section>
        ))}
        <p className="mt-8 text-sm text-ink-faint">
          You can also reach us at{" "}
          <a
            href="mailto:pat@artispreneur.com"
            className="font-semibold text-brand hover:underline"
          >
            pat@artispreneur.com
          </a>
          . Legal documents:{" "}
          <Link href="/legal/terms" className="text-brand hover:underline">
            Terms of Sale
          </Link>
          ,{" "}
          <Link href="/legal/refunds" className="text-brand hover:underline">
            Refund Policy
          </Link>
          ,{" "}
          <Link href="/legal/privacy" className="text-brand hover:underline">
            Privacy Policy
          </Link>
          .
        </p>
      </article>
    </div>
  );
}

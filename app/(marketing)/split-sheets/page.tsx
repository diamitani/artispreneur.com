import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/primitives";
import { CONTRACT_COUNT } from "@/lib/contracts/library";

/**
 * WS13 Campaign landing: C2 Contracts and splits.
 * Source of truth: CAMPAIGN-TEST-PACKAGE-2026-10-23.md, Campaign 2, Landing page.
 * Five required sections: hero, how it works in 3 steps, the protection rule,
 * what else it covers, FAQ + final CTA.
 * Primary CTA: Create a Free Split Sheet, into the WS10 contract sender
 * surface (signed-in Vault contracts, split sheet template pre-selected).
 * /contracts redirects here (next.config.mjs plus the /contracts page itself).
 *
 * TODO(WS12): emit landing_view (contracts_landing_view) with the Part 1
 * attribution properties through the WS12 client helper when it lands in
 * tree. No WS12 landing helper exists at build time; do not fork it here.
 */

export const metadata: Metadata = {
  title: "Split sheets signed in minutes, free to send",
  description:
    "Create a split sheet in minutes, send it free, and get every writer and producer to sign in one place. Registration stays locked until splits total 100 percent and everyone has signed.",
  alternates: { canonical: "/split-sheets" },
};

const CREATE_HREF = `/signup?next=${encodeURIComponent(
  "/app/vault/contracts/new?template=split-sheet",
)}`;

const STEPS = [
  {
    title: "Create the sheet",
    body: "Add the song title, every writer and producer, and each person's percentage. It takes minutes, right in the room where the song was written.",
  },
  {
    title: "Send one link for everyone to sign",
    body: "One link goes to every writer and producer. Each person signs in the same place. No printing, no scanning, no chasing photos of paper.",
  },
  {
    title: "Download the signed copy",
    body: "When the sheet is fully signed, download the signed copy for your records and keep registration ready to go.",
  },
];

const COVERS = [
  {
    title: "More starter templates in the sender",
    body: `The contract sender carries ${CONTRACT_COUNT} starter templates in all: split sheets first, plus beat licenses, producer, management, booking, sync and venue agreements. Each one starts from your artist record instead of a blank page.`,
  },
  {
    title: "An audit trail on every send",
    body: "Every send, open and signature is recorded, so you can show who agreed, what they agreed to, and when. The record travels with the document.",
  },
  {
    title: "Signed copy storage",
    body: "Signed copies are stored privately on your account in the Artist Vault, ready when a PRO, distributor or label asks for the paperwork.",
  },
  {
    title: "All-Access for the full platform",
    body: "Sending a split sheet is free. All-Access is $20 per month, billed monthly, for the full platform around it: catalog, registrations, EPK, directory and your AI agent team.",
  },
];

const FAQ = [
  {
    q: "Is sending really free?",
    a: "Yes. Creating and sending a split sheet is free, and the person receiving it needs no account to sign. All-Access at $20 per month is for the full platform, not a condition of the send.",
  },
  {
    q: "What does a signer need?",
    a: "Just the link. A signer opens it, reviews the split, and signs in the same flow. No account needed to receive and sign.",
  },
  {
    q: "What if someone will not sign?",
    a: "Then registration stays locked for that song, and the sheet shows exactly whose signature is missing. That is the protection working: the disagreement surfaces now, in the room, not on release day.",
  },
  {
    q: "What if the splits change?",
    a: "Create a new version with the corrected percentages and send it for a fresh round of signatures. The audit trail keeps the earlier version, so the change itself is on record.",
  },
  {
    q: "How is the signed copy stored?",
    a: "Signed copies live privately in your Artist Vault on your account. Only you can open them, and every view and download is logged.",
  },
];

export default function SplitSheetsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      {/* Section 1: Hero */}
      <section className="grid gap-10 lg:grid-cols-[1fr_380px] lg:items-start">
        <div>
          <Eyebrow>Contracts and split sheets</Eyebrow>
          <h1 className="mt-4 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
            Split sheets signed in minutes, free to send
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft">
            Get every writer and producer on the same split, signed before the
            song goes out, so no one argues about money later.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href={CREATE_HREF} size="lg">
              Create a Free Split Sheet
            </ButtonLink>
            <ButtonLink href="#how-it-works" variant="secondary" size="lg">
              How it works
            </ButtonLink>
          </div>
          <p className="mt-4 text-sm font-medium text-ink-soft">
            Free to send. No account needed to receive and sign.
          </p>
        </div>

        {/* Fictional completed sheet preview. Fictional names, labeled. */}
        <aside
          aria-label="Example split sheet"
          className="rounded-ap border border-line bg-elevated p-6"
        >
          <p className="inline-block rounded-full bg-gold-soft px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-gold-ink">
            Example sheet
          </p>
          <h2 className="mt-4 font-display text-xl font-bold text-ink">
            Song: &ldquo;Night Drive&rdquo;
          </h2>
          <ul className="mt-4 space-y-3 text-sm">
            {[
              ["Writer A", "50%", "Signed"],
              ["Writer B", "30%", "Signed"],
              ["Producer C", "20%", "Signed"],
            ].map(([name, pct, status]) => (
              <li
                key={name}
                className="flex items-center justify-between gap-3 rounded-[10px] border border-line bg-card px-4 py-3"
              >
                <span className="font-medium text-ink">{name}</span>
                <span className="text-xs font-semibold text-ink-soft">
                  {pct} · {status}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 flex items-center justify-between rounded-[10px] bg-ink px-4 py-3 text-sm font-semibold text-white">
            <span>Total</span>
            <span>100%</span>
          </p>
          <p className="mt-4 text-xs leading-relaxed text-ink-faint">
            Fictional names and song shown. No real artist contract, name or
            signature appears in this example.
          </p>
        </aside>
      </section>

      {/* Section 2: How it works */}
      <section id="how-it-works" className="mt-16 scroll-mt-24">
        <h2 className="font-display text-3xl font-bold text-ink">
          How it works in 3 steps
        </h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className="rounded-ap border border-line bg-card p-6 shadow-ap"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
                {i + 1}
              </span>
              <h3 className="mt-4 font-display text-lg font-bold text-ink">
                {s.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {s.body}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Section 3: The protection rule */}
      <section className="mt-16 rounded-ap border border-line bg-elevated p-8">
        <h2 className="font-display text-3xl font-bold text-ink">
          The protection rule
        </h2>
        <p className="mt-4 max-w-3xl leading-relaxed text-ink-soft">
          A split sheet on Artispreneur will not move forward until two things
          are true: the splits total 100 percent, and every listed person has
          signed. Until both are true, registration stays locked.
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-[10px] border border-line bg-card p-5">
            <h3 className="font-display text-lg font-bold text-ink">
              Splits must total 100 percent
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              If the numbers add to 90, the sheet stops, in red, in the room.
              Nobody discovers a missing 10 percent after the song is out and
              earning.
            </p>
          </div>
          <div className="rounded-[10px] border border-line bg-card p-5">
            <h3 className="font-display text-lg font-bold text-ink">
              Everyone listed must sign
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              A verbal yes is not a signature. Requiring every writer and
              producer to sign protects the writers and producers themselves:
              their share is on record before registration, pitching or payment
              depends on it.
            </p>
          </div>
        </div>
      </section>

      {/* Section 4: What else it covers */}
      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold text-ink">
          What else it covers
        </h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {COVERS.map((c) => (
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
        <p className="mt-6 text-sm text-ink-soft">
          Signed-in members browse and start every template in the{" "}
          <Link
            href={`/signup?next=${encodeURIComponent("/app/vault/contracts")}`}
            className="font-semibold text-brand hover:underline"
          >
            Vault contract sender
          </Link>
          .
        </p>
      </section>

      {/* Section 5: FAQ + final CTA */}
      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold text-ink">Questions</h2>
        <div className="mt-6 divide-y divide-line rounded-ap border border-line bg-card">
          {FAQ.map((f) => (
            <details key={f.q} className="group p-5">
              <summary className="cursor-pointer list-none font-semibold text-ink marker:hidden">
                <span className="flex items-center justify-between gap-4">
                  {f.q}
                  <span
                    className="text-brand transition-transform group-open:rotate-45"
                    aria-hidden
                  >
                    +
                  </span>
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                {f.a}
              </p>
            </details>
          ))}
        </div>
        <p className="mt-6 text-xs leading-relaxed text-ink-faint">
          Artispreneur is not a law firm and these templates are starting
          points, not legal advice. Have an entertainment attorney review an
          agreement before anyone signs when the deal is large or unusual.
        </p>
        <div className="mt-10 rounded-ap bg-brand p-10 text-center">
          <h2 className="font-display text-3xl font-bold text-white">
            Do the split in the room, not after the song blows up
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-white/90">
            Create the sheet today, send it free, and get signatures back
            before the song is uploaded anywhere.
          </p>
          <div className="mt-6">
            <ButtonLink
              href={CREATE_HREF}
              variant="secondary"
              size="lg"
              className="border-white bg-white text-brand hover:bg-white/90"
            >
              Create a Free Split Sheet
            </ButtonLink>
          </div>
        </div>
      </section>
    </div>
  );
}

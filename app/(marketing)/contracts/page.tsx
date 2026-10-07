import type { Metadata } from "next";
import Link from "next/link";
import { LockKey, MusicNotes, Signature, Warning } from "@phosphor-icons/react/dist/ssr";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  CONTRACT_COUNT,
  listContracts,
} from "@/lib/contracts/library";
import { CONTRACT_DISCLAIMER } from "@/lib/contracts/prefill";
import { BRAND, PRODUCT_AREAS } from "@/lib/brand";
import TemplatePicker from "@/components/vault/TemplatePicker";
import { JsonLd } from "@/components/seo/JsonLd";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.artispreneur.com";
const PATH = "/contracts";
const TITLE = "Music Contract Templates: Split Sheets, Beat Licenses & More";
const DESCRIPTION = `${CONTRACT_COUNT} music contract templates for independent artists: split sheets, beat licenses, producer, management, booking, sync and venue agreements. Pre-filled from your artist record and stored privately in The Artist Vault.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: { title: TITLE, description: DESCRIPTION, url: PATH, type: "website" },
};

/** Signing up returns the artist straight to the pre-filled builder for that template. */
const SIGNUP_HREF = `/signup?next=${encodeURIComponent("/app/vault/contracts/new?template=")}{id}`;

const FAQ = [
  {
    q: "Are these music contract templates free?",
    a: "Yes. Every template is free for signed-in Artispreneur members. Create an account, pick a template and it is pre-filled from your artist record.",
  },
  {
    q: "What is a split sheet and when do I need one?",
    a: "A split sheet records who wrote a song and each writer's ownership percentage. Fill it in right after the writing session, before the song is released or registered with a PRO. Percentages must total 100%.",
  },
  {
    q: "How does pre-filling from my artist record work?",
    a: "You save your legal name, company, address and PRO details once in The Artist Vault. Every new contract uses them. Pick a song from your catalog and its title, ISRC and collaborator splits fill in too.",
  },
  {
    q: "Who can see my contracts?",
    a: "Only you. Contracts are stored privately on your account, signed copies are kept in private storage and open through links that expire in 60 seconds, and every edit, download and upload is logged.",
  },
  {
    q: "Is this legal advice?",
    a: "No. Artispreneur is not a law firm and the templates are starting points. Each contract lists the red flags to watch for, but have an entertainment attorney review it before anyone signs.",
  },
];

function schema(cards: ReturnType<typeof listContracts>) {
  const url = `${SITE}${PATH}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE}/#organization`,
        name: BRAND.name,
        url: SITE,
        logo: `${SITE}/artispreneur-logo.png`,
        slogan: BRAND.tagline,
      },
      {
        "@type": "CollectionPage",
        "@id": `${url}#webpage`,
        url,
        name: TITLE,
        description: DESCRIPTION,
        inLanguage: "en-US",
        isPartOf: { "@type": "WebSite", "@id": `${SITE}/#website`, url: SITE, name: BRAND.name },
        publisher: { "@id": `${SITE}/#organization` },
        breadcrumb: { "@id": `${url}#breadcrumb` },
        mainEntity: { "@id": `${url}#templates` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE },
          { "@type": "ListItem", position: 2, name: "Music Contract Templates", item: url },
        ],
      },
      {
        "@type": "ItemList",
        "@id": `${url}#templates`,
        name: "Music contract templates",
        numberOfItems: cards.length,
        itemListElement: cards.map((c, i) => ({
          "@type": "ListItem",
          position: i + 1,
          item: {
            "@type": "DigitalDocument",
            name: c.title,
            description: c.summary,
            genre: c.categoryLabel,
            url: `${url}#${c.id}`,
            isAccessibleForFree: true,
            publisher: { "@id": `${SITE}/#organization` },
          },
        })),
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: FAQ.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };
}

export default function ContractsLandingPage() {
  const cards = listContracts();
  const steps = [
    { icon: Signature, title: "Pick a template", body: `${CONTRACT_COUNT} agreements for songwriting, production, licensing, management, live shows and brand deals.` },
    { icon: MusicNotes, title: "It fills itself in", body: "Your name, company, address and PRO from your Vault. The song, ISRC and splits from your catalog." },
    { icon: LockKey, title: "Keep it private", body: "Edit, download, print to PDF and upload the signed copy. Only you can see it, and every change is logged." },
  ];

  return (
    <div>
      <JsonLd data={schema(cards)} />

      <section className="relative overflow-hidden border-b border-line">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(700px 300px at 85% -10%, rgb(192 39 45 / 0.10), transparent 70%), radial-gradient(500px 260px at 0% 110%, rgb(217 119 6 / 0.10), transparent 70%)",
          }}
          aria-hidden
        />
        <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-14 sm:px-6 sm:pt-20">
          <nav aria-label="Breadcrumb" className="text-sm text-ink-faint">
            <Link href="/" className="hover:text-ink">Home</Link> <span aria-hidden>/</span> <span className="text-ink">Contracts</span>
          </nav>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.24em] text-brand">{PRODUCT_AREAS.vault.name}</p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-bold leading-[1.05] tracking-tight text-ink sm:text-6xl">
            Music contracts that already know you.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft sm:text-xl">
            {CONTRACT_COUNT} templates for independent artists, from split sheets to management deals. Pick one and it
            arrives pre-filled from your artist record and catalog, then lives privately in your Vault.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={SIGNUP_HREF.replace("{id}", "split-sheet")}
              className="inline-flex h-12 items-center rounded-xl bg-brand px-6 text-base font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
            >
              Create a free split sheet
            </Link>
            <a href="#templates" className="inline-flex h-12 items-center rounded-xl border border-line bg-card px-6 text-base font-semibold text-ink hover:border-ink">
              Browse all {CONTRACT_COUNT}
            </a>
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-muted/60">
        <ol className="mx-auto grid max-w-6xl gap-4 px-4 py-10 sm:px-6 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="rounded-2xl border border-line bg-card p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-brand">
                  <s.icon className="h-5 w-5" weight="duotone" aria-hidden />
                </span>
                <span className="text-xs font-bold tracking-[0.2em] text-ink-faint">0{i + 1}</span>
              </div>
              <h2 className="mt-4 font-display text-lg font-bold text-ink">{s.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="templates" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6">
        <h2 className="font-display text-3xl font-bold text-ink">All music contract templates</h2>
        <p className="mt-2 max-w-2xl text-ink-soft">Every template lists what it affects and the red flags to watch for before you sign.</p>
        <div className="mt-6">
          <TemplatePicker
            cards={cards}
            categories={CATEGORY_ORDER.map((id) => ({ id, label: CATEGORY_LABELS[id] }))}
            hrefFor={SIGNUP_HREF}
            ctaLabel="Create it free"
          />
        </div>
        {/* Crawlable index: every template by category, with anchors the schema points at. */}
        <div className="mt-12 grid gap-8 md:grid-cols-2">
          {CATEGORY_ORDER.map((cat) => {
            const inCat = cards.filter((c) => c.category === cat);
            if (!inCat.length) return null;
            return (
              <div key={cat}>
                <h3 className="font-display text-lg font-bold text-ink">{CATEGORY_LABELS[cat]}</h3>
                <dl className="mt-3 space-y-3">
                  {inCat.map((c) => (
                    <div key={c.id} id={c.id} className="scroll-mt-24">
                      <dt className="text-sm font-semibold text-ink">{c.title}</dt>
                      <dd className="text-sm text-ink-soft">{c.summary}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            );
          })}
        </div>
      </section>

      <section className="border-t border-line bg-muted/60">
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
          <h2 className="font-display text-3xl font-bold text-ink">Questions artists ask</h2>
          <div className="mt-6 divide-y divide-line rounded-ap border border-line bg-card">
            {FAQ.map((f) => (
              <details key={f.q} className="group p-5">
                <summary className="cursor-pointer list-none font-semibold text-ink marker:hidden">
                  <span className="flex items-center justify-between gap-4">
                    {f.q}
                    <span className="text-brand transition-transform group-open:rotate-45" aria-hidden>+</span>
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-ink-soft">{f.a}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 flex items-start gap-2 text-xs text-ink-faint">
            <Warning className="mt-0.5 h-4 w-4 shrink-0" /> {CONTRACT_DISCLAIMER}
          </p>
        </div>
      </section>
    </div>
  );
}

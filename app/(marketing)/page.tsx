import Link from "next/link";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { DirectoryShowcase } from "@/components/marketing/DirectoryShowcase";
import {
  ArrowRight,
  Books,
  CheckCircle,
  Clock,
  IdentificationCard,
  Robot,
  ShareNetwork,
  Storefront,
} from "@phosphor-icons/react/dist/ssr";
import { HERO_HEADLINE, TAGLINE } from "@/lib/content";
import { ALL_ACCESS_PRICE_CENTS, LABEL_PRICE_CENTS } from "@/lib/products";
import { formatPrice } from "@/components/billing/format";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import { getFlagshipSkills } from "@/lib/skills/flagship";
import { getSkills } from "@/lib/skills/catalog";
import { DESKS, DESK_KINDS } from "@/lib/desks/config";
import { SkillIconTile } from "@/components/skills/SkillIcon";
import { Badge, Eyebrow } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/button";

/**
 * Marketing homepage — Design System v2 ("Laurel") + IA v2 ("Artist Record").
 * Hero → proof → how it works (the loop) → four pillars → skills →
 * agent team → values → pricing → closing CTA.
 * Every number on this page comes from code or founder-stated facts.
 */

const LOOP = [
  { n: "01", icon: IdentificationCard, title: "Build your record", body: "Answer eleven questions, add your catalog and materials. One record, read by every agent." },
  { n: "02", icon: Storefront, title: "Run a skill", body: "Pick a job — EPK, bio, split sheet, EIN. A form and an agent finish it with you, using your facts." },
  { n: "03", icon: Books, title: "Save to your Library", body: "Every deliverable saves automatically, dated and versioned. Nothing lives in a chat you can’t find." },
  { n: "04", icon: ShareNetwork, title: "Share and keep it current", body: "Send a link, export a PDF. When your facts change, update once and rebuild." },
];

const VALUES = [
  { title: "Quality", body: "World-class outputs. No invented press, stats or credits — ever." },
  { title: "Professionalism", body: "You look like a pro, and we deliver like one." },
  { title: "Accessible", body: "The industry brought closer, in plain language, with a real free tier." },
  { title: "Effective", body: "Every skill ends in a saved deliverable and a next action." },
  { title: "Fun", body: "It’s hard out here. This part should feel good." },
];

export default function MarketingHome() {
  const flagship = getFlagshipSkills().slice(0, 6);
  const skillCount = getSkills().length;
  const allAccess = formatPrice(ALL_ACCESS_PRICE_CENTS);
  const label = formatPrice(LABEL_PRICE_CENTS);

  return (
    <>
      {/* ───────────────────────── Hero ───────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="ap-paper absolute inset-x-0 top-0 -z-10 h-[78%]" aria-hidden="true" />
        <div className="mx-auto grid max-w-6xl gap-12 px-4 pb-16 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:pb-24">
          <div>
            <Eyebrow>{TAGLINE}</Eyebrow>
            <h1 className="mt-4 font-display text-[2.75rem] font-bold leading-[1.04] text-ink sm:text-6xl lg:text-[4.25rem]">
              {HERO_HEADLINE}
            </h1>
            <span className="ap-rule mt-6" />
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">
              Artispreneur is the on-demand label you control: one record of your career, an agent team that works from
              it, and every deliverable saved — ready to update and share.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/intake" size="lg">
                Get my free roadmap <ArrowRight className="h-4 w-4" />
              </ButtonLink>
              <ButtonLink href="/services" size="lg" variant="secondary">
                Browse {skillCount} skills
              </ButtonLink>
            </div>
            <p className="mt-4 text-sm text-ink-faint">Free to start. No card needed.</p>
          </div>

          {/* Product composition: a sample artist record (clearly labeled) */}
          <div className="relative">
            <div className="ap-stage rounded-[24px] p-4 shadow-ap-xl sm:p-6">
              <div className="rounded-2xl bg-card p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">Artist record · sample</p>
                    <p className="mt-1 font-display text-2xl font-bold text-ink">Nova Reyes</p>
                    <p className="text-sm text-ink-soft">R&amp;B · Chicago · Releasing</p>
                  </div>
                  <div className="ap-ring grid h-16 w-16 place-items-center" style={{ ["--pct" as string]: 82 }} aria-hidden="true">
                    <div className="grid h-[52px] w-[52px] place-items-center rounded-full bg-card font-display text-base font-bold">82%</div>
                  </div>
                </div>
                <div className="mt-5 space-y-2">
                  {[
                    { t: "Build your booking EPK", m: "25 min", on: true },
                    { t: "Register with a PRO", m: "15 min", on: false },
                    { t: "Draft split sheet · “Midnight Line”", m: "10 min", on: false },
                  ].map((a, i) => (
                    <div key={a.t} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5">
                      <span className="grid h-7 w-7 place-items-center rounded-full bg-ink font-display text-xs font-bold text-gold">{i + 1}</span>
                      <span className="flex-1 text-sm font-semibold text-ink">{a.t}</span>
                      <span className="text-xs text-ink-faint">{a.m}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-3">
                {[
                  { k: "Tracks", v: "14" },
                  { k: "Saved outputs", v: "23" },
                  { k: "EPK views", v: "41" },
                ].map((s) => (
                  <div key={s.k} className="rounded-xl border border-[rgba(255,255,255,0.12)] bg-[rgba(255,255,255,0.06)] p-3 text-white">
                    <p className="text-[10px] uppercase tracking-[0.12em] text-[#cfc8b8]">{s.k}</p>
                    <p className="mt-1 font-display text-xl font-bold">{s.v}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute -bottom-5 -left-3 hidden rotate-[-2deg] rounded-xl border border-line bg-card px-4 py-3 shadow-ap-lg sm:block">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-success">Saved to Library</p>
              <p className="text-sm font-semibold text-ink">Press bio · 400 words</p>
            </div>
          </div>
        </div>

        {/* 5 Core Brand Values & Live Reference EPK (HubSpot for Artists) */}
        <BrandValuesSection />
      </section>

      {/* ───────────────────────── Proof strip ───────────────────────── */}
      <section className="border-y border-line bg-card">
        <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-y-6 px-4 py-8 sm:px-6 md:grid-cols-4">
          {[
            { v: "10 yrs", k: "building artist careers" },
            { v: "500+", k: "artists served" },
            { v: DIRECTORY_TOTAL_LABEL, k: "industry contacts in the directory" },
            { v: String(skillCount), k: "skills you can run today" },
          ].map((s) => (
            <div key={s.k} className="text-center md:border-l md:border-line md:first:border-l-0">
              <dt className="sr-only">{s.k}</dt>
              <dd>
                <span className="block font-display text-3xl font-bold text-ink sm:text-4xl">{s.v}</span>
                <span className="mt-1 block text-sm text-ink-soft">{s.k}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ───────────────────────── How it works ───────────────────────── */}
      <section id="how" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="max-w-2xl">
            <Eyebrow>How it works</Eyebrow>
            <h2 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
              One record. One loop. Your whole career, organized.
            </h2>
            <p className="mt-4 text-lg text-ink-soft">
              Like a CRM for your music business: every tool reads and writes the same artist record, so agents never ask
              twice and your materials never go stale.
            </p>
          </div>
          <ol className="mt-14 grid gap-px overflow-hidden rounded-[20px] border border-line bg-line md:grid-cols-4">
            {LOOP.map((step) => (
              <li key={step.n} className="bg-card p-6 sm:p-7">
                <p className="font-display text-5xl font-bold text-gold">{step.n}</p>
                <step.icon className="mt-6 h-6 w-6 text-brand" />
                <h3 className="mt-3 font-display text-xl font-bold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────────────────────── Four pillars (bento) ───────────────────────── */}
      <section className="ap-paper border-y border-line">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="max-w-2xl">
            <Eyebrow>The platform</Eyebrow>
            <h2 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">Everything a label does. You keep control.</h2>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-6">
            <article className="ap-card p-7 md:col-span-4">
              <IdentificationCard className="h-7 w-7 text-brand" />
              <h3 className="mt-4 font-display text-2xl font-bold text-ink">Record</h3>
              <p className="mt-2 max-w-md text-ink-soft">
                Your profile, goals, catalog, splits and private materials in one place — the source every agent and every
                document builds from.
              </p>
              <div className="mt-6 grid gap-2 sm:grid-cols-3">
                {["Profile & goals", "Catalog & splits", "Private materials"].map((x) => (
                  <div key={x} className="rounded-xl border border-line bg-muted px-3 py-2.5 text-sm font-semibold text-ink">{x}</div>
                ))}
              </div>
            </article>
            <article className="ap-card p-7 md:col-span-2">
              <Books className="h-7 w-7 text-brand" />
              <h3 className="mt-4 font-display text-2xl font-bold text-ink">Library</h3>
              <p className="mt-2 text-ink-soft">Every bio, pitch, plan and EPK — saved, dated, searchable and shareable.</p>
            </article>
            <article className="ap-card p-7 md:col-span-2">
              <Storefront className="h-7 w-7 text-brand" />
              <h3 className="mt-4 font-display text-2xl font-bold text-ink">Marketplace</h3>
              <p className="mt-2 text-ink-soft">{skillCount} skills, human services and lessons. Pick the job, get the deliverable.</p>
            </article>
            <article className="ap-stage rounded-ap p-7 text-white md:col-span-4">
              <Robot className="h-7 w-7 text-gold" />
              <h3 className="mt-4 font-display text-2xl font-bold">Agents</h3>
              <p className="mt-2 max-w-md text-[#e9e4da]">
                Artie, your main agent, plus specialist desks for business, press, release, booking and content. Draft first,
                confirm with you, save the result.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {DESK_KINDS.map((k) => (
                  <span key={k} className="rounded-full border border-[rgba(255,255,255,0.18)] px-3 py-1 text-xs font-semibold text-[#f3efe6]">
                    {DESKS[k].name}
                  </span>
                ))}
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* ───────────────────────── Skills ───────────────────────── */}
      <section id="skills">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <Eyebrow>Start here</Eyebrow>
              <h2 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">Real jobs. Finished deliverables.</h2>
            </div>
            <Link href="/services" className="inline-flex items-center gap-1 font-semibold text-brand hover:underline">
              All {skillCount} skills <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {flagship.map((s) => (
              <li key={s.slug}>
                <Link href={`/services/${s.slug}`} className="ap-card ap-card-interactive flex h-full flex-col p-6">
                  <div className="flex items-start justify-between">
                    <SkillIconTile icon={s.icon} category={s.category} />
                    <Badge tone={s.amountCents === 0 ? "green" : "neutral"}>{s.amountCents === 0 ? "Free" : s.price}</Badge>
                  </div>
                  <h3 className="mt-5 font-display text-xl font-bold text-ink">{s.name}</h3>
                  <p className="mt-1.5 text-sm text-ink-soft">{s.tagline}</p>
                  <ul className="mt-4 space-y-1.5 text-[13px] text-ink-soft">
                    {s.deliverables.slice(0, 2).map((d) => (
                      <li key={d} className="flex gap-2">
                        <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-success" weight="fill" />
                        {d}
                      </li>
                    ))}
                  </ul>
                  <span className="mt-auto flex items-center justify-between pt-5 text-sm">
                    <span className="inline-flex items-center gap-1 text-ink-faint">
                      <Clock className="h-4 w-4" /> ~{s.minutes} min
                    </span>
                    <span className="font-semibold text-brand">See the skill →</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ───────────────────────── Values ───────────────────────── */}
      <section className="border-y border-line bg-card">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
            <div>
              <Eyebrow>What we promise</Eyebrow>
              <h2 className="mt-3 font-display text-4xl font-bold leading-tight text-ink">Five standards. Every feature.</h2>
              <p className="mt-4 text-ink-soft">Nothing ships unless it passes all five.</p>
            </div>
            <dl className="grid gap-6 sm:grid-cols-2">
              {VALUES.map((v) => (
                <div key={v.title} className="border-t-2 border-gold pt-4">
                  <dt className="font-display text-xl font-bold text-ink">{v.title}</dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-ink-soft">{v.body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* ───────────────────────── Pricing ───────────────────────── */}
      <section>
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="mx-auto max-w-2xl text-center">
            <Eyebrow>Pricing</Eyebrow>
            <h2 className="mt-3 font-display text-4xl font-bold text-ink sm:text-5xl">Start free. Grow into a label.</h2>
          </div>
          <div className="mt-12 grid gap-4 lg:grid-cols-3">
            {[
              { name: "Free", price: "$0", per: "forever", body: "Your artist record, the business setup wizard, directory browsing and Academy previews.", cta: "Start free", href: "/intake", featured: false },
              { name: "All-Access", price: allAccess, per: "per year", body: "All six desk agents, 5× agent capacity, directory CSV export and the full Academy.", cta: "Get All-Access", href: "/pricing", featured: true },
              { name: "Label", price: label, per: "per artist seat / month", body: "Everything in All-Access plus a multi-artist roster, team seats and consolidated analytics.", cta: "Talk to us", href: "/for-managers", featured: false },
            ].map((p) => (
              <div key={p.name} className={p.featured ? "ap-stage relative rounded-ap p-7 text-white shadow-ap-xl" : "ap-card p-7"}>
                {p.featured && <span className="absolute -top-3 left-7 rounded-full bg-gold px-3 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-ink">Most popular</span>}
                <p className={p.featured ? "font-semibold text-gold" : "font-semibold text-brand"}>{p.name}</p>
                <p className="mt-3 font-display text-5xl font-bold">{p.price}</p>
                <p className={p.featured ? "text-sm text-[#cfc8b8]" : "text-sm text-ink-faint"}>{p.per}</p>
                <p className={p.featured ? "mt-5 text-[15px] text-[#e9e4da]" : "mt-5 text-[15px] text-ink-soft"}>{p.body}</p>
                <ButtonLink href={p.href} variant={p.featured ? "gold" : "secondary"} className="mt-7 w-full">
                  {p.cta}
                </ButtonLink>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-sm text-ink-faint">
            Agent usage is billed separately on paid plans. <Link href="/pricing" className="font-semibold text-brand hover:underline">See full pricing</Link>
          </p>
        </div>
      </section>

      {/* ───────────────────────── Closing CTA ───────────────────────── */}
      <section className="ap-stage">
        <div className="mx-auto flex max-w-4xl flex-col items-center px-4 py-20 text-center sm:px-6 lg:py-24">
          <p className="font-display text-2xl italic text-gold">{TAGLINE}</p>
          <h2 className="mt-4 font-display text-4xl font-bold leading-tight text-white sm:text-5xl">
            Run your career like the business it is.
          </h2>
          <p className="mt-4 max-w-xl text-lg text-[#e9e4da]">
            Answer eleven questions. Get a ranked roadmap and start your first deliverable today.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/intake" size="lg" variant="gold">
              Get my free roadmap
            </ButtonLink>
            <ButtonLink href="/login" size="lg" variant="secondary" className="border-transparent">
              Log in
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Headset,
  Robot,
  Users,
  Vault,
} from "@phosphor-icons/react/dist/ssr";
import { TAGLINE } from "@/lib/content";
import {
  AGENT_DOWNLOAD_CENTS,
  FLAGSHIP_AGENT_CENTS,
  LIBRARY_CENTS,
  SKILL_DOWNLOAD_CENTS,
} from "@/lib/downloads/catalog";
import {
  ALL_ACCESS_PRICE_CENTS,
  DIRECTORY_DOWNLOAD_PRICE_CENTS,
  LABEL_PRICE_CENTS,
  PRO_PRICE_CENTS,
  formatPriceCents,
} from "@/lib/products";
import { formatPrice } from "@/components/billing/format";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import { getSkills } from "@/lib/skills/catalog";
import { Eyebrow } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/button";
import { TryArtie } from "@/components/marketing/TryArtie";
import { EntitySchema } from "@/components/content/blocks";

/**
 * Marketing homepage — the Agents & Skills Guide as the landing page.
 * Design System v2 ("Laurel"). Every number on this page is verified
 * against the product's own files:
 *   12 Artist Team agents  -> agents/agents/
 *   42 Label Team agents   -> agents/label-team/roster.json (244 source postings)
 *   48 Artist Shop skills  -> lib/skills/catalog.ts (PACKAGES + EXTENDED_PACKAGES)
 *   11 EPK sub-agents      -> artispreneur-epk-agent/subagents/
 *   53,612 contacts        -> lib/directory-stats.ts
 *   Prices                 -> lib/products.ts + lib/downloads/catalog.ts
 * Internal-only material (builder skills, roadmap engines, repo layout)
 * deliberately stays off this public page.
 */

/* Verified 2026-11-15: 12 artist agents (agents/agents/) + 42 label agents
   (agents/label-team/roster.json) + the EPK Agent Pro flagship
   (artispreneur-epk-agent/) = 55. */
const AGENT_TOTAL = 55;
const ARTIST_TEAM_COUNT = 12;
const LABEL_TEAM_COUNT = 42;
const LABEL_SOURCE_POSTINGS = 244; // sum of postings in agents/label-team/roster.json
const EPK_SUBAGENT_COUNT = 11; // artispreneur-epk-agent/subagents/

const VALUES = [
  { name: "Quality", ask: "Is it quality work?", body: "Outputs worth putting your name on." },
  { name: "Professionalism", ask: "Does it look professional?", body: "Delivered and presented like a real label." },
  { name: "Accessible", ask: "Can any artist use it?", body: "The industry, brought closer. No jargon without an explanation." },
  { name: "Effective", ask: "Does it produce a result?", body: "Built to produce results, not noise." },
  { name: "Fun", ask: "Is it enjoyable to use?", body: "It is already hard out here." },
];

const CHAIN = [
  { icon: Users, who: "You", what: "Ask in plain words: “Help me release my single in six weeks.”" },
  { icon: Headset, who: "Artie", what: "Your AI manager. Knows your story, breaks the goal into steps and picks one next win." },
  { icon: Robot, who: "A team", what: "Press, Release, Business, Booking, Content or Outreach takes the task." },
  { icon: BookOpen, who: "A skill", what: "A step-by-step playbook that finishes the job the right way." },
  { icon: Vault, who: "Your Vault", what: "The finished EPK, plan or contract is saved and ready to use." },
];

const DEFINITIONS = [
  { term: "Agent", body: "An AI team member with one job title, like Booking Manager. It knows what it owns and who to hand work to." },
  { term: "Skill", body: "A packaged job with a clear result, like “Register with a PRO.” It asks the right questions and delivers a finished document." },
  { term: "Tool", body: "Something an agent uses to act, like the industry directory search or the split calculator." },
];

const ARTIST_TEAM = [
  {
    role: "Your manager",
    name: "Artie, the Orchestrator",
    body: "The manager agent: keeps the artist's context, plans the week and hands work to specialists.",
    skills: ["Artist Profile", "Goal Setting", "Weekly Win Plan", "Teach Your Agent"],
  },
  {
    role: "Press & media",
    name: "EPK Builder Agent",
    body: "Press kits with bios in three lengths, a readiness score and a claims audit.",
    skills: ["EPK Build"],
  },
  {
    role: "Brand & creative",
    name: "Brand Strategist",
    body: "Positioning, narrative and visual identity guidelines.",
    skills: ["Brand Positioning", "Brand Guidelines", "Brand Logo"],
  },
  {
    role: "Content & social",
    name: "Content Producer",
    body: "Content calendars and posts in the artist's voice.",
    skills: ["Content Calendar"],
  },
  {
    role: "Promotion & PR",
    name: "PR Manager",
    body: "Press campaigns and media pitching built on a real hook.",
    skills: ["PR Campaign", "Media Pitching"],
  },
  {
    role: "Release & logistics",
    name: "Distribution Manager",
    body: "Release plans, distribution readiness and royalty setup.",
    skills: ["Release Plan", "Distribution Readiness", "Royalty Readiness"],
  },
  {
    role: "Booking & touring",
    name: "Booking Manager",
    body: "Venue and promoter outreach for the right cities and dates.",
    skills: ["Booking Outreach"],
  },
  {
    role: "CRM & relationships",
    name: "Outreach & CRM Manager",
    body: "Playlist, press and booking outreach with a follow-up pipeline.",
    skills: ["Media Pitching", "Playlist Curator Pitching", "Booking Outreach", "Industry Contact Finder"],
  },
  {
    role: "Finance & accounting",
    name: "Finance Manager",
    body: "Budgets, runway and the money side of releases and tours.",
    skills: ["Budget & Runway", "Expense Manager", "Business Tax Filing", "Royalty Tracker"],
  },
  {
    role: "Business & legal",
    name: "Contracts Agent",
    body: "Explains music contracts and drafts split sheets.",
    skills: ["Contract Explainer", "Split Sheet Agreement", "Music Licensing Brief"],
  },
  {
    role: "Business & legal",
    name: "Legal & Business Setup Agent",
    body: "Entity, EIN, PRO and copyright basics, in order.",
    skills: ["Business Setup Checklist", "EIN Registration", "LLC Formation", "C-Corp Formation", "PRO Registration"],
  },
  {
    role: "Strategy & management",
    name: "Career Strategist",
    body: "Goals, weekly wins and the single next move.",
    skills: ["Weekly Win Plan", "Goal Setting", "Business Plan"],
  },
];

const EPK_STEPS = [
  ["Intake", "Organizes your form, uploads and links into one fact sheet. Never guesses missing facts."],
  ["Metadata", "Pulls official release and track details from streaming links."],
  ["Sound", "Describes the music's sound, mood and genre from the audio."],
  ["Social", "Reads follower and engagement numbers from approved accounts."],
  ["Press", "Reads press links and pulls the outlet, date and short quotes."],
  ["Bios", "Writes short and long bios using only supported facts."],
  ["Discography", "Builds a clean, de-duplicated release list."],
  ["Design", "Sets fonts, colors and layout from the chosen template."],
  ["Build", "Produces the finished web page and print-ready PDF."],
  ["Quality check", "Checks every fact, link, image and layout before sign-off."],
  ["Publish", "Publishes the EPK online, only after you approve."],
] as const;

/* Department names, agent counts and example roles verified against
   agents/label-team/roster.json (2026-11-15). */
const LABEL_DEPARTMENTS = [
  { name: "Leadership", count: 3, examples: "Label Manager / GM, Artist Relations Manager, Label Assistant" },
  { name: "Marketing", count: 12, examples: "Head of Marketing, Marketing Manager, Social Content Creator" },
  { name: "A&R & Creative Development", count: 4, examples: "A&R Manager, A&R Scout & Analyst, Studio Manager" },
  { name: "Promotion & Media", count: 3, examples: "Publicist, Radio Promotions Manager, Street Team Rep" },
  { name: "Commercial & Partnerships", count: 4, examples: "DSP & Commercial Partnerships, Brand Partnerships, Sync Licensing" },
  { name: "Direct-to-Fan, Merch & Live", count: 5, examples: "D2C & E-Commerce, Merch Brand Manager, Live & Touring" },
  { name: "Operations & Distribution", count: 3, examples: "Release Operations Manager, Distribution Manager" },
  { name: "Data & Systems", count: 2, examples: "Label Systems & AI Automation Lead, Data & Audience Insights" },
  { name: "Rights, Legal & Business Affairs", count: 3, examples: "Business Affairs & Contracts, Rights & Catalog Admin" },
  { name: "Finance & Royalties", count: 3, examples: "Royalty Accountant, Label Finance Manager, Deal & Valuation" },
];

const LABEL_TURN_ON_FIRST = [
  "Label Manager / GM",
  "Release Operations Manager",
  "Marketing Manager",
  "Social Content Creator",
  "Business Affairs & Contracts Manager",
  "Rights & Catalog Administrator",
  "Royalty Accountant",
];

export default function MarketingHome() {
  const skills = getSkills();
  const skillCount = skills.length;
  const byCategory = new Map<string, typeof skills>();
  for (const s of skills) {
    const list = byCategory.get(s.category) ?? [];
    list.push(s);
    byCategory.set(s.category, list);
  }

  const allAccess = formatPrice(ALL_ACCESS_PRICE_CENTS);
  const pro = formatPrice(PRO_PRICE_CENTS);
  const label = formatPrice(LABEL_PRICE_CENTS);
  const skillDl = formatPriceCents(SKILL_DOWNLOAD_CENTS);
  const agentDl = formatPriceCents(AGENT_DOWNLOAD_CENTS);
  const flagshipDl = formatPriceCents(FLAGSHIP_AGENT_CENTS);
  const libraryDl = formatPriceCents(LIBRARY_CENTS);
  const directoryDl = formatPriceCents(DIRECTORY_DOWNLOAD_PRICE_CENTS);

  return (
    <>
      <EntitySchema />

      {/* ───────────────────────── Hero ───────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="ap-paper absolute inset-x-0 top-0 -z-10 h-[82%]" aria-hidden="true" />
        <div className="mx-auto grid max-w-6xl gap-12 px-4 pb-16 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:pb-24">
          <div>
            <Eyebrow>{TAGLINE}</Eyebrow>
            <h1 className="mt-4 font-display text-[2.75rem] font-bold leading-[1.04] text-ink sm:text-6xl lg:text-[4.25rem]">
              A full label staff, on call for every independent artist.
            </h1>
            <span className="ap-rule mt-6" />
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">
              Meet every AI agent and skill inside Artispreneur. Agents are the team members. Skills are the jobs they
              know how to finish. You log in, meet your agent, and run your career like an on-demand label.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <ButtonLink href="/intake" size="lg">
                Start free — meet your agent <ArrowRight className="h-4 w-4" />
              </ButtonLink>
              <Link href="#team" className="text-sm font-semibold text-brand hover:underline">
                Meet the team
              </Link>
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4">
              {[
                [`${AGENT_TOTAL}`, "AI agents on staff"],
                [`${skillCount}`, "skills in the Shop"],
                [DIRECTORY_TOTAL_LABEL, "industry contacts"],
              ].map(([n, l]) => (
                <div key={l}>
                  <dt className="sr-only">{l}</dt>
                  <dd className="font-display text-3xl font-bold text-ink">{n}</dd>
                  <dd className="mt-1 text-xs font-semibold uppercase tracking-[0.08em] text-ink-faint">{l}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* The chain: You → Artie → team → skill → Vault */}
          <div className="relative">
            <div className="ap-stage rounded-[24px] p-4 shadow-ap-xl sm:p-6">
              <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-gold">One manager, many specialists</p>
              <ol className="mt-3 space-y-2">
                {CHAIN.map((c, i) => (
                  <li key={c.who} className="flex items-start gap-3 rounded-2xl bg-[rgba(255,255,255,0.06)] p-4">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold font-display text-sm font-bold text-ink">
                      {i + 1}
                    </span>
                    <div>
                      <p className="font-display text-lg font-bold text-white">{c.who}</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-[#e9e4da]">{c.what}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────────────────── Try Artie (ungated first value) ───────────────────────── */}
      <section id="try" className="scroll-mt-20 border-t border-line">
        <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
          <TryArtie />
        </div>
      </section>

      {/* ───────────────────────── Why it exists ───────────────────────── */}
      <section className="border-y border-line bg-card">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
          <div className="max-w-2xl">
            <Eyebrow>Why Artispreneur exists</Eyebrow>
            <h2 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
              An independent artist does the work of an entire record label.
            </h2>
            <p className="mt-4 text-lg text-ink-soft">
              Form a business, register songs so royalties arrive, plan releases, write bios, build a press kit, pitch
              venues and playlists, post every day and keep the money straight. Most artists don't have a team, and most
              of that work never gets done.
            </p>
            <p className="mt-4 text-lg text-ink-soft">
              Artispreneur is the Agent of Record for independent artists, labels and managers. You log in, meet your
              agent, and run your career like an on-demand label, from first release to full catalog.
            </p>
          </div>
          <figure className="mt-10 max-w-2xl border-l-4 border-gold pl-6">
            <blockquote className="font-display text-2xl italic leading-snug text-ink">
              “A business that works as hard as you do.”
            </blockquote>
            <figcaption className="mt-2 text-sm font-semibold text-ink-faint">Artispreneur's promise to artists</figcaption>
          </figure>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {VALUES.map((v) => (
              <li key={v.name} className="ap-card p-5">
                <p className="font-display text-lg font-bold text-ink">{v.name}</p>
                <p className="mt-1 text-sm text-ink-soft">{v.body}</p>
                <p className="mt-3 text-xs font-semibold uppercase tracking-[0.08em] text-brand">{v.ask}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ───────────────────────── How it works ───────────────────────── */}
      <section id="how" className="ap-paper scroll-mt-20 border-b border-line">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
          <div className="max-w-2xl">
            <Eyebrow>How it works</Eyebrow>
            <h2 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
              You ask. Your agent does the work. You approve.
            </h2>
            <p className="mt-4 text-lg text-ink-soft">
              Artists talk to one agent. That agent brings in the right specialist, runs the right skill, and saves the
              finished work where you can find it. It already knows your profile, so you're never asked the same thing
              twice — and nothing is posted or sent without your OK.
            </p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {DEFINITIONS.map((d) => (
              <div key={d.term} className="ap-card p-7">
                <p className="font-display text-2xl font-bold text-brand">{d.term}</p>
                <p className="mt-2 leading-relaxed text-ink-soft">{d.body}</p>
              </div>
            ))}
          </div>
          <p className="mt-8 max-w-2xl text-sm text-ink-faint">
            Every agent follows the same rules: never invent facts or numbers, show where each claim came from, and ask
            before posting, sending or publishing anything.
          </p>
        </div>
      </section>

      {/* ───────────────────────── The Artist Team ───────────────────────── */}
      <section id="team" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="max-w-2xl">
            <Eyebrow>The Artist Team · {ARTIST_TEAM_COUNT} agents</Eyebrow>
            <h2 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
              Your management team.
            </h2>
            <p className="mt-4 text-lg text-ink-soft">
              Artie runs point and hands work to {ARTIST_TEAM_COUNT - 1} specialists. Each one can also be downloaded and
              used inside Claude, ChatGPT or other AI tools.
            </p>
          </div>
          <ul className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {ARTIST_TEAM.map((a) => (
              <li key={a.name} className="ap-card flex flex-col p-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand">{a.role}</p>
                <h3 className="mt-2 font-display text-xl font-bold text-ink">{a.name}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">{a.body}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {a.skills.map((s) => (
                    <span key={s} className="rounded-full border border-line bg-muted px-2.5 py-1 text-xs font-semibold text-ink">
                      {s}
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ───────────────────────── EPK Agent Pro (flagship) ───────────────────────── */}
      <section className="ap-stage">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-start">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold">Flagship agent</p>
              <h2 className="mt-3 font-display text-4xl font-bold leading-tight text-white sm:text-5xl">EPK Agent Pro</h2>
              <p className="mt-4 text-lg leading-relaxed text-[#e9e4da]">
                Our most complete agent, and the Grok Bot competition winner. It turns your links and uploads into a
                booking-ready electronic press kit, using {EPK_SUBAGENT_COUNT} sub-agents that each do one step.
              </p>
              <p className="mt-4 text-[#e9e4da]">
                Every claim is checked against a source. Anything that can't be backed up is left out, not guessed.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <ButtonLink href="/services" variant="gold">
                  Build your EPK <ArrowRight className="h-4 w-4" />
                </ButtonLink>
                <p className="text-sm text-[#cfc8b8]">
                  Or own it forever: <span className="font-bold text-gold">{flagshipDl}</span> one-time download
                </p>
              </div>
              <p className="mt-6 text-sm text-[#cfc8b8]">
                5 templates: booking, brand, general, media and one-sheet.
              </p>
            </div>
            <ol className="grid gap-2 sm:grid-cols-2">
              {EPK_STEPS.map(([t, b], i) => (
                <li key={t} className="rounded-xl bg-[rgba(255,255,255,0.06)] p-4">
                  <p className="flex items-baseline gap-2 font-display text-base font-bold text-white">
                    <span className="text-gold">{i + 1}</span> {t}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#cfc8b8]">{b}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ───────────────────────── The Artist Shop ───────────────────────── */}
      <section id="shop" className="scroll-mt-20 border-b border-line">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="max-w-2xl">
            <Eyebrow>The Artist Shop · {skillCount} skills</Eyebrow>
            <h2 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
              Every job the agents can finish.
            </h2>
            <p className="mt-4 text-lg text-ink-soft">
              Each skill is a finished job, listed with the hands-on time it takes. Members run every skill free. Tap any
              skill in the Shop to see exactly what you get.
            </p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-2">
            {Array.from(byCategory.entries()).map(([category, list]) => (
              <div key={category} className="ap-card p-6">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="font-display text-xl font-bold text-ink">{category}</h3>
                  <span className="font-display text-2xl font-bold text-gold">{list.length}</span>
                </div>
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {list.map((s) => (
                    <li
                      key={s.slug}
                      className="rounded-full border border-line bg-muted px-2.5 py-1 text-xs font-semibold text-ink"
                    >
                      {s.name} · {s.minutes}min
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <ButtonLink href="/artist-shop" variant="secondary">
              Open the Artist Shop <ArrowRight className="h-4 w-4" />
            </ButtonLink>
            <p className="text-sm text-ink-faint">
              Take any skill with you as a plug-in for your own AI tools: {skillDl} each.
            </p>
          </div>
        </div>
      </section>

      {/* ───────────────────────── The Label Team ───────────────────────── */}
      <section id="label" className="ap-paper scroll-mt-20 border-b border-line">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="max-w-2xl">
            <Eyebrow>The Label Team · {LABEL_TEAM_COUNT} agents · 10 departments</Eyebrow>
            <h2 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
              Run your own record label.
            </h2>
            <p className="mt-4 text-lg text-ink-soft">
              A full label staff as AI agents, from the Label Manager down to the Street Team Rep. Switch on the agents
              for the jobs you can't staff yet. The team was built from {LABEL_SOURCE_POSTINGS} real job postings at
              labels and music companies such as Warner, Universal, Sony, The Orchard and AWAL — each posting's
              responsibilities became that agent's skills.
            </p>
          </div>
          <div className="mt-10 rounded-ap border border-line bg-card p-6 sm:p-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">Starting solo? Turn these seven on first</p>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {LABEL_TURN_ON_FIRST.map((r) => (
                <li key={r} className="rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-gold">
                  {r}
                </li>
              ))}
            </ul>
          </div>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {LABEL_DEPARTMENTS.map((d) => (
              <li key={d.name} className="ap-card p-6">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="font-display text-lg font-bold text-ink">{d.name}</h3>
                  <span className="font-display text-2xl font-bold text-brand">{d.count}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{d.examples}</p>
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <ButtonLink href="/label" variant="secondary">
              Explore the Label Team <ArrowRight className="h-4 w-4" />
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* ───────────────────────── Pricing ───────────────────────── */}
      <section id="pricing" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="mx-auto max-w-2xl text-center">
            <Eyebrow>Pricing & access</Eyebrow>
            <h2 className="mt-3 font-display text-4xl font-bold text-ink sm:text-5xl">
              Free to run. Yours to keep.
            </h2>
            <p className="mt-4 text-lg text-ink-soft">
              Skills run free for signed-in members. Taking an agent or skill into your own AI tools is a one-time
              download.
            </p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                name: "Free",
                price: "$0",
                per: "forever",
                body: "Artist profile, business registration wizard, the industry directory and Academy previews. 20 assistant messages a day on free models — unlimited with your own free AI key.",
                cta: "Start free",
                href: "/intake",
                featured: false,
              },
              {
                name: "All-Access",
                price: allAccess,
                per: "per month, billed monthly",
                body: "All 7 team agents, every Artist Shop skill, directory CSV export and the full Academy. Cancel anytime.",
                cta: "Get All-Access",
                href: "/pricing",
                featured: true,
              },
              {
                name: "Pro",
                price: pro,
                per: "per month, billed monthly",
                body: "For full-time artists and managers who run the business every day. Cancel anytime.",
                cta: "See Pro",
                href: "/pricing",
                featured: false,
              },
              {
                name: "Label",
                price: `${label}/seat`,
                per: "per month — planned, waitlist only",
                body: "For labels, managers and producers: roster dashboard, team seats and combined royalty reports.",
                cta: "Join the waitlist",
                href: "/for-managers",
                featured: false,
              },
            ].map((p) => (
              <div key={p.name} className={p.featured ? "ap-stage relative rounded-ap p-7 text-white shadow-ap-xl" : "ap-card p-7"}>
                {p.featured && (
                  <span className="absolute -top-3 left-7 rounded-full bg-gold px-3 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-ink">
                    Recommended
                  </span>
                )}
                <p className={p.featured ? "font-semibold text-gold" : "font-semibold text-brand"}>{p.name}</p>
                <p className="mt-3 font-display text-4xl font-bold">{p.price}</p>
                <p className={p.featured ? "text-sm text-[#cfc8b8]" : "text-sm text-ink-faint"}>{p.per}</p>
                <p className={p.featured ? "mt-5 text-[15px] text-[#e9e4da]" : "mt-5 text-[15px] text-ink-soft"}>{p.body}</p>
                <ButtonLink href={p.href} variant={p.featured ? "gold" : "secondary"} className="mt-7 w-full">
                  {p.cta}
                </ButtonLink>
              </div>
            ))}
          </div>

          {/* Downloads */}
          <div className="mt-12 rounded-ap border border-line bg-card p-6 sm:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-2xl font-bold text-ink">Take it with you</h3>
              <p className="text-sm text-ink-faint">One-time downloads for Claude, ChatGPT and other AI tools</p>
            </div>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {[
                { name: "Complete library", what: `Every agent, including EPK Agent Pro, and all ${skillCount} skills`, price: libraryDl },
                { name: "EPK Agent Pro", what: `The flagship press kit agent with ${EPK_SUBAGENT_COUNT} sub-agents`, price: flagshipDl },
                { name: "Any Artist Team agent", what: `One of the ${ARTIST_TEAM_COUNT} agents above`, price: agentDl },
                { name: "Any single skill", what: "One Artist Shop skill as a plug-in", price: skillDl },
                { name: "Directory download", what: "Full CSV of verified industry contacts", price: directoryDl },
              ].map((d) => (
                <li key={d.name} className="rounded-xl border border-line bg-muted p-4">
                  <p className="font-semibold text-ink">{d.name}</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-soft">{d.what}</p>
                  <p className="mt-3 font-display text-xl font-bold text-brand">{d.price}</p>
                </li>
              ))}
            </ul>
            <div className="mt-6">
              <Link href="/services" className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
                Browse downloads <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────────────────── Closing CTA ───────────────────────── */}
      <section className="ap-stage">
        <div className="mx-auto flex max-w-4xl flex-col items-center px-4 py-20 text-center sm:px-6 lg:py-24">
          <p className="font-display text-2xl italic text-gold">{TAGLINE}</p>
          <h2 className="mt-4 font-display text-4xl font-bold leading-tight text-white sm:text-5xl">
            Your music deserves a full staff behind it.
          </h2>
          <p className="mt-4 max-w-xl text-lg text-[#e9e4da]">
            Log in, meet your agent, and finish your first job today — free.
          </p>
          <div className="mt-8 flex flex-col items-center gap-4">
            <ButtonLink href="/intake" size="lg" variant="gold">
              Start free — meet your agent
            </ButtonLink>
            <Link href="/login" className="text-sm font-semibold text-[#e9e4da] underline underline-offset-4 hover:text-white">
              Already have an account? Log in
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

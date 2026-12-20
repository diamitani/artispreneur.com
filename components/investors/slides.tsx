import type { ReactNode } from "react";
import {
  ARTIST_EMAIL_LIST,
  ARTIST_EPKS_URL,
  ASK_CARDS,
  CAPITAL_STEPS,
  CHANNEL_ROWS,
  COVER_SNAPSHOT,
  ECONOMICS_KPIS,
  FOUNDER_POINTS,
  FOUNDING_HIRES,
  GTM_PILLARS,
  INVESTOR_EMAIL,
  INVESTOR_MAILTO,
  KICKSTARTER_ALLOCATION,
  KICKSTARTER_LADDER,
  LIVE_PLATFORM_URL,
  MARKET_SIZING,
  MARKET_TAILWINDS,
  PRICING_ROWS,
  PROBLEM_POINTS,
  RAISE_LABEL,
  SOLUTION_TILES,
  TRAJECTORY_MILESTONES,
  USE_OF_FUNDS,
} from "@/lib/investors/deck";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import { ArrTrajectoryChart, InfluencerRoiChart, UseOfFundsChart } from "@/components/investors/charts";

function SlideFrame({
  dark,
  children,
}: {
  dark?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`mx-auto flex min-h-full w-full min-w-0 max-w-7xl flex-col px-4 py-6 sm:px-6 sm:py-8 lg:px-8 ${dark ? "text-white" : "text-ink"}`}>
      {children}
    </div>
  );
}

function Eyebrow({ children, dark }: { children: ReactNode; dark?: boolean }) {
  return (
    <p className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${dark ? "text-gold" : "text-brand"}`}>
      {children}
    </p>
  );
}

function Title({ children, dark }: { children: ReactNode; dark?: boolean }) {
  return (
    <h2 className={`mt-2 font-display text-2xl font-bold leading-tight sm:text-3xl lg:text-4xl ${dark ? "text-white" : "text-ink"}`}>
      {children}
    </h2>
  );
}

export function CoverSlide() {
  return (
    <SlideFrame dark>
      <div className="grid flex-1 items-center gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <Eyebrow dark>Pre-Seed Investment Presentation · December 2026</Eyebrow>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-white sm:text-6xl">ARTISPRENEUR</h1>
          <span className="ap-rule mt-4" />
          <p className="mt-5 max-w-xl font-display text-2xl italic text-gold sm:text-3xl">
            The AI Music Business Back Office for Independent Artists
          </p>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">
            Giving millions of working independent musicians the label-grade back office, AI manager, business setup, and live showcase network they need to build sustainable careers — live today at artispreneur.com.
          </p>
          <p className="mt-6 text-sm text-white/70">
            Founder: Patrick Diamitani (Pat Dia)
            <br />
            artispreneur.com · artistepks.com · Diamitani Industries Inc.
          </p>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-gold">Art Means Business.</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold">Raise Snapshot</p>
          <ul className="mt-4 space-y-3">
            {COVER_SNAPSHOT.map((item) => (
              <li key={item.label} className="border-b border-white/10 pb-3 last:border-0 last:pb-0">
                <p className="font-display text-2xl font-bold text-white">{item.value}</p>
                <p className="text-sm text-white/80">{item.label}</p>
                <p className="text-xs text-white/55">{item.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </SlideFrame>
  );
}

export function ProblemSlide() {
  return (
    <SlideFrame>
      <Eyebrow>01 · The Problem</Eyebrow>
      <Title>Independent artists run label-level businesses alone — and 90%+ stall on admin</Title>
      <div className="mt-6 grid flex-1 gap-5 lg:grid-cols-[240px_1fr]">
        <div className="rounded-2xl bg-[#141414] p-6 text-white">
          <p className="font-display text-6xl font-bold text-gold">90%+</p>
          <p className="mt-3 text-sm leading-relaxed text-white/80">
            of independent musicians never build a sustainable music business
          </p>
          <p className="mt-4 text-xs leading-relaxed text-white/60">
            Distribution is solved (DistroKid, TuneCore, CD Baby). Recording is cheap. The bottleneck is no longer making songs — it is running the business behind every release.
          </p>
        </div>
        <div className="grid gap-3">
          {PROBLEM_POINTS.map((item) => (
            <article key={item.n} className="ap-card p-4 sm:p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-brand">{item.n}</p>
              <h3 className="mt-1 font-display text-lg font-bold text-ink">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{item.body}</p>
            </article>
          ))}
        </div>
      </div>
    </SlideFrame>
  );
}

export function SolutionSlide() {
  return (
    <SlideFrame>
      <Eyebrow>02 · The Solution (Live Today)</Eyebrow>
      <Title>Artispreneur is the all-in-one AI music business back office — built and live now</Title>
      <div className="mt-5 rounded-2xl bg-[#141414] px-5 py-4 text-white">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold">Live Now</p>
        <h3 className="mt-1 font-display text-xl font-bold">Meet Artie — Your AI Music Business Manager</h3>
        <p className="mt-2 text-sm leading-relaxed text-white/75">
          Ask in plain English: Artie drafts split sheets, explains contracts, guides PRO/EIN setup, plans rollouts, and manages your Vault — with human-in-the-loop approval before anything goes out.
        </p>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SOLUTION_TILES.map((tile) => (
          <article key={tile.title} className="ap-card p-4">
            <p className="font-display text-xl font-bold text-brand">{tile.stat}</p>
            <h3 className="mt-1 text-sm font-semibold text-ink">{tile.title}</h3>
            <p className="mt-2 text-xs leading-relaxed text-ink-soft">{tile.body}</p>
          </article>
        ))}
      </div>
    </SlideFrame>
  );
}

export function MarketSlide() {
  return (
    <SlideFrame>
      <Eyebrow>03 · Why Now & Market Opportunity</Eyebrow>
      <Title>Record indie music growth meets frontier AI — unlocking a $20/mo AI manager</Title>
      <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">Verified 2025–2026 market tailwinds</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {MARKET_TAILWINDS.map((item) => (
          <article key={item.value} className="ap-card p-4">
            <p className="font-display text-2xl font-bold text-brand">{item.value}</p>
            <p className="mt-2 text-xs leading-relaxed text-ink-soft">{item.label}</p>
            <p className="mt-2 text-[11px] font-medium text-ink-faint">{item.source}</p>
          </article>
        ))}
      </div>
      <div className="mt-4 rounded-2xl border border-gold/50 bg-gold-soft/50 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gold-ink">The AI inflection point</p>
        <p className="mt-2 text-sm leading-relaxed text-ink">
          Frontier reasoning models (Claude, GPT, Gemini, Grok) now draft accurate splits, review contracts, and run multi-step agent workflows at pennies per session — making a $20/mo AI manager profitable for the first time.
        </p>
      </div>
      <div className="mt-4 grid gap-3 lg:grid-cols-3">
        {MARKET_SIZING.map((item) => (
          <article key={item.key} className="rounded-2xl border border-line bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-brand">{item.key}</p>
            <p className="mt-1 font-display text-2xl font-bold text-ink">{item.value}</p>
            <p className="mt-1 text-sm font-semibold text-ink">{item.title}</p>
            <p className="mt-2 text-xs leading-relaxed text-ink-soft">{item.body}</p>
          </article>
        ))}
      </div>
    </SlideFrame>
  );
}

export function ModelSlide() {
  return (
    <SlideFrame>
      <Eyebrow>04 · Business Model & Pricing Ladder</Eyebrow>
      <Title>Recurring SaaS + high-margin digital products + a $20–$100 acquisition ladder</Title>
      <div className="mt-5 grid flex-1 gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="max-w-full overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="bg-muted text-[11px] uppercase tracking-[0.08em] text-ink-faint">
              <tr>
                <th className="px-3 py-2 font-semibold">Product / Tier</th>
                <th className="px-3 py-2 font-semibold">Price</th>
                <th className="px-3 py-2 font-semibold">Included Value</th>
              </tr>
            </thead>
            <tbody>
              {PRICING_ROWS.map((row) => (
                <tr key={row.product} className="border-t border-line">
                  <td className="px-3 py-2 font-semibold text-ink">{row.product}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-brand">{row.price}</td>
                  <td className="px-3 py-2 text-ink-soft">{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="border-t border-line bg-muted px-3 py-2 text-xs text-ink-soft">
            Retention engine: Year-2 retail renewal ($20/mo) turns low-friction entry into recurring SaaS LTV.
          </p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-brand">Launch / Kickstarter acquisition ladder</p>
          <ul className="mt-3 space-y-2">
            {KICKSTARTER_LADDER.map((tier) => (
              <li key={tier.price} className="flex gap-3 rounded-xl border border-line bg-white p-3">
                <span className="flex h-10 w-12 shrink-0 items-center justify-center rounded-lg bg-brand text-sm font-bold text-white">
                  {tier.price}
                </span>
                <span>
                  <span className="block text-sm font-semibold text-ink">{tier.name}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-ink-soft">{tier.body}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-ink-faint">Planning blended average pledge: $40 across the 5-tier ladder.</p>
        </div>
      </div>
    </SlideFrame>
  );
}

export function GtmSlide() {
  return (
    <SlideFrame>
      <Eyebrow>05 · Repeatable GTM & Cultural Growth Engine</Eyebrow>
      <Title>&ldquo;Artists follow other artists&rdquo; — amplified by {ARTIST_EMAIL_LIST} owned emails & live shows</Title>
      <div className="mt-5 grid gap-3 lg:grid-cols-2">
        {GTM_PILLARS.map((pillar) => (
          <article key={pillar.title} className="ap-card p-4 sm:p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-brand">{pillar.kicker}</p>
            <h3 className="mt-1 font-display text-lg font-bold text-ink">{pillar.title}</h3>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink-soft">
              {pillar.points.map((point) => (
                <li key={point} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </SlideFrame>
  );
}

export function EconomicsSlide() {
  return (
    <SlideFrame>
      <Eyebrow>06 · Unit Economics & Channel ROI</Eyebrow>
      <Title>Disciplined unit costs drive rapid break-even and strong 2-year SaaS LTV</Title>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">Channel break-even model ($40 blended pledge)</p>
          <div className="mt-2 space-y-2 sm:hidden">
            {CHANNEL_ROWS.map((row) => (
              <article key={row.channel} className="rounded-xl border border-line bg-white p-3">
                <p className="text-sm font-semibold text-ink">{row.channel}</p>
                <p className="mt-1 text-xs text-ink-soft">
                  {row.unitCost} · Net {row.net} · {row.breakEven}
                </p>
              </article>
            ))}
          </div>
          <div className="mt-2 hidden max-w-full overflow-x-auto rounded-2xl border border-line sm:block">
            <table className="w-full min-w-[480px] text-left text-xs sm:text-sm">
              <thead className="bg-muted text-[11px] uppercase tracking-[0.08em] text-ink-faint">
                <tr>
                  <th className="px-3 py-2 font-semibold">Channel</th>
                  <th className="px-3 py-2 font-semibold">Unit Cost</th>
                  <th className="px-3 py-2 font-semibold">Net / $40</th>
                  <th className="px-3 py-2 font-semibold">Break-Even</th>
                </tr>
              </thead>
              <tbody>
                {CHANNEL_ROWS.map((row) => (
                  <tr key={row.channel} className="border-t border-line">
                    <td className="px-3 py-2 font-semibold text-ink">{row.channel}</td>
                    <td className="px-3 py-2 text-ink-soft">{row.unitCost}</td>
                    <td className="px-3 py-2 text-ink-soft">{row.net}</td>
                    <td className="px-3 py-2 text-ink">{row.breakEven}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {ECONOMICS_KPIS.map((kpi) => (
              <div key={kpi.label} className="rounded-xl border border-line bg-white p-3">
                <p className="font-display text-xl font-bold text-brand">{kpi.value}</p>
                <p className="text-xs font-semibold text-ink">{kpi.label}</p>
                <p className="text-[11px] text-ink-faint">{kpi.detail}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-line bg-white p-4">
          <h3 className="font-display text-lg font-bold text-ink">Influencer Net Return vs. $250 Fee</h3>
          <p className="mt-1 text-xs text-ink-soft">Year-2 renewals ($20/mo retail) add $120–$240/yr in high-margin recurring revenue per retained artist.</p>
          <div className="mt-3">
            <InfluencerRoiChart />
          </div>
        </div>
      </div>
    </SlideFrame>
  );
}

export function CapitalSlide() {
  return (
    <SlideFrame>
      <Eyebrow>07 · The Capital Stack & Moderated Kickstarter Bridge</Eyebrow>
      <Title>A disciplined 3-step capital sequence de-risks execution before scale</Title>
      <div className="mt-4 grid gap-3 lg:grid-cols-3">
        {CAPITAL_STEPS.map((step) => (
          <article key={step.title} className="ap-card flex flex-col p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-brand">{step.step}</p>
            <h3 className="mt-1 font-display text-lg font-bold text-ink">{step.title}</h3>
            <p className="mt-1 text-sm font-semibold text-ink">{step.amount}</p>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-gold-ink">{step.tag}</p>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-ink-soft">
              {step.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
      <div className="mt-4 max-w-full overflow-x-auto rounded-2xl border border-line">
        <p className="bg-muted px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
          Moderated Kickstarter allocation · $10,000 minimum vs $25,000 target
        </p>
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="text-[11px] uppercase tracking-[0.08em] text-ink-faint">
            <tr>
              <th className="px-3 py-2 font-semibold">Bucket</th>
              <th className="px-3 py-2 font-semibold">$10K Goal</th>
              <th className="px-3 py-2 font-semibold">$25K Target</th>
              <th className="px-3 py-2 font-semibold">What it unlocks</th>
            </tr>
          </thead>
          <tbody>
            {KICKSTARTER_ALLOCATION.map((row) => (
              <tr key={row.bucket} className="border-t border-line">
                <td className="px-3 py-2 font-semibold text-ink">{row.bucket}</td>
                <td className="whitespace-nowrap px-3 py-2 text-ink-soft">
                  {row.min} · {row.minShare}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-ink-soft">
                  {row.target} · {row.targetShare}
                </td>
                <td className="px-3 py-2 text-ink-soft">{row.unlocks}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SlideFrame>
  );
}

export function FundsSlide() {
  return (
    <SlideFrame>
      <Eyebrow>08 · 18-Month Pre-Seed Raise & Use of Funds</Eyebrow>
      <Title>{RAISE_LABEL} Pre-Seed SAFE funds 18 months of team, 18-city tour & AI scale</Title>
      <div className="mt-4">
        <UseOfFundsChart />
      </div>
      <div className="mt-4 max-w-full overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[560px] text-left text-xs">
          <thead className="bg-muted text-[11px] uppercase tracking-[0.08em] text-ink-faint">
            <tr>
              <th className="px-3 py-2 font-semibold">Budget Category & 18-Month Scope</th>
              <th className="px-3 py-2 font-semibold">Amount</th>
              <th className="px-3 py-2 font-semibold">Share</th>
            </tr>
          </thead>
          <tbody>
            {USE_OF_FUNDS.map((row) => (
              <tr key={row.key} className="border-t border-line align-top">
                <td className="px-3 py-2">
                  <p className="font-semibold text-ink">{row.label}</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-soft">{row.scope}</p>
                </td>
                <td className="whitespace-nowrap px-3 py-2 font-semibold text-ink">{row.amountLabel}</td>
                <td className="whitespace-nowrap px-3 py-2 text-ink-soft">{row.shareLabel}</td>
              </tr>
            ))}
            <tr className="border-t border-line bg-muted">
              <td className="px-3 py-2 font-semibold text-ink">Total 18-Month Pre-Seed Raise</td>
              <td className="px-3 py-2 font-semibold text-ink">{RAISE_LABEL}</td>
              <td className="px-3 py-2 font-semibold text-ink">100.0%</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-ink-faint">
        Full-retail discipline: AI compute ($80K) is budgeted at 100% retail API & Ultra rates — any startup credits won ($17.7K–$37.7K+) directly extend runway beyond 18 months.
      </p>
    </SlideFrame>
  );
}

export function TrajectorySlide() {
  return (
    <SlideFrame>
      <Eyebrow>09 · 18-Month Milestones & Financial Trajectory (Target Projections)</Eyebrow>
      <Title>Path to 7,500–10,000 paying artists and $1.8M–$2.4M ARR in 18 months</Title>
      <div className="mt-4 rounded-2xl border border-line bg-white p-4">
        <ArrTrajectoryChart />
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {TRAJECTORY_MILESTONES.map((item) => (
          <article key={item.when} className="rounded-2xl border border-line bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-brand">{item.when}</p>
            <h3 className="mt-1 font-display text-base font-bold text-ink">{item.title}</h3>
            <ul className="mt-2 space-y-1 text-xs leading-relaxed text-ink-soft">
              {item.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </SlideFrame>
  );
}

export function TeamSlide() {
  return (
    <SlideFrame>
      <Eyebrow>10 · Team & Operating Leverage</Eyebrow>
      <Title>Founder-market fit across music, GTM automation & AI — scaled by 3 hires</Title>
      <div className="mt-5 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <article className="rounded-2xl bg-[#141414] p-5 text-white">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gold">Solo Founder & Builder</p>
          <h3 className="mt-2 font-display text-2xl font-bold">Patrick Diamitani (Pat Dia)</h3>
          <p className="mt-1 text-sm text-white/70">Founder & CEO, Artispreneur</p>
          <ul className="mt-4 space-y-2 text-sm leading-relaxed text-white/80">
            {FOUNDER_POINTS.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </article>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-brand">
            Planned core founding hires (Months 6–9 · 10–15% option pool)
          </p>
          <div className="mt-3 space-y-3">
            {FOUNDING_HIRES.map((hire) => (
              <article key={hire.role} className="ap-card p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-ink">{hire.role}</h3>
                  <p className="text-xs font-semibold text-brand">{hire.when}</p>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{hire.body}</p>
              </article>
            ))}
          </div>
          <div className="mt-3 rounded-2xl border border-gold/50 bg-gold-soft/50 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gold-ink">AI-native operating leverage</p>
            <p className="mt-2 text-sm leading-relaxed text-ink">
              A 4-person founding team backed by our internal AI agent teams (sales outreach, content, social ops, engineering & support) executes with the output of a 15–20 person traditional music-tech startup.
            </p>
          </div>
        </div>
      </div>
    </SlideFrame>
  );
}

export function AskSlide() {
  return (
    <SlideFrame dark>
      <Eyebrow dark>11 · The Ask</Eyebrow>
      <h2 className="mt-3 max-w-3xl font-display text-3xl font-bold leading-tight text-white sm:text-5xl">
        Join Us in Putting a Music Business Back Office in Every Indie Artist&apos;s Hands
      </h2>
      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        {ASK_CARDS.map((card) => (
          <article key={card.label} className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <p className="font-display text-3xl font-bold text-gold">{card.value}</p>
            <p className="mt-2 text-sm font-semibold text-white">{card.label}</p>
            <p className="mt-2 text-sm leading-relaxed text-white/70">{card.detail}</p>
          </article>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <a
          href={INVESTOR_MAILTO}
          className="inline-flex h-11 items-center rounded-full bg-brand px-5 text-sm font-semibold text-white"
        >
          Email {INVESTOR_EMAIL}
        </a>
        <a
          href={LIVE_PLATFORM_URL}
          className="inline-flex h-11 items-center rounded-full border border-white/20 px-5 text-sm font-semibold text-white"
        >
          Live platform
        </a>
        <a
          href={ARTIST_EPKS_URL}
          className="inline-flex h-11 items-center rounded-full border border-white/20 px-5 text-sm font-semibold text-white"
        >
          ArtistEPKs
        </a>
      </div>
      <p className="mt-6 text-sm text-white/70">
        Patrick Diamitani (Pat Dia) · Founder & CEO
        <br />
        Live Platform: {LIVE_PLATFORM_URL} · Press Kits: {ARTIST_EPKS_URL}
        <br />
        Diamitani Industries Inc. · Pre-Seed Data Room & Live Artie Demo Available Upon Request
      </p>
      <p className="mt-4 text-xs text-white/50">Directory size cited throughout: {DIRECTORY_TOTAL_LABEL} contacts.</p>
    </SlideFrame>
  );
}

export const SLIDE_VIEWS = [
  CoverSlide,
  ProblemSlide,
  SolutionSlide,
  MarketSlide,
  ModelSlide,
  GtmSlide,
  EconomicsSlide,
  CapitalSlide,
  FundsSlide,
  TrajectorySlide,
  TeamSlide,
  AskSlide,
] as const;

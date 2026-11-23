import { TryArtie } from "@/components/marketing/TryArtie";
import type { CSSProperties } from "react";
import { DM_Sans } from "next/font/google";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle,
  Clock,
  Compass,
  Disc,
  FileText,
  Handshake,
  IdentificationCard,
  MicrophoneStage,
  MusicNotes,
  Radio,
  Robot,
  ShieldCheck,
  Sparkle,
  UsersThree,
  VinylRecord,
} from "@phosphor-icons/react/dist/ssr";
import { getCourses } from "@/lib/content";
import { ALL_ACCESS_PRICE_CENTS, LABEL_PRICE_CENTS, PRO_PRICE_CENTS } from "@/lib/products";
import { INTEGRATIONS } from "@/lib/integrations";
import { formatPrice } from "@/components/billing/format";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import { getSkills } from "@/lib/skills/catalog";
import { HeroCommandConsole } from "@/components/marketing/HeroCommandConsole";
import {
  InteractiveDeliverableLab,
  RoyaltyAndReadinessAudit,
  StickyConversionBar,
} from "@/components/marketing/ConversionEngines";
import { InlinePricingSection } from "@/components/marketing/InlinePricingSection";
import { VsChatGptMatrix } from "@/components/marketing/VsChatGptMatrix";
import { HomeSolutions, type SolutionItem } from "@/components/marketing/home/HomeSolutions";
import { HomeFaq } from "@/components/marketing/home/HomeFaq";
import { RoyaltyJourney } from "@/components/marketing/home/RoyaltyJourney";
import {
  ApprovalVisual,
  EpkVisual,
  HeroFan,
  SectionIntro,
  SplitVisual,
} from "@/components/marketing/home/visuals";
import "@/components/marketing/home/home.css";

/** DM Sans body copy for the centred white/red/gold homepage. */
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", display: "swap" });

const ECOSYSTEM_MARKS = [
  { name: "Spotify", icon: MusicNotes },
  { name: "Apple Music", icon: Disc },
  { name: "YouTube", icon: Radio },
  { name: "SoundCloud", icon: VinylRecord },
  { name: "Live Venues", icon: MicrophoneStage },
  { name: "PRO & Sync", icon: Compass },
  { name: "Gmail & Drive", icon: FileText },
  { name: "ChatGPT & Claude", icon: Robot },
];

const PROBLEM_TAGS = ["Docs", "PRO portals", "Spreadsheets", "Inbox", "EPKs", "Split sheets", "ISRCs", "ASCAP / BMI", "The MLC"];

export default function MarketingHome() {
  const skills = getSkills();
  const skillCount = skills.length;
  const courseCount = getCourses().length;
  const allAccess = formatPrice(ALL_ACCESS_PRICE_CENTS);
  const pro = formatPrice(PRO_PRICE_CENTS);
  const label = formatPrice(LABEL_PRICE_CENTS);

  const previewSkills = skills.map((s) => ({
    slug: s.slug,
    name: s.name,
    desk: s.desk,
    category: s.category,
    tagline: s.tagline,
  }));

  const steps = [
    {
      n: "01",
      title: "Tell Artie who you are",
      body: "Start with your sound, songs, and goals. Your artist record gives each next step its context.",
      ui: (
        <div className="rounded-xl border border-[color:var(--hv-line)] bg-white px-3 py-2.5 text-xs text-[color:var(--hv-ink-soft)]">
          Artist name, genre, links, catalog…
        </div>
      ),
    },
    {
      n: "02",
      title: "Choose your next move",
      body: `Choose from ${skillCount} music business skills: EPKs, splits, release plans, pitches, and more.`,
      ui: (
        <div className="flex flex-wrap gap-1.5">
          {["EPK", "Split sheet", "Release plan", "PRO setup", "Booking pitch"].map((c) => (
            <span key={c} className="rounded-full border border-[color:var(--hv-line)] bg-white px-2.5 py-1 text-[11px] font-medium text-[color:var(--hv-ink-soft)]">
              {c}
            </span>
          ))}
        </div>
      ),
    },
    {
      n: "03",
      title: "Review, approve, export",
      body: "Every draft is checked against your facts. Nothing sends, posts, or signs until you approve it.",
      ui: (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[color:var(--hv-espresso)] px-4 py-2 text-xs font-semibold text-white">
          <CheckCircle className="h-4 w-4 text-gold" weight="fill" /> Approve draft
        </span>
      ),
    },
  ];

  const features = [
    {
      icon: Sparkle,
      title: "Ask Artie, your AI manager",
      body: "Specialist agents that read your artist record before they draft anything.",
      href: "/agents",
      span: "lg:col-span-2",
      tone: "hv-glow",
    },
    {
      icon: IdentificationCard,
      title: "EPK Builder",
      body: "Booking, press, brand, or festival press kits built from your facts only.",
      href: "/services/create-an-epk",
      span: "",
      tone: "",
    },
    {
      icon: Handshake,
      title: "Vault Contracts & splits",
      body: "Pre-filled agreements and split sheets where every pool totals 100.00%.",
      href: "/contracts",
      span: "",
      tone: "",
    },
    {
      icon: UsersThree,
      title: "Industry directory",
      body: `${DIRECTORY_TOTAL_LABEL} industry contacts: venues, curators, press, and more.`,
      href: "/directory",
      span: "",
      tone: "",
    },
    {
      icon: ShieldCheck,
      title: "Get Official",
      body: "Guided EIN ($0 from the IRS), LLC steps, PRO registration, and royalty checks.",
      href: "/official",
      span: "",
      tone: "",
    },
    {
      icon: BookOpen,
      title: "Academy",
      body: `${courseCount} courses on the business of music, from rights to release.`,
      href: "/academy",
      span: "lg:col-span-2",
      tone: "hv-glow-dark",
    },
  ];

  const solutions: SolutionItem[] = [
    {
      title: "Independent artists",
      body: "Press kits, bios, and release plans from the facts you supply.",
      href: "/solutions",
      cta: "See artist tools",
      stat: String(skillCount),
      statLabel: "music business skills in your workspace",
      points: ["Artist record & roadmap", "EPK & bio drafts", "Release planning", "Booking outreach"],
    },
    {
      title: "Songwriters & producers",
      body: "Split sheets, PRO registration, and royalty checks per song.",
      href: "/split-sheets",
      cta: "Make a split sheet",
      stat: "100.00%",
      statLabel: "every composition and master pool must total exactly this",
      points: ["Split sheet agreements", "PRO & MLC registration", "Royalty readiness check", "Signed PDF in your Vault"],
    },
    {
      title: "Managers",
      body: "Run several artists with booking, outreach, and approvals in one place.",
      href: "/for-managers",
      cta: "Tools for managers",
      stat: DIRECTORY_TOTAL_LABEL,
      statLabel: "industry contacts in the directory",
      points: ["Roster overview", "Venue & curator targets", "Approval-gated email", "Shared deliverables"],
    },
    {
      title: "Labels & agencies",
      body: "Plan releases, prepare artist materials, and review what your team needs next.",
      href: "/solutions#enterprise",
      cta: "Explore Enterprise",
      stat: `${label}/mo`,
      statLabel: "per artist seat on the Label plan",
      points: ["Artist development planning", "Release checklists", "Pitch and EPK drafts", "Team plan options"],
    },
  ];

  const featureBlocks = [
    {
      chip: "EPK Builder",
      title: "Tell your story with",
      accent: "facts.",
      body: "Every bio, EPK, and pitch is built only from what you supplied. Anything missing gets marked [CONFIRM] instead of invented, so nothing embarrassing reaches a booker.",
      points: ["Five audience versions: booking, press, brand, festival, general", "Numbers and names re-checked against your facts"],
      href: "/services/create-an-epk",
      cta: "Build your EPK",
      visual: <EpkVisual />,
    },
    {
      chip: "Catalog & contracts",
      title: "Splits that always",
      accent: "add up.",
      body: "Track composition and master ownership side by side. Split sheets won't save until both pools balance, and agreements pre-fill from your catalog.",
      points: ["Dual-pool split verification", "Contract templates in your private Vault"],
      href: "/contracts",
      cta: "Open contract library",
      visual: <SplitVisual />,
    },
    {
      chip: "Approval gates",
      title: "Artie drafts.",
      accent: "You decide.",
      body: "Connect Gmail, Google Drive, and Calendar. Artie can read for context right away, but every email, invite, or post waits as an approval card until you click Approve.",
      points: ["Drafts stay drafts until you approve", "No auto-sending, posting, signing, or spending"],
      href: "/intake",
      cta: "Start your free roadmap",
      visual: <ApprovalVisual />,
    },
  ];

  const stats = [
    { value: String(skillCount), label: "music business skills", sub: "Bios, EPKs, splits, releases, outreach", tone: "hv-glow-dark text-white" },
    { value: DIRECTORY_TOTAL_LABEL, label: "industry contacts", sub: "Venues, curators, press, and more", tone: "bg-brand text-white" },
    { value: String(courseCount), label: "Academy courses", sub: "The business of music, step by step", tone: "hv-glow text-[color:var(--hv-ink)]" },
  ];

  const principles = [
    {
      n: "01",
      title: "No invented facts",
      body: "Streams, shows, press, and contacts come from you or get flagged. Never made up.",
    },
    {
      n: "02",
      title: "Drafts until you approve",
      body: "Nothing is sent, published, filed, signed, or paid for without your explicit approval.",
    },
    {
      n: "03",
      title: "You own everything",
      body: "Artispreneur never takes a cut of your masters, publishing, royalties, or bookings.",
    },
  ];

  const faqs = [
    {
      q: "Do I keep 100% ownership of my masters, publishing, and contracts?",
      a: "Yes. Artispreneur never takes a cut of your masters, royalties, or bookings. Every contract, split sheet, and catalog export stays in your private Vault.",
    },
    {
      q: `Why pay ${allAccess}/mo when I already have ChatGPT?`,
      a: `Generic chat threads forget your songs, can invent venues, and can't validate 100.00% split pools or act in your Gmail and Drive behind approval gates. Artispreneur keeps one permanent artist record and runs ${skillCount} specialized music business skills. You can also use Artispreneur inside ChatGPT and Claude for free.`,
    },
    {
      q: "Does Artie send emails or post to my accounts automatically?",
      a: "Never without your approval. Read actions pull live context right away, while every outbound email, calendar invite, or social post pauses as an approval card until you click Approve.",
    },
    {
      q: "Can labels, managers, and agencies keep artists separate?",
      a: `You can explore Label plan options (${label}/mo per artist seat). Full multi-artist separation is still in development. Do not use one artist account to store another artist's private records.`,
    },
    {
      q: "Can I start for free and cancel anytime?",
      a: `Yes. Creating your artist record, running the business registration wizard, and previewing skills costs $0. All-Access is ${allAccess}/mo and Pro is ${pro}/mo, billed through Stripe and cancelable anytime.`,
    },
  ];

  return (
    <div
      className={`hv3 -mt-[58px] overflow-x-clip pb-6 ${dmSans.variable}`}
      style={
        {
          "--font-sans": "var(--font-dm-sans), 'Plus Jakarta Sans', Inter, Arial, sans-serif",
        } as CSSProperties
      }
    >
      {/* 1. Hero */}
      <section className="relative overflow-hidden pb-16 pt-[102px] sm:pt-[118px]">
        <div className="hv-streaks pointer-events-none absolute inset-x-0 top-0 -z-0 h-[720px]" aria-hidden="true" />

        <div className="relative mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <Link href="/product" className="hv-chip transition-colors hover:text-[color:var(--hv-ink)]">
              <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">New</span>
              Artist development &amp; {skillCount} music business skills
              <ArrowRight className="h-3.5 w-3.5 text-brand" />
            </Link>

            <h1 className="mt-6 font-display text-[2.75rem] font-medium leading-[1.04] tracking-[-0.02em] text-[color:var(--hv-ink)] sm:text-6xl lg:text-[5rem]">
              Art means business.{" "}
              <em className="font-display italic text-brand">Build yours.</em>
            </h1>

            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-[color:var(--hv-ink-soft)] sm:text-lg">
              Your one-stop shop for artist development. Organize your music, prepare your splits, build your press kit, and plan your next release. Artie helps you turn creative work into a business, one reviewed step at a time.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/intake"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-brand px-7 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
              >
                Start your artist journey <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/#try-artie"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-[color:var(--hv-line)] bg-[color:var(--hv-card)] px-7 text-sm font-semibold text-[color:var(--hv-ink)] transition-colors hover:border-[color:var(--hv-ink)]"
              >
                Chat with Artie now
              </Link>
            </div>
          </div>

          <div className="mt-12">
            <HeroFan />
          </div>

          <div className="hv-console relative z-10 -mt-4">
            <HeroCommandConsole skillCount={skillCount} directoryLabel={DIRECTORY_TOTAL_LABEL} />
          </div>
        </div>
      </section>

      <section id="try-artie" aria-label="Try Artie now" className="scroll-mt-28 px-4 pb-16 sm:px-6">
        <div className="mx-auto max-w-3xl"><TryArtie /></div>
      </section>

      {/* 2. Trust strip / marquee */}
      <section className="border-y border-[color:var(--hv-line)] py-8">
        <div className="mx-auto flex max-w-[1120px] flex-col items-center gap-6 px-4 sm:px-6 lg:flex-row lg:px-8">
          <p className="shrink-0 text-center text-sm leading-snug text-[color:var(--hv-ink-soft)] lg:max-w-[220px] lg:border-r lg:border-[color:var(--hv-line)] lg:pr-8 lg:text-left">
            Built for independent artists, producers, managers, and modern music teams.
          </p>
          <div className="hv-marquee w-full overflow-hidden">
            <div className="hv-marquee-track gap-12">
              {[...ECOSYSTEM_MARKS, ...ECOSYSTEM_MARKS].map((mark, i) => (
                <span
                  key={`${mark.name}-${i}`}
                  className="flex shrink-0 items-center gap-2 text-[color:var(--hv-ink-soft)]"
                  aria-hidden={i >= ECOSYSTEM_MARKS.length ? "true" : undefined}
                >
                  <mark.icon className="h-5 w-5" weight="duotone" />
                  <span className="whitespace-nowrap font-display text-lg">{mark.name}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="artist-journeys" className="scroll-mt-24 py-20">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <SectionIntro chip="Your artist journey" title="Start where you are." accent="Build what comes next." body="You do not need to know every part of the business today. Pick the goal that matters now, then follow the next step." />
          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {[
              { title: "Get your foundation right", steps: "Artist profile → business checklist → catalog", body: "Put your songs and business details in order before your next opportunity.", href: "/official", cta: "Start your business checklist" },
              { title: "Prepare a song for release", steps: "Upload audio → review credits → prepare splits", body: "Keep your master and song details together. Contributors still review and sign their agreements.", href: "/app/catalog/upload", cta: "Add your first track" },
              { title: "Be ready when opportunity calls", steps: "Artist facts → EPK draft → venue pitch", body: "Build a press kit for the person reading it, then review your pitch before you send it.", href: "/services/create-an-epk", cta: "Build your press kit" },
              { title: "Understand your royalties", steps: "Registration checklist → gaps → next steps", body: "Review what you have registered and find the official places to act. No promise of unclaimed money.", href: "/royalty-check", cta: "Check your royalty readiness" },
            ].map((journey) => (
              <Link key={journey.title} href={journey.href} className="group flex flex-col rounded-[24px] border border-[color:var(--hv-line)] bg-[color:var(--hv-card)] p-6 transition-transform hover:-translate-y-1">
                <p className="text-xs font-semibold leading-relaxed text-brand">{journey.steps}</p>
                <h3 className="mt-4 font-display text-2xl text-[color:var(--hv-ink)]">{journey.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-[color:var(--hv-ink-soft)]">{journey.body}</p>
                <span className="mt-auto inline-flex items-center gap-2 pt-6 text-xs font-bold text-brand">{journey.cta}<ArrowRight className="h-4 w-4" /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Problem statement */}
      <section className="py-24 lg:py-32">
        <div className="hv-reveal relative mx-auto max-w-5xl px-4 text-center sm:px-6">
          <span className="hv-chip">
            <span className="hv-chip-dot">
              <Sparkle className="h-2.5 w-2.5" weight="fill" />
            </span>
            The problem
          </span>
          <p className="mt-8 font-display text-3xl leading-[1.25] text-[color:var(--hv-ink)] sm:text-[2.6rem]">
            Great music stalls when the business side is improvised.{" "}
            <span className="text-[rgb(42_26_16/0.38)]">
              Bios live in Notes, split sheets hide in old threads, pitches get rewritten every week, and unregistered splits quietly leave royalties on the table.
            </span>
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-2.5">
            {PROBLEM_TAGS.map((tag, i) => (
              <span key={tag} className="hv-sticker" style={{ transform: `rotate(${[-4, 3, -2, 5, -3, 2, -5, 4, -1][i]}deg)` }}>
                {tag}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 3b. Flagship journey: find missing royalties */}
      <RoyaltyJourney />

      {/* 3c. Try the readiness audit right away */}
      <div className="hv-band-clear -mt-8">
        <RoyaltyAndReadinessAudit />
      </div>

      {/* 4. How it works */}
      <section id="how-it-works" className="scroll-mt-24 pb-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <SectionIntro
            chip="How it works"
            title="From idea to approved asset,"
            accent="in three steps."
            body="Start with your own facts, create a draft, then review it before sharing. You stay in control."
          />
          <ol className="mt-14 grid gap-5 md:grid-cols-3">
            {steps.map((s) => (
              <li
                key={s.n}
                className="hv-reveal flex flex-col rounded-[24px] border border-[color:var(--hv-line)] bg-[color:var(--hv-card)] p-3"
              >
                <div className="flex h-44 flex-col justify-between rounded-[18px] bg-[color:var(--hv-cream-2)] p-5">
                  <span className="font-mono text-xs tracking-[0.2em] text-[color:var(--hv-ink-soft)]">STEP {s.n}</span>
                  {s.ui}
                </div>
                <div className="p-4">
                  <h3 className="font-display text-2xl text-[color:var(--hv-ink)]">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[color:var(--hv-ink-soft)]">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 5. Core features bento */}
      <section className="pb-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <SectionIntro
            chip="The platform"
            title="One workspace."
            accent="Your next chapter."
            body="Built for solo independents on day one, ready to scale into label and agency operations."
          />
          <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => {
              const onColor = f.tone !== "";
              const darkTone = f.tone === "hv-glow-dark";
              return (
                <Link
                  key={f.title}
                  href={f.href}
                  className={`hv-reveal group flex min-h-[230px] flex-col justify-between rounded-[24px] border p-6 transition-transform hover:-translate-y-1 ${f.span} ${
                    onColor ? `${f.tone} border-transparent` : "border-[color:var(--hv-line)] bg-[color:var(--hv-card)]"
                  } ${darkTone ? "text-white" : "text-[color:var(--hv-ink)]"}`}
                >
                  <span
                    className={`grid h-11 w-11 place-items-center rounded-2xl ${
                      darkTone ? "bg-white/10 text-gold" : onColor ? "bg-white/70 text-brand" : "bg-[color:var(--hv-cream-2)] text-brand"
                    }`}
                  >
                    <f.icon className="h-5 w-5" weight="duotone" />
                  </span>
                  <div className="mt-8">
                    <h3 className="font-display text-2xl">{f.title}</h3>
                    <p className={`mt-2 max-w-sm text-sm leading-relaxed ${darkTone ? "text-white/75" : "text-[color:var(--hv-ink-soft)]"}`}>
                      {f.body}
                    </p>
                    <span className={`mt-4 inline-flex items-center gap-1.5 text-xs font-bold ${darkTone ? "text-gold" : "text-brand"}`}>
                      Explore <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Solutions by audience */}
      <section className="pb-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <SectionIntro align="left" chip="Who it's for" title="Built for every kind of" accent="music business." />
            <p className="max-w-sm text-sm leading-relaxed text-[color:var(--hv-ink-soft)]">
              Whether you release solo, write for others, manage a roster, or run a label, Artispreneur adapts to how you work.
            </p>
          </div>
          <HomeSolutions items={solutions} />
        </div>
      </section>

      {/* 7. Alternating feature blocks */}
      <section className="pb-24">
        <div className="mx-auto max-w-[1120px] space-y-20 px-4 sm:px-6 lg:space-y-28 lg:px-8">
          {featureBlocks.map((b, i) => (
            <div key={b.chip} className="hv-reveal grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
              <div className={i % 2 === 1 ? "lg:order-2" : ""}>
                <SectionIntro align="left" chip={b.chip} title={b.title} accent={b.accent} body={b.body} />
                <ul className="mt-6 space-y-2.5">
                  {b.points.map((p) => (
                    <li key={p} className="flex items-start gap-2.5 text-sm text-[color:var(--hv-ink)]">
                      <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-brand" weight="fill" />
                      {p}
                    </li>
                  ))}
                </ul>
                <Link
                  href={b.href}
                  className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-[color:var(--hv-espresso)] px-6 text-sm font-semibold text-white transition-colors hover:bg-black"
                >
                  {b.cta} <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <div className={i % 2 === 1 ? "lg:order-1" : ""}>{b.visual}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 9. Stats band — real platform counts only */}
      <section className="py-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <SectionIntro chip="By the numbers" title="Everything an independent" accent="needs, in one place." />
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {stats.map((s) => (
              <div key={s.label} className={`hv-reveal flex min-h-[260px] flex-col justify-between rounded-[24px] p-7 ${s.tone}`}>
                <p className="text-sm font-semibold opacity-80">{s.sub}</p>
                <div>
                  <p className="font-display text-6xl leading-none">{s.value}</p>
                  <p className="mt-2 text-lg">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10. Interactive deliverable sandbox */}
      <div className="hv-band-clear">
        <InteractiveDeliverableLab skills={previewSkills} />
      </div>

      {/* 11. Pricing — dark band */}
      <InlinePricingSection
        tone="dark"
        allAccessPrice={allAccess}
        labelPrice={label}
        skillCount={skillCount}
        courseCount={courseCount}
        directoryLabel={DIRECTORY_TOTAL_LABEL}
      />

      {/* 12. Principles (instead of testimonials: we only show what's true) */}
      <section className="py-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <SectionIntro chip="Our promise" title="Three rules behind" accent="every draft." />
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {principles.map((p) => (
              <div key={p.n} className="hv-reveal rounded-[24px] border border-[color:var(--hv-line)] bg-[color:var(--hv-card)] p-7">
                <span className="font-display text-5xl italic text-brand">{p.n}</span>
                <h3 className="mt-6 font-display text-2xl text-[color:var(--hv-ink)]">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[color:var(--hv-ink-soft)]">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 13. Vs generic chat */}
      <section className="pb-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <VsChatGptMatrix />
        </div>
      </section>

      {/* 14. Integrations */}
      <section className="pb-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <SectionIntro
            chip="Use it where you already work"
            title="Use Artispreneur with"
            accent="the apps you know."
            body="Explore available connections and setup guides. Some connections require an account or manual setup; directory listing is not guaranteed."
          />
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {INTEGRATIONS.map((integration) => (
              <article
                key={integration.id}
                className="hv-reveal flex flex-col justify-between rounded-[24px] border border-[color:var(--hv-line)] bg-[color:var(--hv-card)] p-6"
              >
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[color:var(--hv-cream-2)] px-3 py-1 text-xs font-semibold text-[color:var(--hv-ink)]">
                    {integration.status === "live" ? (
                      <CheckCircle className="h-3.5 w-3.5 text-success" weight="fill" />
                    ) : (
                      <Clock className="h-3.5 w-3.5 text-gold-ink" weight="fill" />
                    )}
                    {integration.statusLabel}
                  </span>
                  <h3 className="mt-5 font-display text-2xl text-[color:var(--hv-ink)]">{integration.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[color:var(--hv-ink-soft)]">{integration.body}</p>
                </div>
                {integration.href ? (
                  <Link href={integration.href} className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-brand hover:underline">
                    {integration.hrefLabel} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                ) : null}
              </article>
            ))}
          </div>
          <p className="mt-8 text-center text-sm text-[color:var(--hv-ink-soft)]">
            Setup steps for every app on the{" "}
            <Link href="/developers" className="font-semibold text-brand hover:underline">
              developers page
            </Link>
            .
          </p>
        </div>
      </section>

      {/* 15. FAQ */}
      <section className="pb-24">
        <div className="mx-auto grid max-w-[1120px] gap-10 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
          <div>
            <SectionIntro
              align="left"
              chip="FAQ"
              title="Questions,"
              accent="answered."
              body="Clear answers on ownership, pricing, approvals, and teams."
            />
            <Link href="/support" className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:underline">
              Still curious? Contact support <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <HomeFaq items={faqs} />
        </div>
      </section>

      {/* 16. Closing CTA */}
      <section className="px-2 sm:px-4">
        <div className="hv-glow relative mx-auto max-w-[1120px] overflow-hidden rounded-[32px] px-6 py-20 text-center sm:py-24">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[rgb(42_26_16/0.7)]">We help artists become entrepreneurs</p>
          <h2 className="mx-auto mt-4 max-w-3xl font-display text-4xl leading-[1.08] text-[color:var(--hv-ink)] sm:text-6xl">
            Every artist is an entrepreneur. <em className="italic">Grow into yours.</em>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-[rgb(42_26_16/0.8)] sm:text-lg">
            Start free with your artist record and guided setup. Upgrade to All-Access ({allAccess}/mo), Pro ({pro}/mo), or Label ({label}/mo per artist) when you&apos;re ready.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/intake"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[color:var(--hv-espresso)] px-7 text-sm font-semibold text-white transition-colors hover:bg-black"
            >
              Start free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/solutions#enterprise"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white/85 px-7 text-sm font-semibold text-[color:var(--hv-ink)] transition-colors hover:bg-white"
            >
              Enterprise &amp; Labels
            </Link>
          </div>
        </div>
      </section>

      <StickyConversionBar />
    </div>
  );
}

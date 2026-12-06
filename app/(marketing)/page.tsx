import type { CSSProperties } from "react";
import { DM_Sans } from "next/font/google";
import Link from "next/link";
import {
  ArrowRight,
  ChatCircleText,
  Compass,
  Disc,
  FileText,
  IdentificationCard,
  MicrophoneStage,
  MusicNotes,
  Radio,
  Robot,
  Sparkle,
} from "@phosphor-icons/react/dist/ssr";
import { ALL_ACCESS_PRICE_CENTS, LABEL_PRICE_CENTS, PRO_PRICE_CENTS } from "@/lib/products";
import { formatPrice } from "@/components/billing/format";
import { DIRECTORY_CATEGORY_CARDS, DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import { getSkills, getSkill, type SkillIcon } from "@/lib/skills/catalog";
import { getFlagshipSkills, getLabSkills } from "@/lib/skills/flagship";
import { getCourses } from "@/lib/content";
import { JOURNEY } from "@/lib/journey";
import { StickyConversionBar } from "@/components/marketing/ConversionEngines";
import SkillShop, { type ShopSkill } from "@/components/skills/SkillShop";
import { SkillIconTile } from "@/components/skills/SkillIcon";
import { SectionIntro } from "@/components/marketing/home/visuals";
import { HeroBackdrop } from "@/components/marketing/home/HeroBackdrop";
import EpkExamples from "@/components/marketing/EpkExamples";
import YouTubeFacade from "@/components/marketing/YouTubeFacade";
import { pageMetadata } from "@/lib/seo/site";
import "@/components/marketing/home/home.css";

export const metadata = pageMetadata({
  title: "Artispreneur · AI Operating System for Music Businesses",
  absoluteTitle: true,
  description:
    "Run your independent music career or label roster from one AI operating system. Contracts, EPKs, catalog splits, PRO registration, and 48+ music business skills. Free to start.",
  path: "/",
});

/** DM Sans body copy for the centred white/red/gold homepage. */
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", display: "swap" });

/* Each mark is something the product really does today (checked against the code):
   profile links, Artie's Gmail/Drive/Calendar connections, the PRO and sync playbooks,
   the venue directory and the ChatGPT/Claude MCP connection. No partner logos. */
const ECOSYSTEM_MARKS = [
  { name: "Streaming profile links", icon: MusicNotes },
  { name: "PRO registration", icon: Compass },
  { name: "Sync briefs", icon: Disc },
  { name: "Live venue directory", icon: MicrophoneStage },
  { name: "Gmail, Drive & Calendar", icon: FileText },
  { name: "ChatGPT & Claude (MCP)", icon: Robot },
];

export default function MarketingHome() {
  const skills = getSkills();
  const skillCount = skills.length;
  const allAccess = formatPrice(ALL_ACCESS_PRICE_CENTS);
  const pro = formatPrice(PRO_PRICE_CENTS);
  const label = formatPrice(LABEL_PRICE_CENTS);

  const shopSkills: ShopSkill[] = [...getFlagshipSkills(), ...getLabSkills()].map((s) => ({
    slug: s.slug,
    name: s.name,
    category: s.category,
    tagline: s.tagline,
    blurb: s.blurb,
    price: s.price,
    icon: s.icon,
    minutes: s.minutes,
    deliverableCount: s.deliverables.length,
  }));

  const benefits: Array<{
    name: string;
    pitch: string;
    includes: string[];
    href: string;
    cta: string;
    icon: SkillIcon;
    category: string;
    price: string;
  }> = [
    {
      name: "Start your label",
      pitch: "Set your label up right — entity, splits and a roster plan from day one.",
      includes: ["Label setup playbook", "Split sheets for every release", "Roster seats planned — join the list"],
      href: "/label",
      cta: "Start your label",
      icon: "vinyl",
      category: "business",
      price: "Planned",
    },
    {
      name: "Manage publishing",
      pitch: "Register with a PRO, claim every song, collect what you're owed.",
      includes: ["PRO registration (ASCAP, BMI, SESAC)", "Register and claim your tracks", "Splits validated before you file"],
      href: "/services/register-with-pro",
      cta: "Manage publishing",
      icon: getSkill("register-with-pro")!.icon,
      category: getSkill("register-with-pro")!.category,
      price: getSkill("register-with-pro")!.price,
    },
    {
      name: "Outreach",
      pitch: "Playlists, venues and press — pitched per contact, tracked in one place.",
      includes: ["Real curators from the live directory", "Pitches written per curator", "Follow-ups and submissions tracked"],
      href: "/services/add-music-to-collaborative-playlist",
      cta: "Grow your audience",
      icon: getSkill("add-music-to-collaborative-playlist")!.icon,
      category: getSkill("add-music-to-collaborative-playlist")!.category,
      price: getSkill("add-music-to-collaborative-playlist")!.price,
    },
    {
      name: "EPK",
      pitch: "A press kit built for the person reading it, saved to your Vault.",
      includes: ["An EPK built for the person reading it", "Brand logo and guidelines", "Bios in every length"],
      href: "/services/create-an-epk",
      cta: "Build your EPK",
      icon: getSkill("create-an-epk")!.icon,
      category: getSkill("create-an-epk")!.category,
      price: getSkill("create-an-epk")!.price,
    },
  ];

  const features = [
    { icon: IdentificationCard, name: "CRM", body: "Every fan, curator, venue and collaborator in one address book — with the last conversation attached." },
    { icon: FileText, name: "Contracts", body: "Split sheets, producer agreements and booking contracts, generated and tracked to signature." },
    { icon: Disc, name: "CMS", body: "Your songs, releases, EPK and press assets in one catalog Artie keeps current." },
    { icon: Sparkle, name: "Capabilities", body: `${skillCount} music business playbooks plus Artie's live tools — Gmail, Drive, calendar and the directory, behind your approval.` },
  ];

  const productCards = [
    { icon: Compass, name: "Platform", body: "Your workspace on the web: Vault, playbooks, approvals and your artist record — the home base.", href: "/product" },
    { icon: Radio, name: "MCP", body: "Artispreneur inside ChatGPT and Claude. Connect once and run your playbooks from the AI you already use — free.", href: "/developers" },
    { icon: Robot, name: "Agent", body: "Artie and the specialist team do the work with you — drafting, filing and following up, never sending without your OK.", href: "/agents" },
  ];

  const academyCourses = getCourses().slice(0, 6);
  const academyCount = getCourses().length;

  const faqs = [
    {
      q: "Do I keep 100% ownership of my masters, publishing, and contracts?",
      a: "Yes. Artispreneur never takes a cut of your masters, royalties, or bookings. Every contract, split sheet, and catalog export stays in your private Vault.",
    },
    {
      q: `Why pay ${allAccess}/mo when I already have ChatGPT?`,
      a: `Generic chat threads forget your songs, can invent venues, and can't validate 100.00% split pools or act in your Gmail and Drive behind approval gates. Artispreneur keeps one permanent artist record and runs ${skillCount} specialized music business playbooks. You can also use Artispreneur inside ChatGPT and Claude for free.`,
    },
    {
      q: "Does Artie send emails or post to my accounts automatically?",
      a: "Never without your approval. Read actions pull live context right away, while every outbound email, calendar invite, or social post pauses as an approval card until you click Approve.",
    },
    {
      q: "Can I start for free and cancel anytime?",
      a: `Yes. Creating your artist record, running the business registration wizard, and previewing playbooks costs $0. All-Access is ${allAccess}/mo and Pro is ${pro}/mo, billed through Stripe and cancelable anytime.`,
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
      {/* 1. Hero: turntable video backdrop; title + description + CTA left, the film right */}
      <section className="relative flex min-h-[100svh] items-center overflow-hidden bg-black">
        <HeroBackdrop />

        <div className="relative z-10 mx-auto w-full max-w-[1120px] px-5 pb-24 pt-[110px] sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
            {/* Left: title, description, CTA */}
            <div className="text-center lg:text-left">
              <h1 className="font-display text-[2.5rem] font-medium leading-[1.06] tracking-[-0.02em] text-white drop-shadow-[0_2px_24px_rgba(0,0,0,0.45)] sm:text-5xl lg:text-[3.5rem]">
                Start, Run and Grow{" "}
                <em className="font-display italic text-gold">Your Music Business.</em>
              </h1>

              <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-white drop-shadow-[0_1px_12px_rgba(0,0,0,0.6)] sm:text-lg lg:mx-0">
                Art means business. That&apos;s why Artispreneur helps artists become entrepreneurs. We provide independent musicians and labels with a team of AI agents to manage their business under one workspace. Set up your E.I.N., create your press kit and submit music to brands and venues today!
              </p>

              <div className="mt-8 flex justify-center lg:justify-start">
                <Link
                  href="/signup"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand px-8 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
                >
                  Get Started <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Right: the Artispreneur film */}
            <div className="overflow-hidden rounded-2xl border border-white/20 bg-[#14110b] shadow-ap-xl ring-1 ring-black/40">
              <YouTubeFacade videoId="ffrRcZY8GoQ" title="Artispreneur: Art Means Business." />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Trust strip / marquee (right under the hero) */}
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

      {/* 3. Start / Run / Grow: three cards, each opens its own page */}
      <section className="py-20 sm:py-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <SectionIntro
            chip="Start. Run. Grow."
            title="One path,"
            accent="three steps."
            body="Make it official, protect what you own, then reach the people who matter. Pick a step to see the playbooks behind it."
          />
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {JOURNEY.map((st) => (
              <Link
                key={st.id}
                href={`/journey/${st.id}`}
                className="hv-reveal group flex flex-col rounded-[24px] border border-[color:var(--hv-line)] bg-[color:var(--hv-card)] p-7 transition-transform hover:-translate-y-1 hover:shadow-ap-xl"
              >
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">
                  {st.step} · {st.label}
                </p>
                <h3 className="mt-3 font-display text-2xl text-[color:var(--hv-ink)]">{st.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[color:var(--hv-ink-soft)]">{st.summary}</p>
                <ul className="mt-4 flex-1 list-disc space-y-0.5 pl-5 text-sm text-[color:var(--hv-ink)]">
                  {st.points.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
                <span className="mt-6 inline-flex items-center gap-2 border-t border-[color:var(--hv-line)] pt-4 text-xs font-bold text-brand">
                  Learn more <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Benefits: Start Label / Manage Publishing / Outreach / EPK */}
      <section id="pricing" className="scroll-mt-24 py-20 sm:py-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <SectionIntro
            chip="Benefits"
            title="Your business,"
            accent="handled."
            body="Start a label, manage your publishing, run outreach and keep a press kit that opens doors. Each one is a real deliverable Artie builds with you and saves to your Vault — free to run as a member."
          />
          <div className="mt-14 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {benefits.map((p) => (
              <Link
                key={p.name}
                href={p.href}
                className="hv-reveal group flex flex-col rounded-[24px] border border-[color:var(--hv-line)] bg-[color:var(--hv-card)] p-7 transition-transform hover:-translate-y-1 hover:shadow-ap-xl"
              >
                <div className="flex items-start justify-between gap-2">
                  <SkillIconTile icon={p.icon} category={p.category} />
                  <span className="rounded-full bg-muted px-2.5 py-1 text-sm font-bold tabular-nums text-ink">{p.price}</span>
                </div>
                <h3 className="mt-5 font-display text-2xl text-[color:var(--hv-ink)]">{p.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[color:var(--hv-ink-soft)]">{p.pitch}</p>
                <ul className="mt-4 flex-1 list-disc space-y-0.5 pl-5 text-sm text-[color:var(--hv-ink)]">
                  {p.includes.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
                <span className="mt-6 inline-flex items-center gap-2 border-t border-[color:var(--hv-line)] pt-4 text-xs font-bold text-brand">
                  {p.cta} <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
          <p className="mt-6 text-center text-sm text-[color:var(--hv-ink-soft)]">
            Free to start. All-Access ({allAccess}/mo) unlocks your whole agent team and Pro ({pro}/mo) adds 20x capacity. Label seats ({label}/mo per artist) are planned, not available to buy yet —{" "}
            <Link href="/solutions#enterprise" className="font-semibold text-brand hover:underline">
              join the enterprise list
            </Link>
            .
          </p>
        </div>
      </section>



      {/* 5. Features: CRM / Contracts / CMS / Capabilities */}
      <section id="features" className="scroll-mt-24 border-t border-[color:var(--hv-line)] py-20 sm:py-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <SectionIntro
            chip="Features"
            title="Everything tracked."
            accent="Nothing lost."
            body="The working parts of your business live in one place — your contacts, your contracts, your catalog, and what Artie can do with them."
          />
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => (
              <div key={f.name} className="hv-reveal rounded-[24px] border border-[color:var(--hv-line)] bg-[color:var(--hv-card)] p-7">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[color:var(--hv-cream-2)] text-brand">
                  <f.icon className="h-5 w-5" weight="duotone" />
                </span>
                <h3 className="mt-5 font-display text-xl text-[color:var(--hv-ink)]">{f.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[color:var(--hv-ink-soft)]">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Product: Platform / MCP / Agent */}
      <section className="border-t border-[color:var(--hv-line)] py-20 sm:py-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <SectionIntro
            chip="Product"
            title="Three ways in."
            accent="One team behind them."
            body="The platform is home base. MCP brings Artispreneur into the AI you already use. And Artie is the agent who does the work with you."
          />
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {productCards.map((c) => (
              <Link
                key={c.name}
                href={c.href}
                className="hv-reveal group flex flex-col rounded-[24px] border border-[color:var(--hv-line)] bg-[color:var(--hv-card)] p-7 transition-transform hover:-translate-y-1 hover:shadow-ap-xl"
              >
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[color:var(--hv-cream-2)] text-brand">
                  <c.icon className="h-5 w-5" weight="duotone" />
                </span>
                <h3 className="mt-5 font-display text-2xl text-[color:var(--hv-ink)]">{c.name}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[color:var(--hv-ink-soft)]">{c.body}</p>
                <span className="mt-6 inline-flex items-center gap-2 border-t border-[color:var(--hv-line)] pt-4 text-xs font-bold text-brand">
                  Learn more <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Marketplace */}
      <section id="marketplace" className="scroll-mt-24 border-t border-[color:var(--hv-line)] bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionIntro
            chip="The marketplace"
            title="Pick a playbook."
            accent="Get the job done."
            body="Contracts, catalog, business plan, outreach, booking and more. Real deliverables Artie builds with you and saves to your Vault. Every playbook is free for signed-in members, and each one comes with a download you can take to whatever AI you already use."
          />
          <div className="mt-12">
            <SkillShop skills={shopSkills} pageSize={12} />
          </div>
          <p className="mt-8 text-center text-sm text-[color:var(--hv-ink-soft)]">
            Directory contacts and CSV are free for signed-in artists. Hiring a human instead?{" "}
            <Link href="/marketplace" className="font-semibold text-brand hover:underline">
              Book vetted music pros
            </Link>{" "}
            through Stripe.
          </p>
        </div>
      </section>

      {/* 8. Directory: the live industry rolodex */}
      <section className="border-t border-[color:var(--hv-line)] py-20 sm:py-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <SectionIntro
            chip="Directory"
            title={DIRECTORY_TOTAL_LABEL + " real contacts."}
            accent="Zero guesswork."
            body="Radio, venues, playlists, blogs, newspapers and podcasts — live listings with submission details, free for signed-in artists."
          />
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {DIRECTORY_CATEGORY_CARDS.map((c) => (
              <Link
                key={c.label}
                href={c.href}
                className="hv-reveal group flex items-center justify-between gap-4 rounded-[24px] border border-[color:var(--hv-line)] bg-[color:var(--hv-card)] p-6 transition-transform hover:-translate-y-1 hover:shadow-ap-xl"
              >
                <div>
                  <h3 className="font-display text-xl text-[color:var(--hv-ink)]">{c.label}</h3>
                  <p className="mt-1 text-sm text-[color:var(--hv-ink-soft)]">{c.blurb}</p>
                </div>
                <span className={`shrink-0 font-mono text-sm font-bold tabular-nums ${c.accent ?? "text-brand"}`}>
                  {c.count.toLocaleString("en-US")}
                </span>
              </Link>
            ))}
          </div>
          <p className="mt-8 text-center text-sm text-[color:var(--hv-ink-soft)]">
            <Link href="/directory" className="font-semibold text-brand hover:underline">
              Browse the full directory
            </Link>{" "}
            — free for signed-in artists.
          </p>
        </div>
      </section>

      {/* 9. Academy: real courses */}
      <section className="border-t border-[color:var(--hv-line)] py-20 sm:py-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <SectionIntro
            chip="Academy"
            title="Learn the business."
            accent="Course by course."
            body={academyCount + " courses built from real artist questions — branding, taxes, distribution, publishing and more."}
          />
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {academyCourses.map((c) => (
              <Link
                key={c.slug}
                href={`/academy/${c.slug}`}
                className="hv-reveal group flex flex-col rounded-[24px] border border-[color:var(--hv-line)] bg-[color:var(--hv-card)] p-7 transition-transform hover:-translate-y-1 hover:shadow-ap-xl"
              >
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-brand">{c.category}</span>
                <h3 className="mt-3 font-display text-xl leading-snug text-[color:var(--hv-ink)]">{c.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[color:var(--hv-ink-soft)] line-clamp-3">{c.excerpt}</p>
                <span className="mt-6 inline-flex items-center gap-2 border-t border-[color:var(--hv-line)] pt-4 text-xs font-bold text-brand">
                  {c.module_count} modules <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
          <p className="mt-8 text-center text-sm text-[color:var(--hv-ink-soft)]">
            <Link href="/academy" className="font-semibold text-brand hover:underline">
              Browse all {academyCount} courses
            </Link>
          </p>
        </div>
      </section>

      {/* 10. Example EPKs */}
      <section className="border-t border-[color:var(--hv-line)] py-20 sm:py-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <SectionIntro
            chip="Examples"
            title="Real artists."
            accent="Real press kits."
            body="Meriwether, Luh Kel and Pat Dia. Photo galleries, discography with release dates, social stats and booking contact. Tap any card to read the full EPK."
          />
          <EpkExamples />
        </div>
      </section>

      {/* 11. Simple signup + conversational onboarding */}
      <section className="border-t border-[color:var(--hv-line)] py-20 sm:py-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <SectionIntro
                align="left"
                chip="Getting started"
                title="One email."
                accent="One conversation."
                body="No forms with forty fields. Sign up with your email and Artie onboards you in a short conversation — one question at a time, like a good first meeting."
              />
              <ol className="mt-8 space-y-4">
                {[
                  { icon: IdentificationCard, title: "Create your account", body: "Email and a password. That is the whole form." },
                  { icon: ChatCircleText, title: "Answer a few questions in chat", body: "Artist name, where you are based, what you are working on next. Artie asks, you answer, nothing is invented." },
                  { icon: Sparkle, title: "Land in your workspace", body: "Your artist record is saved and your first playbook is queued up from your answers." },
                ].map((s, i) => (
                  <li key={s.title} className="flex gap-4">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[color:var(--hv-cream-2)] text-brand">
                      <s.icon className="h-5 w-5" weight="duotone" />
                    </span>
                    <div>
                      <p className="font-display text-lg text-[color:var(--hv-ink)]">
                        <span className="mr-2 font-mono text-xs tracking-[0.2em] text-[color:var(--hv-ink-soft)]">0{i + 1}</span>
                        {s.title}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-[color:var(--hv-ink-soft)]">{s.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <Link
                href="/intake"
                className="mt-9 inline-flex h-12 items-center gap-2 rounded-full bg-brand px-7 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
              >
                Start the conversation <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="hv-reveal rounded-[24px] border border-[color:var(--hv-line)] bg-[color:var(--hv-card)] p-6" aria-hidden="true">
              <div className="space-y-4">
                <div className="max-w-[85%] rounded-2xl rounded-tl-md bg-[color:var(--hv-cream-2)] px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">Artie</p>
                  <p className="mt-1 text-sm text-[color:var(--hv-ink)]">Hey — what do you go by as an artist?</p>
                </div>
                <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-md bg-brand px-4 py-3">
                  <p className="text-sm text-white">Cedar Vale.</p>
                </div>
                <div className="max-w-[85%] rounded-2xl rounded-tl-md bg-[color:var(--hv-cream-2)] px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">Artie</p>
                  <p className="mt-1 text-sm text-[color:var(--hv-ink)]">Good to meet you, Cedar Vale. What are you working on right now — a release, your press kit, or getting the business side set up?</p>
                </div>
                <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-md bg-brand px-4 py-3">
                  <p className="text-sm text-white">Getting set up properly before my next single.</p>
                </div>
                <div className="max-w-[85%] rounded-2xl rounded-tl-md bg-[color:var(--hv-cream-2)] px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">Artie</p>
                  <p className="mt-1 text-sm text-[color:var(--hv-ink)]">Then we start with your business checklist — EIN, entity, PRO — and I will keep your facts on file for everything after. Ready?</p>
                </div>
              </div>
              <p className="mt-5 border-t border-[color:var(--hv-line)] pt-4 text-center text-xs text-[color:var(--hv-ink-soft)]">
                A short conversation, not a questionnaire.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 12. FAQ */}
      <section className="border-t border-[color:var(--hv-line)] py-20 sm:py-24">
        <div className="mx-auto grid max-w-[1120px] gap-10 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
          <div>
            <SectionIntro
              align="left"
              chip="FAQ"
              title="Questions,"
              accent="answered."
              body="Clear answers on ownership, pricing, and approvals."
            />
            <Link href="/support" className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:underline">
              Still curious? Contact support <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="space-y-3">
            {faqs.map((f) => (
              <details
                key={f.q}
                className="group rounded-[18px] border border-[color:var(--hv-line)] bg-[color:var(--hv-card)] px-5 py-4 open:shadow-ap"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg text-[color:var(--hv-ink)]">
                  {f.q}
                  <span className="shrink-0 text-brand transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-[color:var(--hv-ink-soft)]">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 13. Agent: sign up now */}
      <section className="px-2 sm:px-4">
        <div className="hv-glow relative mx-auto max-w-[1120px] overflow-hidden rounded-[32px] px-6 py-20 text-center sm:py-24">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Artie is your agent</p>
          <h2 className="mx-auto mt-4 max-w-3xl font-display text-4xl leading-[1.08] text-white sm:text-6xl">
            Every artist is an entrepreneur. <em className="italic">Grow into yours.</em>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
            Start free with your artist record and guided setup. Upgrade to All-Access ({allAccess}/mo), Pro ({pro}/mo), or Label ({label}/mo per artist) when you&apos;re ready.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/intake"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-brand px-7 text-sm font-semibold text-white transition-colors hover:bg-brand-deep"
            >
              Sign up now <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/services"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white/85 px-7 text-sm font-semibold text-[color:var(--hv-ink)] transition-colors hover:bg-white"
            >
              Browse the marketplace
            </Link>
          </div>
        </div>
      </section>

      <StickyConversionBar />
    </div>
  );
}

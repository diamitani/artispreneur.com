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
  ArrowUpRight,
  CheckCircle,
  Play,
  ShieldCheck,
} from "@phosphor-icons/react/dist/ssr";
import { ALL_ACCESS_PRICE_CENTS, LABEL_PRICE_CENTS, PRO_PRICE_CENTS } from "@/lib/products";
import { formatPrice } from "@/components/billing/format";
import { DIRECTORY_CATEGORY_CARDS, DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import { getSkills } from "@/lib/skills/catalog";
import { getFirstSessionJobs } from "@/lib/skills/first-session";
import { FirstMoveLink } from "@/components/first-session/FirstMoveLink";
import { getFlagshipSkills, getLabSkills } from "@/lib/skills/flagship";
import { getCourses } from "@/lib/content";
import { productTabData } from "@/lib/home-products";
import { SplitTry } from "@/components/marketing/home/SplitTry";
import { StartRunGrow } from "@/components/marketing/home/StartRunGrow";
import { ArtistReadinessChecklist } from "@/components/marketing/home/ArtistReadinessChecklist";
import { ProductTabs } from "@/components/marketing/home/ProductTabs";
import { StickyConversionBar } from "@/components/marketing/ConversionEngines";
import SkillShop, { type ShopSkill } from "@/components/skills/SkillShop";
import { SectionIntro } from "@/components/marketing/home/visuals";
import EpkExamples from "@/components/marketing/EpkExamples";
import YouTubeFacade from "@/components/marketing/YouTubeFacade";
import { pageMetadata } from "@/lib/seo/site";
import "@/components/marketing/home/home.css";

export const metadata = pageMetadata({
  title: "Artispreneur · Your Label Workspace and Agent",
  absoluteTitle: true,
  description:
    "Artispreneur is your label workspace and agent. Catalogue, contracts, splits, EPKs, directory and Academy in one place, with agents that draft and you approve. Free account to start.",
  path: "/",
});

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
  const firstJobs = getFirstSessionJobs();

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

  const productCards = [
    { icon: Compass, name: "Platform", body: "Your workspace on the web: Vault, playbooks, approvals and your artist record — the home base.", href: "/product" },
    { icon: Radio, name: "MCP", body: "Artispreneur inside ChatGPT and Claude. Connect once and run your playbooks from the AI you already use — free.", href: "/developers" },
    { icon: Robot, name: "Agent", body: "Artie and the specialist team help you plan, draft and prepare your next move for review.", href: "/agents" },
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
      a: "You stay in control of external actions. Available connections and approval steps depend on the workflow; review the details before sending or publishing.",
    },
    {
      q: "Can I start for free and cancel anytime?",
      a: `Yes. Creating your artist record, running the business registration wizard, and previewing playbooks costs $0. All-Access is ${allAccess}/mo and Pro is ${pro}/mo, billed through Stripe and cancelable anytime.`,
    },
  ];

  return (
    <div className="hv3 -mt-[58px] overflow-x-clip pb-6">
      {/* 1. The operating system: a real product-first landing, anchored in the supplied film. */}
      <section className="relative isolate overflow-hidden bg-[#f5f1e8] text-[#14110b]">
        <div className="mx-auto max-w-[1160px] px-5 pb-16 pt-[104px] sm:px-6 sm:pb-20 sm:pt-[128px] lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_.95fr] lg:gap-16">
            <div className="max-w-[680px]">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/artispreneur-logo.png" alt="Artispreneur logo" className="h-12 w-12 rounded-full object-contain" />
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Art means business</p>
              </div>
              <h1 className="mt-7 font-sans text-[2.8rem] font-medium leading-[.98] tracking-[-0.055em] sm:text-6xl lg:text-[5.1rem]">
                Your label workspace<br />and agent.
              </h1>
              <p className="mt-7 max-w-[590px] text-base leading-relaxed text-[#4a4238] sm:text-lg">
                Artispreneur runs the business side of your music so you can stay on the music. Catalogue, contracts, splits, press kits and setup in one workspace, with Artie and the agent team drafting the work and you approving every send.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href="/intake" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#14110b] px-7 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5">
                  Start free <ArrowRight className="h-4 w-4" />
                </Link>
                <a href="#epk" className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#14110b]/20 bg-white px-6 text-sm font-semibold text-[#14110b] transition-colors hover:border-brand">
                  Get your EPK · $19.99
                </a>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-5 gap-y-3 text-sm text-[#4a4238]">
                <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-brand" weight="fill" /> You approve every external action</span>
                <span className="inline-flex items-center gap-2"><CheckCircle className="h-4 w-4 text-brand" weight="fill" /> Free account, no card to start</span>
              </div>
            </div>
            <div className="overflow-hidden rounded-[28px] border border-[#14110b]/10 bg-[#14110b] shadow-2xl shadow-black/20">
              <video className="aspect-[4/3] w-full object-cover" autoPlay muted loop playsInline poster="/videos/hero-turntable-poster.jpg">
                <source src="/videos/hero-turntable.webm" type="video/webm" />
                <source src="/videos/hero-turntable.mp4" type="video/mp4" />
              </video>
              <div className="p-5 sm:p-6">
                <p className="text-[10px] font-bold tracking-[.16em] text-gold">ARTIE · MUSIC BUSINESS AGENT</p>
                <p className="mt-1 font-display text-2xl text-white">What are we moving forward?</p>
                <div className="mt-4 grid gap-2 text-sm text-white/70">
                  <p><span className="font-semibold text-gold">Release.</span> Build the plan, lock metadata, prepare the campaign.</p>
                  <p><span className="font-semibold text-gold">Rights.</span> Split sheets and agreements kept with the track.</p>
                  <p><span className="font-semibold text-gold">Career.</span> Business basics and a press-ready artist record.</p>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-14 grid gap-3 border-t border-[#14110b]/10 pt-6 sm:grid-cols-3">
            {[
              ["Your record", "One source of truth for your music business."],
              ["Agentic workflows", "A focused plan for the task in front of you."],
              ["Real deliverables", "Work you can review, save and take with you."],
            ].map(([title, body]) => (
              <div key={title} className="pr-4 sm:border-r sm:border-[#14110b]/10 last:border-0">
                <p className="font-display text-xl">{title}</p>
                <p className="mt-1 text-sm leading-5 text-[#4a4238]">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="film" className="scroll-mt-20 border-b border-[color:var(--hv-line)] bg-[#faf8f4] py-10 sm:py-14">
        <div className="mx-auto grid max-w-[1120px] items-center gap-8 px-4 sm:px-6 lg:grid-cols-[.7fr_1.3fr] lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">See the point of view</p>
            <h2 className="mt-3 font-display text-3xl leading-tight text-[color:var(--hv-ink)] sm:text-4xl">Art means business.</h2>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[color:var(--hv-ink-soft)]">A quick look at why independent artists deserve infrastructure built around ownership, not noise.</p>
          </div>
          <div className="overflow-hidden rounded-[22px] border border-[color:var(--hv-line)] bg-[#14110b] p-1.5 shadow-ap-xl">
            <YouTubeFacade videoId="ffrRcZY8GoQ" title="Artispreneur: Art Means Business." />
          </div>
        </div>
      </section>

      {/* EPK offer: demo video and real examples */}
      <section id="epk" className="scroll-mt-20 border-b border-[color:var(--hv-line)] bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_.8fr] lg:gap-16">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Electronic press kits</p>
              <h2 className="mt-3 font-display text-3xl leading-tight text-[color:var(--hv-ink)] sm:text-4xl">A press kit that books rooms.</h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[color:var(--hv-ink-soft)]">
                Chat with the EPK agent, approve the draft, and get a hosted page plus PDF you can send to promoters, press and playlists. One-sheet $19.99, full package $29, one time. Your Artispreneur account stays free.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a href="https://artistepks.com" target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white shadow-ap transition hover:bg-brand-deep">Build my EPK <ArrowRight className="h-4 w-4" /></a>
                <a href="#epk-examples" className="inline-flex h-11 items-center rounded-full border border-[color:var(--hv-line)] bg-white px-5 text-sm font-semibold text-[color:var(--hv-ink)] transition hover:border-brand">See real examples</a>
              </div>
              <ul className="mt-7 space-y-2 text-sm text-[color:var(--hv-ink-soft)]">
                <li className="flex gap-2"><CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand" weight="fill" /> Five kit types: general, booking, brand, media and sync</li>
                <li className="flex gap-2"><CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand" weight="fill" /> Hosted page, PDF and presentation exports</li>
                <li className="flex gap-2"><CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand" weight="fill" /> Built from your real catalogue and links, nothing invented</li>
              </ul>
            </div>
            <div className="mx-auto w-full max-w-[340px] overflow-hidden rounded-[28px] border border-[#14110b]/10 bg-[#14110b] shadow-ap-xl">
              <video className="aspect-[9/16] w-full object-cover" controls playsInline preload="none" poster="https://artistepks.com/epks/img/meriwether-epk-hero.jpg">
                <source src="https://artistepks.com/video/artistepks-demo-mobile.mp4" type="video/mp4" />
              </video>
              <p className="px-4 py-3 text-center text-xs font-semibold text-white/70">Watch the EPK agent build a kit</p>
            </div>
          </div>
          <div id="epk-examples" className="scroll-mt-24 pt-14">
            <SectionIntro
              chip="Examples"
              title="Real artists."
              accent="Real press kits."
              body="Meriwether, Luh Kel and Pat Dia. Photo galleries, discography with release dates, social stats and booking contact. Tap any card to read the full EPK."
            />
            <EpkExamples />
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

      <StartRunGrow />

      <section className="border-t border-[color:var(--hv-line)] bg-[#fbfaf7] py-16 sm:py-20">
        <div className="mx-auto grid max-w-[1120px] items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.05fr_.95fr] lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Artist profiles</p>
            <h2 className="mt-3 font-display text-3xl text-[color:var(--hv-ink)] sm:text-4xl">One page for the work you want people to find.</h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[color:var(--hv-ink-soft)]">A public home for your sound, identity, press kit and booking path. Browse the community, then claim your listing or create one when you are ready.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/artists" className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white shadow-ap transition hover:bg-brand-deep">Browse artist profiles <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/intake" className="inline-flex h-11 items-center rounded-full border border-[color:var(--hv-line)] bg-white px-5 text-sm font-semibold text-[color:var(--hv-ink)] transition hover:border-brand">Claim or create yours</Link>
            </div>
          </div>
          <div className="overflow-hidden rounded-[24px] border border-line bg-white shadow-ap-xl">
            <div className="relative h-28 bg-gradient-to-br from-brand-deep via-brand to-gold">
              <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(circle_at_15%_20%,white_0,transparent_30%),radial-gradient(circle_at_85%_75%,white_0,transparent_25%)]" />
              <span className="absolute bottom-3 right-4 rounded-full bg-black/20 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur">Public artist page</span>
            </div>
            <div className="relative p-5">
              <div className="-mt-12 grid h-20 w-20 place-items-center rounded-2xl border-4 border-white bg-[#f3ede2] shadow-ap"><IdentificationCard className="h-9 w-9 text-brand" weight="duotone" /></div>
              <p className="mt-4 font-display text-2xl font-bold text-ink">Your public artist profile</p>
              <p className="mt-1 text-sm text-ink-soft">A clear home for the work, links, and contact path you choose to publish.</p>
              <div className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center text-xs font-semibold text-ink-soft"><span>Music</span><span>About</span><span>Booking</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* A distinct buying path for the people responsible for more than one career. */}
      <section className="border-y border-[color:var(--hv-line)] bg-[#f8f6f2] py-20 sm:py-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[.92fr_1.08fr] lg:gap-16">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">For teams behind the artist</p>
              <h2 className="mt-3 max-w-lg font-display text-4xl leading-[1.05] text-[color:var(--hv-ink)] sm:text-5xl">One standard of care,<br /><em>across every artist.</em></h2>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-[color:var(--hv-ink-soft)]">Managers and labels get a clearer operating rhythm: individual artist records, repeatable workflows and a place for every deliverable to live — without asking artists to give up control.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/for-managers" className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-deep">For managers <ArrowRight className="h-4 w-4" /></Link>
                <Link href="/label" className="inline-flex h-11 items-center gap-2 rounded-full border border-[color:var(--hv-line)] bg-white px-6 text-sm font-semibold text-[color:var(--hv-ink)] transition-colors hover:bg-[#f4f2ee]">For labels <ArrowRight className="h-4 w-4" /></Link>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <article className="ap-team-card rounded-[24px] p-6 sm:p-7">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand text-white"><ChatCircleText className="h-5 w-5" weight="duotone" /></span>
                <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-brand">Manager mode</p>
                <h3 className="mt-2 font-display text-2xl text-[color:var(--hv-ink)]">Run the next move, not the chase.</h3>
                <p className="mt-3 text-sm leading-relaxed text-[color:var(--hv-ink-soft)]">Keep releases, outreach, readiness and shared documents organized around the artists you represent.</p>
                <Link href="/for-managers" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-brand hover:underline">Explore manager workflows <ArrowRight className="h-4 w-4" /></Link>
              </article>
              <article className="ap-team-card ap-team-card-dark rounded-[24px] p-6 sm:p-7">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gold text-[#251d08]"><Disc className="h-5 w-5" weight="duotone" /></span>
                <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-gold">Label mode</p>
                <h3 className="mt-2 font-display text-2xl text-white">Build a roster operation that holds up.</h3>
                <p className="mt-3 text-sm leading-relaxed text-white/62">Create an organized foundation for catalog, documentation and artist services as your roster grows.</p>
                <Link href="/label" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-gold hover:underline">Explore label tools <ArrowRight className="h-4 w-4" /></Link>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Back office: the workspace and the agent */}
      <section className="py-20 sm:py-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <SectionIntro
            chip="Your label workspace & agent"
            title="A label's back office,"
            accent="as software you own."
            body="A label gives an artist catalogue admin, legal and finance support. Artispreneur gives you that back office as software, run with an agent's help."
          />
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            <div className="ap-card p-8">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">The workspace</p>
              <h3 className="mt-2 font-display text-2xl text-[color:var(--hv-ink)]">Your Vault</h3>
              <p className="mt-2 text-sm text-[color:var(--hv-ink-soft)]">One home for what a label would file for you, organized around your music.</p>
              <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm text-[color:var(--hv-ink)]">
                <li>Your catalogue, tracks and metadata in one place</li>
                <li>Contracts and split sheets kept with your catalogue</li>
                <li>Business setup and your EPK saved to the same Vault</li>
              </ul>
              <Link href="/product" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-brand hover:underline">See the workspace <ArrowRight className="h-4 w-4" /></Link>
            </div>
            <div className="ap-card p-8">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">The agent</p>
              <h3 className="mt-2 font-display text-2xl text-[color:var(--hv-ink)]">Artie</h3>
              <p className="mt-2 text-sm text-[color:var(--hv-ink-soft)]">Ask in plain English. Artie does the legwork and shows its work before anything goes out.</p>
              <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm text-[color:var(--hv-ink)]">
                <li>Reads a contract and explains it in plain English</li>
                <li>Drafts split sheets and agreements from your terms</li>
                <li>Flags missing track metadata</li>
                <li>You review before anything is sent or published</li>
              </ul>
              <Link href="/agents" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-brand hover:underline">Meet Artie <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>
        </div>
      </section>

      <ArtistReadinessChecklist />

      <section aria-labelledby="first-move-heading" className="border-t border-[color:var(--hv-line)] bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Start with a real goal</p>
              <h2 id="first-move-heading" className="mt-3 font-display text-3xl text-ink sm:text-4xl">What do you want to get done?</h2>
              <p className="mt-3 text-base leading-relaxed text-ink-soft">Choose a starting point and work with your AI team on a result you can review and save.</p>
            </div>
            <Link href="/first-session" className="inline-flex items-center gap-2 text-sm font-semibold text-brand hover:underline">Explore your first move <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {firstJobs.map((job, index) => (
              <FirstMoveLink key={job.id} href={job.href} job={job.id} source="home" className="group flex h-full flex-col rounded-2xl border border-line bg-muted/40 p-6 transition hover:border-brand/50 hover:bg-white hover:shadow-ap">
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand">0{index + 1} · {job.id}</span>
                <h3 className="mt-4 font-display text-2xl text-ink">{job.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-6 text-ink-soft">{job.blurb}</p>
                <p className="mt-4 text-xs leading-5 text-ink-soft">{job.artifact}</p>
                <span className="mt-6 inline-flex items-center gap-2 border-t border-line pt-4 text-sm font-semibold text-brand">Get started <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
              </FirstMoveLink>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Products: EPK / Contracts / Catalogue / Business registration / PRO / Finance, as tabs with examples */}
      <section id="pricing" className="scroll-mt-24 py-20 sm:py-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <SectionIntro
            chip="Products"
            title="The work of your business,"
            accent="done with you."
            body="Press kits, contracts, your catalog, business and PRO registration, and your royalties. Each one is a real deliverable Artie builds with you and saves to your Vault."
          />
          <ProductTabs tabs={productTabData()} />
          <p className="mt-6 text-center text-sm text-[color:var(--hv-ink-soft)]">
            Free to start. All-Access ({allAccess}/mo) unlocks your whole agent team and Pro ({pro}/mo) adds 20x capacity. Label seats ({label}/mo per artist) are planned, not available to buy yet —{" "}
            <Link href="/solutions#enterprise" className="font-semibold text-brand hover:underline">
              join the enterprise list
            </Link>
            .
          </p>
        </div>
      </section>



      {/* 5. How it works + split sheet try-it */}
      <section className="border-t border-[color:var(--hv-line)] py-20 sm:py-24">
        <div className="mx-auto grid max-w-[1120px] items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">How it works</p>
            <h2 className="mt-3 font-display text-3xl text-[color:var(--hv-ink)] sm:text-4xl">Agree on splits while everyone is still friends.</h2>
            <ol className="mt-6 space-y-4 text-[color:var(--hv-ink)]">
              <li><span className="font-bold text-brand">1. Add your music.</span> Upload tracks and Artispreneur captures the details that matter.</li>
              <li><span className="font-bold text-brand">2. Lock the paperwork.</span> Split sheets and plain-English contract reads, before you sign.</li>
              <li><span className="font-bold text-brand">3. Get set up to get paid.</span> EIN, LLC steps, PRO registration and a press kit, in the same place.</li>
            </ol>
            <Link href="/split-sheets" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-brand hover:underline">Send a split sheet <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <SplitTry />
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
            title={DIRECTORY_TOTAL_LABEL + " industry contacts,"}
            accent="searchable in one place."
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

      {/* Pricing */}
      <section className="border-t border-[color:var(--hv-line)] bg-[#fbfaf7] py-20 sm:py-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <SectionIntro
            chip="Pricing"
            title="Start free."
            accent="Upgrade when it pays."
            body="Free account first. All-Access unlocks your whole agent team, Pro adds capacity, and Label seats are waitlist gated while we onboard teams by hand."
          />
          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {[
              { name: "Free", price: "$0", note: "forever", body: "Artist record, business setup checklist, directory access signed in, and your first playbooks.", cta: "Start free", href: "/intake" },
              { name: "All-Access", price: allAccess, note: "per month", body: "Your whole agent team, catalogue, contracts, splits and Academy, with approvals on every send.", cta: "Go All-Access", href: "/pricing" },
              { name: "Pro", price: pro, note: "per month", body: "Everything in All-Access with 20x capacity for heavy catalogue and roster work.", cta: "Go Pro", href: "/pricing" },
              { name: "Label", price: label, note: "per seat, monthly", body: "Roster workspaces for managers and labels. Waitlist gated, onboarded by hand.", cta: "Join the waitlist", href: "/solutions#enterprise" },
            ].map((tier) => (
              <article key={tier.name} className="flex flex-col rounded-[24px] border border-[color:var(--hv-line)] bg-white p-7 transition-transform hover:-translate-y-1 hover:shadow-ap-xl">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">{tier.name}</p>
                <p className="mt-4 font-display text-4xl text-[color:var(--hv-ink)]">{tier.price}<span className="ml-1 text-sm font-normal text-[color:var(--hv-ink-soft)]">{tier.note}</span></p>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-[color:var(--hv-ink-soft)]">{tier.body}</p>
                <Link href={tier.href} className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#14110b] px-5 text-sm font-semibold text-white transition hover:bg-brand">{tier.cta} <ArrowRight className="h-4 w-4" /></Link>
              </article>
            ))}
          </div>
          <p className="mt-6 text-center text-sm text-[color:var(--hv-ink-soft)]">EPKs are one time: $19.99 one-sheet, $29 full package at <a href="https://artistepks.com" target="_blank" rel="noreferrer" className="font-semibold text-brand hover:underline">artistepks.com</a>.</p>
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

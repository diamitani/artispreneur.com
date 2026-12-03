import type { CSSProperties } from "react";
import { DM_Sans } from "next/font/google";
import Image from "next/image";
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
  VinylRecord,
} from "@phosphor-icons/react/dist/ssr";
import { ALL_ACCESS_PRICE_CENTS, LABEL_PRICE_CENTS, PRO_PRICE_CENTS } from "@/lib/products";
import { formatPrice } from "@/components/billing/format";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import { getSkills, getSkill } from "@/lib/skills/catalog";
import { getFlagshipSkills, getLabSkills } from "@/lib/skills/flagship";
import { HeroCommandConsole } from "@/components/marketing/HeroCommandConsole";
import { StickyConversionBar } from "@/components/marketing/ConversionEngines";
import SkillShop, { type ShopSkill } from "@/components/skills/SkillShop";
import { SkillIconTile } from "@/components/skills/SkillIcon";
import { SectionIntro, HeroFan } from "@/components/marketing/home/visuals";
import EpkExamples from "@/components/marketing/EpkExamples";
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

  const coreProducts = [
    {
      name: "Start your business",
      pitch: "Make it official — tax ID, entity, banking, your songs registered.",
      includes: ["EIN registration ($0 federal)", "LLC and business bank steps", "PRO registration (ASCAP, BMI, SESAC)"],
      href: "/services/get-ein",
      cta: "Start your business",
      skill: getSkill("get-ein")!,
    },
    {
      name: "Run your business",
      pitch: "Look like the pro you are — press kit, brand, bios.",
      includes: ["An EPK built for the person reading it", "Brand logo and guidelines", "Bios in every length"],
      href: "/services/create-an-epk",
      cta: "Build your brand",
      skill: getSkill("create-an-epk")!,
    },
    {
      name: "Grow your business",
      pitch: "Get heard — playlists, venues and press, tracked in one place.",
      includes: ["Real curators from the live directory", "Pitches written per curator", "Follow-ups and submissions tracked"],
      href: "/services/add-music-to-collaborative-playlist",
      cta: "Grow your audience",
      skill: getSkill("add-music-to-collaborative-playlist")!,
    },
  ];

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
      {/* 1. Hero: cinematic music-heritage montage behind the headline */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0" aria-hidden="true">
          <Image
            src="/hero-montage.webp"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#14110b]/90 via-[#14110b]/55 to-[#14110b]/85" />
        </div>

        <div className="relative mx-auto max-w-[1120px] px-4 pb-16 pt-[102px] sm:px-6 sm:pt-[118px] lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <Link
              href="/services"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white/90 backdrop-blur-sm transition-colors hover:bg-white/20"
            >
              <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">New</span>
              Artist development &amp; {skillCount} music business playbooks
              <ArrowRight className="h-3.5 w-3.5 text-gold" />
            </Link>

            <h1 className="mt-6 font-display text-[2.75rem] font-medium leading-[1.04] tracking-[-0.02em] text-white sm:text-6xl lg:text-[5rem]">
              Art means business.{" "}
              <em className="font-display italic text-gold">Build yours.</em>
            </h1>

            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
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
                href="/#hero-artie-input"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-7 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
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

      {/* 1b. Brand film: the artist-journey commercial, directly under the hero */}
      <section className="py-16 sm:py-20" aria-labelledby="brand-film-heading">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <SectionIntro
            chip="Watch the film"
            title="The artist journey,"
            accent="start to business."
            body="Late nights, big dreams, one song on repeat. Here is what it looks like when the business side finally keeps up with the music."
          />
          <div className="hv-reveal mx-auto mt-10 max-w-4xl overflow-hidden rounded-[24px] border border-[color:var(--hv-line)] bg-[#14110b] shadow-ap-xl">
            <video
              className="aspect-video w-full"
              controls
              playsInline
              preload="none"
              poster="/videos/artist-journey-poster.jpg"
              aria-label="Artispreneur artist journey commercial"
            >
              <source src="/videos/artist-journey-commercial.mp4" type="video/mp4" />
              Your browser doesn&rsquo;t support video playback.
            </video>
          </div>
        </div>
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

      {/* 3. Three benefits: Start / Run / Grow */}
      <section id="pricing" className="scroll-mt-24 py-20 sm:py-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <SectionIntro
            chip="Start here"
            title="Start. Run."
            accent="Grow."
            body="Every artist business in three moves: make it official, look the part, get heard. Each one is a real deliverable Artie builds with you and saves to your Vault — free to run as a member."
          />
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {coreProducts.map((p) => (
              <Link
                key={p.name}
                href={p.href}
                className="hv-reveal group flex flex-col rounded-[24px] border border-[color:var(--hv-line)] bg-[color:var(--hv-card)] p-7 transition-transform hover:-translate-y-1 hover:shadow-ap-xl"
              >
                <div className="flex items-start justify-between gap-2">
                  <SkillIconTile icon={p.skill.icon} category={p.skill.category} />
                  <span className="rounded-full bg-muted px-2.5 py-1 text-sm font-bold tabular-nums text-ink">{p.skill.price}</span>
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

      {/* 3b. Example EPKs */}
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

      {/* 4. Skills marketplace */}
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

      {/* 5. Simple signup + conversational onboarding */}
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

      {/* 6. FAQ */}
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

      {/* 7. Closing CTA */}
      <section className="px-2 sm:px-4">
        <div className="hv-glow relative mx-auto max-w-[1120px] overflow-hidden rounded-[32px] px-6 py-20 text-center sm:py-24">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">We help artists become entrepreneurs</p>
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
              Start free <ArrowRight className="h-4 w-4" />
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

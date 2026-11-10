import Link from "next/link";
import {
  AddressBook,
  ArrowRight,
  FileText,
  FolderOpen,
  GraduationCap,
  IdentificationCard,
  ListChecks,
  MusicNotes,
  Newspaper,
  PaperPlaneTilt,
  Robot,
  ShareNetwork,
  Wrench,
} from "@phosphor-icons/react/dist/ssr";
import { HERO_HEADLINE, TAGLINE } from "@/lib/content";
import { ALL_ACCESS_PRICE_CENTS } from "@/lib/products";
import { formatPrice } from "@/components/billing/format";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import { getSkills } from "@/lib/skills/catalog";
import { DEFAULT_STORAGE_LIMITS, formatBytes } from "@/lib/catana/storage";
import { Eyebrow } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/button";
import { GetOfficialCta } from "@/components/official/GetOfficialCta";
import { ContractsSection } from "@/components/marketing/ContractsSection";
import { ToolsShowcase } from "@/components/marketing/ToolsShowcase";
import { AcademySpotlightSection } from "@/components/marketing/AcademySpotlightSection";
import { VsChatGptMatrix } from "@/components/marketing/VsChatGptMatrix";
import { TryArtie } from "@/components/marketing/TryArtie";
import { EntitySchema } from "@/components/content/blocks";
import { HeroIntegrations, IntegrationsSection } from "@/components/marketing/IntegrationsStrip";

/**
 * Marketing homepage — Design System v2 ("Laurel") + IA v2 ("Artist Record").
 * Written for independent artists who may be new to business software:
 * plain words, no SaaS/AI jargon up front, show the product instead of naming it.
 * Hero → trust strip → what it is → how it works → everything in one place →
 * music contracts → "AI that works for you" → pricing → closing CTA.
 * Every number on this page comes from code or founder-stated facts.
 */

const TRUST = [
  { icon: FileText, title: "Music Contracts", body: "Split sheets, agreements and licenses", href: "/#contracts" },
  { icon: Newspaper, title: "Music Press Kits", body: "Bio, photos and links in one page" },
  { icon: PaperPlaneTilt, title: "Music Outreach", body: "Pitches to venues, press and playlists" },
  { icon: GraduationCap, title: "Business Education", body: "Short lessons in plain English" },
];

const LOOP = [
  { n: "01", icon: IdentificationCard, title: "Tell us about your music", body: "Answer a few quick questions: who you are, what you’ve released, what you want next. This becomes your artist profile." },
  { n: "01", icon: IdentificationCard, title: "Tell us about your music", body: "Answer 3 quick questions to see your plan preview, then a few more to finish your artist profile: who you are, what you’ve released, what you want next." },
  { n: "02", icon: ListChecks, title: "Get your to-do list", body: "We put the next steps in order: register your songs, make a press kit, set up your business. No guessing what comes first." },
  { n: "03", icon: Robot, title: "Get help doing it", body: "Pick a task. Your assistant writes the first draft using your info. You read it, change it, and approve it." },
  { n: "04", icon: ShareNetwork, title: "Keep it all in one place", body: "Save your outputs in your workspace. Download HTML or use browser Save as PDF when available. Review older outputs after changing your source facts." },
];

export default function MarketingHome() {
  const skillCount = getSkills().length;
  const allAccess = formatPrice(ALL_ACCESS_PRICE_CENTS);
  const freeStorage = formatBytes(DEFAULT_STORAGE_LIMITS.free);

  return (
    <>
      <EntitySchema />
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
              Artispreneur is the premium workspace for independent artists, producers and songwriters: contracts that fill in for you, press kits ready to send, industry contacts on tap, and an AI team that writes the first draft. You review and approve.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <ButtonLink href="/intake" size="lg">
                Start free — get your artist plan <ArrowRight className="h-4 w-4" />
              </ButtonLink>
              <Link href="#try" className="text-sm font-semibold text-brand hover:underline">
                Or try the assistant first, no signup
              </Link>
            </div>
            <p className="mt-4 text-sm text-ink-faint">
              Answer a few quick questions and get a step-by-step to-do list for your music career. Free. No card needed.
              Free, no credit card. Includes 20 free assistant messages a day, and a step-by-step plan built from 3 quick questions.
            </p>
            <HeroIntegrations />
          </div>

          {/* Product composition: the real to-do list every new artist gets (no invented artist, numbers or stats) */}
          <div className="relative">
            <div className="ap-stage rounded-[24px] p-4 shadow-ap-xl sm:p-6">
              <div className="rounded-2xl bg-card p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">Your home base</p>
                <p className="mt-1 font-display text-2xl font-bold text-ink">Your career, step by step</p>
                <p className="text-sm text-ink-soft">Built from your answers. Always shows what to do next.</p>
                <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">Up next for you</p>
                <div className="mt-2 space-y-2">
                  {[
                    "Make your press kit for booking shows",
                    "Register your songs so you get paid",
                    "Write a split sheet for a new song",
                  ].map((t, i) => (
                    <div key={t} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5">
                      <span className="grid h-7 w-7 place-items-center rounded-full bg-ink font-display text-xs font-bold text-gold">{i + 1}</span>
                      <span className="flex-1 text-sm font-semibold text-ink">{t}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-3">
                {["Press kit", "Split sheets", "Contacts"].map((k) => (
                  <div key={k} className="rounded-xl border border-[rgba(255,255,255,0.12)] bg-[rgba(255,255,255,0.06)] p-3 text-center text-sm font-semibold text-white">
                    {k}
                  </div>
                ))}
              </div>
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

      {/* ───────────────────────── Trust strip ───────────────────────── */}
      <section className="border-y border-line bg-card">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <p className="text-center font-display text-2xl font-bold text-ink sm:text-3xl">
            Everything an independent artist needs to run the business side
          </p>
          <ul className="mt-8 grid grid-cols-2 gap-6 md:grid-cols-4">
            {TRUST.map((t) => (
              <li key={t.title} className="text-center">
                {t.href ? (
                  <Link href={t.href} className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                    <t.icon className="mx-auto h-7 w-7 text-brand" aria-hidden="true" />
                    <span className="mt-3 block font-display text-lg font-bold text-ink group-hover:text-brand">{t.title}</span>
                    <span className="mt-1 block text-sm text-ink-soft">{t.body}</span>
                  </Link>
                ) : (
                  <>
                    <t.icon className="mx-auto h-7 w-7 text-brand" aria-hidden="true" />
                    <span className="mt-3 block font-display text-lg font-bold text-ink">{t.title}</span>
                    <span className="mt-1 block text-sm text-ink-soft">{t.body}</span>
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ───────────────────────── Integrations (Claude live; others in review) ───────────────────────── */}
      <IntegrationsSection />

      {/* ───────────────────────── What is Artispreneur ───────────────────────── */}
      <section>
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
          <div className="max-w-2xl">
            <Eyebrow>What is Artispreneur?</Eyebrow>
            <h2 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
              Right now, your music business is scattered.
            </h2>
            <p className="mt-4 text-lg text-ink-soft">
              A contract in your email. A bio in your notes app. Contacts buried in your DMs. Artispreneur puts it all in
              one place, so you always know what’s done, what’s next, and where to find it.
            </p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            <div className="ap-card p-7">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">Without it</p>
              <ul className="mt-4 space-y-2.5 text-ink-soft">
                <li>Not sure if your songs are registered to get paid</li>
                <li>Rewriting your bio every time someone asks for it</li>
                <li>Searching old emails for that one agreement</li>
                <li>Googling who to pitch, then losing the list</li>
              </ul>
            </div>
            <div className="ap-stage rounded-ap p-7 text-white">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold">With Artispreneur</p>
              <ul className="mt-4 space-y-2.5 text-[#e9e4da]">
                <li>A clear to-do list that tells you what to do next</li>
                <li>One bio and one press kit, ready to send in seconds</li>
                <li>Every contract and file saved and easy to find</li>
                <li>A searchable list of {DIRECTORY_TOTAL_LABEL} industry contacts</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────────────────── How it works ───────────────────────── */}
      <section id="how" className="ap-paper scroll-mt-20 border-y border-line">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="max-w-2xl">
            <Eyebrow>How it works</Eyebrow>
            <h2 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
              Four steps. About as hard as filling out a form.
            </h2>
            <p className="mt-4 text-lg text-ink-soft">
              You tell us about your music once. After that, every tool already knows your story, so you never start from
              a blank page.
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

      {/* ───────────────────────── Get Official (EIN → LLC → bank → PRO → claim tracks) ───────────────────────── */}
      <GetOfficialCta from="home" className="border-t-0" />

      {/* ───────────────────────── Everything in one place (bento) ───────────────────────── */}
      <section>
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="max-w-2xl">
            <Eyebrow>Everything in one place</Eyebrow>
            <h2 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
              Your home base for the business side of music.
            </h2>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-6">
            <article className="ap-card p-7 md:col-span-4">
              <IdentificationCard className="h-7 w-7 text-brand" />
              <h3 className="mt-4 font-display text-2xl font-bold text-ink">Your artist profile</h3>
              <p className="mt-2 max-w-md text-ink-soft">
                Your story, your goals, your songs and who owns what. Everything else on the site starts from here, so you
                only type it once.
              </p>
              <div className="mt-6 grid gap-2 sm:grid-cols-3">
                {["Bio & goals", "Songs & splits", "Private notes & files"].map((x) => (
                  <div key={x} className="rounded-xl border border-line bg-muted px-3 py-2.5 text-sm font-semibold text-ink">{x}</div>
                ))}
              </div>
            </article>
            <article className="ap-card p-7 md:col-span-2">
              <FolderOpen className="h-7 w-7 text-brand" />
              <h3 className="mt-4 font-display text-2xl font-bold text-ink">Your files</h3>
              <p className="mt-2 text-ink-soft">Every bio, contract, pitch and press kit you make, saved, dated and easy to find.</p>
            </article>
            <article className="ap-card p-7 md:col-span-6">
              <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-center">
                <div>
                  <MusicNotes className="h-7 w-7 text-brand" />
                  <h3 className="mt-4 font-display text-2xl font-bold text-ink">Catana — your music catalogue</h3>
                  <p className="mt-2 max-w-xl text-ink-soft">
                    Upload your finished songs and keep every detail in one place: title, tempo, key, ISRC and who owns
                    what. Or paste a YouTube or SoundCloud link and we fill in the basics for you.
                  </p>
                  <Link href="/intake" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
                    Start your catalogue <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {[
                    "Upload WAV, MP3 or FLAC",
                    "Split sheets that add up to 100%",
                    "Export to a spreadsheet",
                    `${freeStorage} of storage, free`,
                  ].map((x) => (
                    <div key={x} className="rounded-xl border border-line bg-muted px-3 py-2.5 text-sm font-semibold text-ink">{x}</div>
                  ))}
                </div>
              </div>
            </article>
            <article className="ap-stage rounded-ap p-7 text-white md:col-span-4">
              <Robot className="h-7 w-7 text-gold" />
              <h3 className="mt-4 font-display text-2xl font-bold">Your assistant</h3>
              <p className="mt-2 max-w-md text-[#e9e4da]">
                Ask for a bio, a split sheet or a pitch email and get a first draft in minutes. Think of it as a helper for
                the boring stuff, so you have more time for the music.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {["Writes the first draft", "You edit and approve", "Nothing goes out without you"].map((k) => (
                  <span key={k} className="rounded-full border border-[rgba(255,255,255,0.18)] px-3 py-1 text-xs font-semibold text-[#f3efe6]">
                    {k}
                  </span>
                ))}
              </div>
            </article>
            <article className="ap-card p-7 md:col-span-2">
              <Wrench className="h-7 w-7 text-brand" />
              <h3 className="mt-4 font-display text-2xl font-bold text-ink">Tools</h3>
              <p className="mt-2 text-ink-soft">
                {skillCount} ready-made tools for jobs like press kits, bios and contracts. Pick one and get it done.
              </p>
              <Link href="/services" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
                See the tools <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </article>
            <article className="ap-card p-7 md:col-span-3">
              <GraduationCap className="h-7 w-7 text-brand" />
              <h3 className="mt-4 font-display text-2xl font-bold text-ink">Academy</h3>
              <p className="mt-2 text-ink-soft">
                Not sure what a split sheet is, or how royalties work? Short lessons explain it in plain English, right
                when you need it.
              </p>
              <Link href="/academy" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
                Start learning <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </article>
            <article className="ap-card p-7 md:col-span-3">
              <AddressBook className="h-7 w-7 text-brand" />
              <h3 className="mt-4 font-display text-2xl font-bold text-ink">Contacts</h3>
              <p className="mt-2 text-ink-soft">
                Find venues, labels, publishers, playlists and press. A directory of {DIRECTORY_TOTAL_LABEL} industry
                contacts you can search.
              </p>
              <Link href="/directory" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
                Search the directory <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </article>
          </div>
        </div>
      </section>

      {/* ───────────────────────── The Artist Shop — tools grid ───────────────────────── */}
      <ToolsShowcase />

      {/* ───────────────────────── Music contracts ───────────────────────── */}
      <ContractsSection />

      {/* ───────────────────────── Academy & PRO course ───────────────────────── */}
      <AcademySpotlightSection />

      {/* ───────────────────────── AI that works for you ───────────────────────── */}
      <section className="ap-paper border-y border-line">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="max-w-2xl">
            <Eyebrow>Not sure about AI? Fair.</Eyebrow>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
              It helps you do the work. It doesn’t do your job.
            </h2>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              { t: "You’re the artist", b: "The music, the sound and the decisions are yours. The assistant only handles the paperwork around them." },
              { t: "You approve everything", b: "It writes a draft from your own info. You read it, change what you want, and decide what gets sent." },
              { t: "Real lessons, real people", b: "Pair it with the Academy and human services when you want a person to look at something." },
            ].map((x) => (
              <div key={x.t} className="ap-card p-6">
                <h3 className="font-display text-xl font-bold text-ink">{x.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{x.b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────────────────── Vs ChatGPT Matrix ───────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6 lg:pt-24">
        <VsChatGptMatrix />
      </section>

      {/* ───────────────────────── Pricing ───────────────────────── */}
      <section>
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="mx-auto max-w-2xl text-center">
            <Eyebrow>Pricing</Eyebrow>
            <h2 className="mt-3 font-display text-4xl font-bold text-ink sm:text-5xl">Start free. Upgrade when you’re ready.</h2>
          </div>
          <div className="mt-12 grid gap-4 lg:grid-cols-3">
            {[
              { name: "Free", price: "$0", per: "forever", body: "Your artist profile, the step-by-step business setup guide, Directory contacts and CSV, Academy previews, and 20 assistant messages a day on free models. Unlimited assistant chats when you add your own free AI key.", cta: "Start free", href: "/intake", featured: false },
              { name: "All-Access", price: allAccess, per: "per month, billed monthly", body: "All seven assistants, 5× more assistant use, contact list downloads and the full Academy.", cta: "Get All-Access", href: "/pricing", featured: true },
              { name: "Label", price: "$25/seat/mo", per: "per seat, waitlist only", body: "Multi-artist context, team roles and roster analytics are planned. Current label prompts prepare drafts for a single operator.", cta: "View workflow", href: "/for-managers", featured: false },
            ].map((p) => (
              <div key={p.name} className={p.featured ? "ap-stage relative rounded-ap p-7 text-white shadow-ap-xl" : "ap-card p-7"}>
                {p.featured && <span className="absolute -top-3 left-7 rounded-full bg-gold px-3 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-ink">Recommended</span>}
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
            Free includes 20 assistant messages a day. Paid plans show any extra usage itemized before you are charged. <Link href="/pricing" className="font-semibold text-brand hover:underline">See full pricing</Link>
          </p>
        </div>
      </section>

      {/* ───────────────────────── Closing CTA ───────────────────────── */}
      <section className="ap-stage">
        <div className="mx-auto flex max-w-4xl flex-col items-center px-4 py-20 text-center sm:px-6 lg:py-24">
          <p className="font-display text-2xl italic text-gold">{TAGLINE}</p>
          <h2 className="mt-4 font-display text-4xl font-bold leading-tight text-white sm:text-5xl">
            Your music deserves a business behind it.
          </h2>
          <p className="mt-4 max-w-xl text-lg text-[#e9e4da]">
            Answer a few quick questions. Get a step-by-step plan and finish your first task today.
            Answer 3 quick questions. Get a step-by-step plan and finish your first task today.
          </p>
          <div className="mt-8 flex flex-col items-center gap-4">
            <ButtonLink href="/intake" size="lg" variant="gold">
              Start free — get your artist plan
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

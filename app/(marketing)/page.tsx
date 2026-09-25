import Link from "next/link";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { EpkShowcase } from "@/components/marketing/EpkShowcase";
import ConsoleDemo from "@/components/marketing/ConsoleDemo";
import {
  HERO_HEADLINE,
  HERO_SUBHEAD,
  FLYWHEEL_LINE,
  TAGLINE,
  PROMO_VIDEO_ID,
  getCourses,
  getCourse,
} from "@/lib/content";

const SHIPS_TO = [
  { name: "Google Slides", color: "#f4b400" },
  { name: "Google Docs", color: "#4285f4" },
  { name: "Canva", color: "#00c4cc" },
  { name: "PowerPoint", color: "#c43e1c" },
  { name: "MP4 video", color: "#c0272d" },
  { name: "Gmail", color: "#c0392b" },
  { name: "Spotify", color: "#1db954" },
  { name: "YouTube", color: "#ff0000" },
  { name: "Instagram", color: "#c13584" },
  { name: "TikTok", color: "#111111" },
  { name: "Notion", color: "#000000" },
];

const PATHS = [
  {
    title: "Academy",
    href: "/academy",
    blurb:
      "Courses that teach the game — video up top, checklist below. Business, publishing, marketing, legal: the stuff labels never teach.",
    cta: "Start learning",
  },
  {
    title: "Directory",
    href: "/directory",
    blurb:
      "The industry Rolodex: venues, studios, curators, press. Search it like a data platform, save who matters, reach out directly.",
    cta: "Search the directory",
  },
  {
    title: "Services",
    href: "/services",
    blurb:
      "Label-style artist development, AI-powered and on demand. The busywork done with you — EPKs, bios, releases, royalties.",
    cta: "Browse services",
  },
];

export default function MarketingHome() {
  const courseCount = getCourses().length;
  const heroCourse = getCourse("how-to-register-with-a-p-r-o");

  return (
    <>
      {/* Hero */}
      <section className="border-b border-line">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
                {TAGLINE}
              </p>
              <h1 className="mt-4 font-display text-5xl font-bold leading-[1.05] text-ink sm:text-6xl">
                {HERO_HEADLINE}
              </h1>
              <p className="mt-6 max-w-xl text-xl leading-relaxed text-ink-soft">
                {HERO_SUBHEAD}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/academy"
                  className="rounded-ap bg-brand px-6 py-3 font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
                >
                  Start learning free
                </Link>
                <Link
                  href="/free"
                  className="rounded-ap border border-brand px-6 py-3 font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
                >
                  Get the free business package
                </Link>
              </div>
              <a
                href="#console"
                className="mt-5 inline-block text-sm font-semibold text-ink-soft transition hover:text-brand"
              >
                See the agent console at work ↓
              </a>
            </div>
            {heroCourse?.youtube_id && (
              <div>
                <div className="overflow-hidden rounded-ap border border-line bg-card shadow-ap">
                  <div className="relative aspect-video w-full bg-ink">
                    <iframe
                      className="absolute inset-0 h-full w-full"
                      src={`https://www.youtube.com/embed/${heroCourse.youtube_id}`}
                      title={`${heroCourse.title} — Artispreneur Academy preview`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  </div>
                  <div className="p-5">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
                      From the Academy · watch a real lesson
                    </p>
                    <h2 className="mt-2 font-display text-xl font-bold text-ink">
                      {heroCourse.title}
                    </h2>
                    <p className="mt-1 text-sm text-ink-faint">
                      {heroCourse.module_count} lessons · {heroCourse.level} ·
                      free preview
                    </p>
                    <Link
                      href={`/academy/${heroCourse.slug}`}
                      className="mt-3 inline-block font-semibold text-brand hover:underline"
                    >
                      Watch the full course →
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Agent console — the product, shown working */}
      <section id="console" className="scroll-mt-20 border-b border-line bg-muted/60">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
          <SectionHeading
            eyebrow="The agent console"
            title="Your whole music business, run from one screen."
            sub="Six desks — Main, Business, Press, Release, Booking, and Content. Each has an agent that asks the right questions, builds the finished work, and ships it to the tools you already use."
            align="center"
            className="mb-12"
          />
          <ConsoleDemo />
          <div className="mt-12 flex flex-col items-center gap-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-faint">
              Ships to the tools you already use
            </p>
            <ul className="flex max-w-4xl flex-wrap justify-center gap-2">
              {SHIPS_TO.map((t) => (
                <li
                  key={t.name}
                  className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1.5 text-sm text-ink-soft shadow-sm"
                >
                  <span
                    className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
                    style={{ background: t.color }}
                    aria-hidden
                  >
                    {t.name[0]}
                  </span>
                  {t.name}
                </li>
              ))}
            </ul>
            <Link
              href="/app/desks"
              className="mt-4 rounded-ap bg-ink px-6 py-3 font-semibold text-white shadow-ap transition-colors hover:bg-brand hover:text-white"
            >
              Open your desks →
            </Link>
          </div>
        </div>
      </section>

      {/* Intake band */}
      <section className="border-b border-line bg-muted">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
              AI Artist Manager
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">
              Meet your AI Artist Manager
            </h2>
            <p className="mt-2 max-w-2xl text-lg leading-relaxed text-ink-soft">
              Take the 5-minute intake and get your personalized roadmap.
            </p>
          </div>
          <Link
            href="/intake"
            className="shrink-0 rounded-ap bg-brand px-6 py-3 font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
          >
            Start my intake →
          </Link>
        </div>
      </section>

      {/* Seven jobs — what you walk away holding */}
      <section className="border-b border-line">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <SectionHeading
            eyebrow="Done with you, not done to you"
            title="Seven jobs you'd otherwise pay somebody for."
            sub="Every one maps to a service in the Artist Shop — the agent runs it with you, and the finished deliverable lands in your workspace."
            align="center"
            className="mb-10"
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: "Form your business",
                get: "EIN confirmation · LLC filing in motion · bank-ready checklist",
                href: "/services",
              },
              {
                title: "Register your songs",
                get: "PRO account set up right · works registered with correct metadata",
                href: "/services",
              },
              {
                title: "Chase your royalties",
                get: "Royalty tracking setup · unclaimed royalties claimed",
                href: "/services",
              },
              {
                title: "Book your shows",
                get: "Target venue list from 41,810 real listings · pitch emails written",
                href: "/directory",
              },
              {
                title: "Handle contracts",
                get: "Split sheets documented · licensing briefs ready to send",
                href: "/services",
              },
              {
                title: "Build your press kit",
                get: "Bio in three lengths · one-sheet · tech rider · focus track",
                href: "/services",
              },
              {
                title: "Run your releases",
                get: "Rollout plan · drop-week checklist · content calendar",
                href: "/services",
              },
            ].map((j) => (
              <Link
                key={j.title}
                href={j.href}
                className="group rounded-ap border border-line bg-card p-6 shadow-ap transition-shadow hover:shadow-lg"
              >
                <h3 className="font-display text-lg font-bold text-ink group-hover:text-brand">
                  {j.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  <span className="font-semibold text-ink">You get:</span>{" "}
                  {j.get}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Three paths */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <SectionHeading
          eyebrow="Pick your path"
          title="Three ways in. One career out."
          sub={FLYWHEEL_LINE}
          align="center"
          className="mb-10"
        />
        <div className="grid gap-6 md:grid-cols-3">
          {PATHS.map((p) => (
            <Link
              key={p.title}
              href={p.href}
              className="group rounded-ap border border-line bg-card p-8 shadow-ap transition-shadow hover:shadow-lg"
            >
              <h3 className="font-display text-2xl font-bold text-ink group-hover:text-brand">
                {p.title}
              </h3>
              <p className="mt-3 leading-relaxed text-ink-soft">{p.blurb}</p>
              <p className="mt-5 font-semibold text-brand">{p.cta} →</p>
            </Link>
          ))}
        </div>
      </section>

      {/* EPK template showcase — real templates, live previews */}
      <EpkShowcase />

      {/* Free package band */}
      <section className="border-y border-line bg-muted">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-20 md:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
              Free package · the wedge
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">
              Business Registration Setup
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-ink-soft">
              Every independent artist needs this; nobody wants to do it. We do
              it <em className="font-semibold">with</em> you — guided and
              agent-assisted, free: EIN registration, LLC filing, business bank
              account, P.R.O. setup, and track registration with unclaimed
              royalty claiming.
            </p>
            <Link
              href="/free"
              className="mt-6 inline-block rounded-ap bg-ink px-6 py-3 font-semibold text-bg transition-colors hover:bg-brand"
            >
              Start my setup — free
            </Link>
          </div>
          <div className="rounded-ap border border-line bg-card p-8 shadow-ap">
            <p className="font-display text-xl font-bold text-ink">
              Walk out with:
            </p>
            <ul className="mt-4 space-y-3 text-ink-soft">
              {[
                "An EIN — the IRS charges nothing",
                "An LLC filing in motion, state fees only",
                "A bank-ready checklist for your business account",
                "ASCAP / BMI / SESAC accounts, set up right",
                "Works registered + unclaimed royalties claimed",
              ].map((item) => (
                <li key={item} className="flex gap-3">
                  <span className="font-bold text-brand">✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-xs text-ink-faint">
              We never store your SSN — encrypted locally, shredded after your
              session.
            </p>
          </div>
        </div>
      </section>

      {/* Promo video — your one stop shop */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <SectionHeading
          eyebrow="Your one stop shop"
          title="Your one stop shop."
          sub="The Artispreneur podcast goes inside the industry — including GaTa, from the hit FX show DAVE, on what it really takes."
          align="center"
          className="mb-8"
        />
        <div className="mx-auto max-w-4xl">
          <div className="overflow-hidden rounded-ap border border-line bg-ink shadow-ap">
            <div className="relative aspect-video w-full">
              {PROMO_VIDEO_ID ? (
                <iframe
                  className="absolute inset-0 h-full w-full"
                  src={`https://www.youtube.com/embed/${PROMO_VIDEO_ID}`}
                  title="Artispreneur promo — your one stop shop"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center p-8 text-center">
                  <p className="max-w-md text-lg text-white/70">
                    The promo video drops here — check back soon.
                  </p>
                </div>
              )}
            </div>
          </div>
          <p className="mt-4 text-center text-sm text-ink-faint">
            <Link
              href="https://www.youtube.com/@artispreneur"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-brand hover:underline"
            >
              More on the Artispreneur YouTube channel →
            </Link>
          </p>
        </div>
      </section>

      {/* Final CTA */}
      <section className="border-t border-line bg-brand">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 sm:py-20">
          <h2 className="mx-auto max-w-2xl font-display text-3xl font-bold text-white sm:text-4xl">
            {courseCount} courses. One directory. Twelve services. Zero excuses.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-white/90">
            Open your workspace and run your career like a business.
          </p>
          <Link
            href="/app"
            className="mt-8 inline-block rounded-ap bg-white px-8 py-3.5 font-semibold text-brand shadow-ap transition-transform hover:-translate-y-0.5"
          >
            Open workspace
          </Link>
        </div>
      </section>
    </>
  );
}

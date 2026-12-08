import { LearningBridge } from "@/components/marketing/LearningBridge";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import {
  CheckCircle,
  ChatCircleText,
  Clock,
  DownloadSimple,
  ListNumbers,
  ShieldCheck,
  Stack,
} from "@phosphor-icons/react/dist/ssr";
import { getService, getServiceSlugs, getCourse } from "@/lib/content";
import { MARKETING_SLUG_MAP, getProduct, isFreeSkillProduct } from "@/lib/products";
import { getSkill, getSkills, skillMarkdown, type Skill } from "@/lib/skills/catalog";
import { getFlagshipSkills } from "@/lib/skills/flagship";
import { DESKS } from "@/lib/desks/config";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { CourseCard } from "@/components/marketing/CourseCard";
import { ServicePurchaseActions } from "@/components/marketing/ServicePurchaseActions";
import { SkillIconTile, categoryAccent } from "@/components/skills/SkillIcon";
import { pageMetadata } from "@/lib/seo/site";

export function generateStaticParams() {
  const slugs = new Set([...getSkills().map((s) => s.slug), ...getServiceSlugs()]);
  return Array.from(slugs).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const canonicalSlug = MARKETING_SLUG_MAP[params.slug] ?? params.slug;
  const skill = getSkill(params.slug);
  if (skill) {
    return pageMetadata({
      title: `${skill.name} — Artist Shop`,
      description: skill.tagline,
      path: `/services/${canonicalSlug}`,
    });
  }
  const service = getService(params.slug);
  if (!service) return { title: "Service not found" };
  return pageMetadata({
    title: service.name,
    description: service.blurb,
    path: `/services/${canonicalSlug}`,
  });
}

export default function ServiceDetailPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { locked?: string };
}) {
  const skill = getSkill(params.slug);
  if (skill) return <SkillPage skill={skill} lockedDownload={searchParams.locked === "download"} />;
  // Marketing pages that name the same deliverable as a skill → the skill page.
  const canonical = MARKETING_SLUG_MAP[params.slug];
  if (canonical && getSkill(canonical)) permanentRedirect(`/services/${canonical}`);
  return <LegacyServicePage params={params} />;
}

/**
 * WS13 pre-spend fix for C3 (EPK): the Verified Proof section and a live
 * example EPK above the signup form, per CAMPAIGN-TEST-PACKAGE-2026-10-23.md
 * Campaign 3, Landing page (five sections: hero with live example, Verified
 * Proof, what is inside, booker view with a sample pitch email, pricing and
 * FAQ). Rendered only on /services/create-an-epk, in this page's existing
 * Block style, above the grid that carries the purchase card.
 * The live example is the real public EPK for Pat Dia at /epk/pat-dia.
 * The pitch email is a labeled SAMPLE.
 * TODO(WS12): emit epk_landing_view / epk_example_opened with the Part 1
 * attribution properties through the WS12 client helper when it lands in
 * tree. No WS12 landing helper exists at build time; do not fork it here.
 */
function EpkCampaignSections() {
  return (
    <div className="mt-10 grid gap-5">
      <section className="rounded-2xl border border-line bg-ink p-6 text-white shadow-ap sm:p-7">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">
          An EPK bookers actually trust
        </p>
        <p className="mt-3 max-w-2xl leading-relaxed text-white/85">
          Bookers skip EPKs they cannot trust. Open a live example first: a
          real Artispreneur EPK, published as one live link, exactly what a
          booker receives.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/epk/pat-dia"
            className="inline-flex h-11 items-center rounded-[10px] bg-gold px-5 text-sm font-semibold text-ink transition hover:brightness-95"
          >
            Open the live example EPK
          </Link>
          <Link
            href="/signup?next=/app/epk"
            className="inline-flex h-11 items-center rounded-[10px] border border-white/40 px-5 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            Build My Verified EPK
          </Link>
        </div>
      </section>

      <Block icon={ShieldCheck} title="Verified Proof: why this EPK is different">
        <ul className="space-y-2.5 text-sm leading-relaxed text-ink-soft">
          <li className="flex gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
            Streaming proof comes from verified sources you connect or supply, and every stat in the kit is sourced or removed by the claim check before anything is published.
          </li>
          <li className="flex gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
            Audience numbers are the current ones from your own profiles, not a count a bot scraped from a namesake artist last year.
          </li>
          <li className="flex gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
            Press quotes run with their outlet attached, and only when you supplied them. Nothing is fabricated, estimated or borrowed.
          </li>
          <li className="flex gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
            Scraped EPKs fail because the photo, the listener count or the link belongs to someone else. A booker checks one number, finds it wrong, and moves on before your music plays.
          </li>
        </ul>
      </Block>

      <div className="grid gap-5 md:grid-cols-2">
        <Block icon={Stack} title="What is inside, in one link">
          <ul className="space-y-2 text-sm leading-relaxed text-ink-soft">
            {[
              "Bio written for the reader: booker, press, brand or festival",
              "Music and focus track, with the links a booker needs",
              "Video and live clips, where you have them",
              "Photos that are actually yours",
              "Press quotes with sources",
              "Tour dates and past shows you can back up",
              "Contact and booking details, current",
            ].map((item) => (
              <li key={item} className="flex gap-2">
                <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" weight="fill" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </Block>
        <Block icon={ChatCircleText} title="The booker view: the first 30 seconds">
          <p className="text-sm leading-relaxed text-ink-soft">
            A booker, promoter or supervisor opens one link and checks three
            things fast: who you are, whether your numbers hold up, and how
            to reach you. This EPK is laid out in that order. Here is the
            pitch that carries it:
          </p>
          <div className="mt-4 rounded-xl border border-line bg-muted/60 p-4 text-sm leading-relaxed text-ink-soft">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold-ink">
              Sample pitch email
            </p>
            <p className="mt-2 font-semibold text-ink">
              Subject: [Artist name], [city], available [date range]
            </p>
            <p className="mt-2">
              Hi [name], I am [artist name], a [genre] artist from [city].
              My verified EPK is one link: [your live EPK link]. Streaming,
              audience and press proof are all on that page and current.
              Happy to send a rider or hold dates if the slot fits.
            </p>
            <p className="mt-2 text-xs text-ink-faint">
              SAMPLE email. Bracketed fields are yours to fill from your own
              facts; the builder never fills them with invented claims.
            </p>
          </div>
        </Block>
      </div>

      <Block icon={CheckCircle} title="Pricing and EPK questions">
        <ul className="space-y-3 text-sm leading-relaxed text-ink-soft">
          <li>
            <strong className="text-ink">What does it cost?</strong> The EPK
            Builder is a one-time $19.99 purchase that includes your first
            kit. Each further kit is a $5.99 EPK Update. The full
            Artispreneur platform, All-Access, is $20 per month, billed
            monthly, and includes the EPK Builder. See{" "}
            <Link href="/pricing" className="font-semibold text-brand hover:underline">
              Pricing
            </Link>
            .
          </li>
          <li>
            <strong className="text-ink">How do updates work?</strong> Update
            the EPK once in My EPKs and every booker who opens your live
            link sees the current version. No re-sending a new PDF every
            time your numbers move.
          </li>
          <li>
            <strong className="text-ink">
              What happens to my EPK if I cancel All-Access?
            </strong>{" "}
            The EPK page and print files you built are saved to My EPKs on
            your account; cancelling ends the subscription, not the work you
            already made.
          </li>
        </ul>
      </Block>
    </div>
  );
}

function Block({ icon: I, title, children }: { icon: typeof CheckCircle; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-card p-6 shadow-sm sm:p-7">
      <h2 className="flex items-center gap-2 font-display text-xl font-bold text-ink">
        <I className="h-5 w-5 text-brand" weight="duotone" aria-hidden /> {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function SkillPage({ skill, lockedDownload }: { skill: Skill; lockedDownload: boolean }) {
  const skillProduct = getProduct(skill.slug);
  const skillIsFree = skillProduct ? isFreeSkillProduct(skillProduct) : skill.price === "Free";
  const accent = categoryAccent(skill.category);
  const desk = DESKS[skill.desk];
  // Every catalog skill is runnable; related = same category, featured first.
  const related = [...getFlagshipSkills(), ...getSkills()]
    .filter((s, i, all) => all.findIndex((x) => x.slug === s.slug) === i)
    .filter((s) => s.category === skill.category && s.slug !== skill.slug)
    .slice(0, 3);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <nav className="text-sm text-ink-faint" aria-label="Breadcrumb">
        <Link href="/services" className="hover:text-brand">
          Artist Shop
        </Link>{" "}
        / <span style={{ color: accent }}>{skill.category}</span>
      </nav>

      {lockedDownload && (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Skill packages download free for signed-in members, except the EPK Builder.
        </p>
      )}

      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <div className="flex items-start gap-4">
            <SkillIconTile icon={skill.icon} category={skill.category} size="lg" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: accent }}>
                {skill.category}
              </p>
              <h1 className="mt-1 font-display text-4xl font-bold leading-tight tracking-tight text-ink sm:text-5xl">
                {skill.name}
              </h1>
            </div>
          </div>
          <p className="mt-5 max-w-2xl text-xl leading-relaxed text-ink-soft">{skill.tagline}</p>

          {/* WS13 C3: campaign sections lead the main column, ahead of the
              purchase card in DOM and mobile order. */}
          {skill.slug === "create-an-epk" && <EpkCampaignSections />}

          <div className="mt-10 grid gap-5">
            <Block icon={CheckCircle} title="What you walk away with">
              <ul className="space-y-2.5">
                {skill.deliverables.map((d) => (
                  <li key={d} className="flex gap-3 text-ink-soft">
                    <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" weight="fill" aria-hidden />
                    {d}
                  </li>
                ))}
              </ul>
            </Block>
            <div className="grid gap-5 md:grid-cols-2">
              <Block icon={ChatCircleText} title="What the agent asks you">
                <ul className="space-y-2 text-sm leading-relaxed text-ink-soft">
                  {skill.inputs.map((i) => (
                    <li key={i} className="flex gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ink-faint" aria-hidden />
                      {i}
                    </li>
                  ))}
                </ul>
              </Block>
              <Block icon={ListNumbers} title="How it runs">
                <ol className="space-y-2.5">
                  {skill.steps.map((st, i) => (
                    <li key={st} className="flex gap-3 text-sm text-ink-soft">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">
                        {i + 1}
                      </span>
                      <span className="pt-0.5">{st}</span>
                    </li>
                  ))}
                </ol>
              </Block>
            </div>
            <Block icon={ShieldCheck} title="Guardrails">
              <ul className="space-y-2 text-sm leading-relaxed text-ink-soft">
                {[...skill.guardrails, "Never invents facts about you — it asks.", "Never collects or stores your SSN."].map((g) => (
                  <li key={g} className="flex gap-2">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
                    {g}
                  </li>
                ))}
              </ul>
            </Block>
            <Block icon={DownloadSimple} title="Inside the plugin">
              <p className="text-sm leading-relaxed text-ink-soft">
                Own this tool and download it as a portable plugin — a <code className="rounded bg-muted px-1">SKILL.md</code>{" "}
                plugin for Claude Code that also works as instructions in other AI tools.
              </p>
              <details className="group mt-4 rounded-xl border border-line">
                <summary className="cursor-pointer select-none px-4 py-3 text-sm font-semibold text-ink">
                  Preview SKILL.md
                </summary>
                <pre className="max-h-96 overflow-auto border-t border-line bg-ink p-4 text-[12px] leading-relaxed text-white/85">
                  {skillMarkdown(skill)}
                </pre>
              </details>
            </Block>
          </div>
        </div>

        {/* Sticky buy card */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-line bg-card p-6 shadow-ap">
            <p className="font-display text-4xl font-bold text-ink">{skill.price}</p>
            <p className="mt-1 text-sm text-ink-faint">
              {skillIsFree ? "Free for signed-in members" : "One-time purchase — yours to keep"}
            </p>
            <ul className="mt-5 space-y-2 text-sm text-ink-soft">
              <li className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-ink-faint" aria-hidden /> About {skill.minutes} minutes with the agent
              </li>
              <li className="flex items-center gap-2">
                <Stack className="h-4 w-4 text-ink-faint" aria-hidden /> Runs on your {desk.name}
              </li>
              <li className="flex items-center gap-2">
                <DownloadSimple className="h-4 w-4 text-ink-faint" aria-hidden /> Downloadable agent plugin
              </li>
            </ul>
            <ServicePurchaseActions serviceSlug={skill.slug} variant="detail" />
          </div>
          <p className="mt-3 px-1 text-xs leading-relaxed text-ink-faint">
            {skillIsFree
              ? "Free for every signed-in member — no purchase, no preview limits. Run it from your workspace."
              : skill.slug === "create-an-epk"
                ? "Your first kit is included. Updates after that are $5.99 each — new photos, stats, dates, links."
                : "One-time purchase. Run it from your workspace whenever you like."}
          </p>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="font-display text-2xl font-bold text-ink">More in {skill.category}</h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => (
              <li key={r.slug}>
                <Link
                  href={`/services/${r.slug}`}
                  className="flex h-full items-start gap-3 rounded-2xl border border-line bg-card p-5 transition hover:-translate-y-0.5 hover:shadow-ap"
                >
                  <SkillIconTile icon={r.icon} category={r.category} />
                  <span className="min-w-0">
                    <span className="block font-display font-bold text-ink">{r.name}</span>
                    <span className="mt-0.5 block text-sm text-ink-soft">{r.price}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Link href="/services" className="mt-12 inline-block font-semibold text-brand hover:underline">
        ← All tools
      </Link>
      <LearningBridge skillSlug={skill.slug} />
    </div>
  );
}

function LegacyServicePage({
  params,
}: {
  params: { slug: string };
}) {
  const service = getService(params.slug);
  if (!service) notFound();

  const linkedCourse = service.courseSlug ? getCourse(service.courseSlug) : undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
        {service.department} · {service.pricingLabel}
      </p>
      <h1 className="mt-3 max-w-3xl font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
        {service.name}
      </h1>
      <p className="mt-4 max-w-2xl text-xl leading-relaxed text-ink-soft">
        {service.blurb}
      </p>

      {/* The entitlement-aware actions: Run it / free preview / Buy */}
      <ServicePurchaseActions serviceSlug={service.slug} variant="detail" />

      <div className="mt-14 grid gap-10 md:grid-cols-2">
        <div className="rounded-ap border border-line bg-card p-8 shadow-ap">
          <h2 className="font-display text-2xl font-bold text-ink">What it does</h2>
          <ul className="mt-4 space-y-3 text-ink-soft">
            {service.whatItDoes.map((item) => (
              <li key={item} className="flex gap-3">
                <span className="font-bold text-brand">✓</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-ap border border-line bg-card p-8 shadow-ap">
          <h2 className="font-display text-2xl font-bold text-ink">How it works</h2>
          <ol className="mt-4 space-y-4">
            {service.howItWorks.map((step, i) => (
              <li key={step} className="flex gap-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand font-bold text-white">
                  {i + 1}
                </span>
                <span className="pt-1 text-ink-soft">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Linked academy course */}
      {linkedCourse && (
        <section className="mt-16">
          <SectionHeading
            eyebrow="Learn it first"
            title="The Academy course behind this service"
            sub="Learn the game, then let the service do the busywork."
            className="mb-6"
          />
          <div className="max-w-md">
            <CourseCard course={linkedCourse} />
          </div>
        </section>
      )}

      <Link
        href="/services"
        className="mt-12 inline-block font-semibold text-brand hover:underline"
      >
        ← All services
      </Link>
    </div>
  );
}

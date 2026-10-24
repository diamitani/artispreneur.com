import Link from "next/link";
import { ArrowRight, Sparkle } from "@phosphor-icons/react/dist/ssr";
import { getSkill, getSkills } from "@/lib/skills/catalog";
import { TOOLS_SHOWCASE_SLUGS } from "@/lib/skills/showcase";
import { SkillIconTile, categoryAccent } from "@/components/skills/SkillIcon";
import { Eyebrow } from "@/components/ui/primitives";

/**
 * The Artist Shop as a tools grid on the landing page (Patrick, 2026-10-23:
 * "marketplace of skills but call them tools … grid like skills turns to a
 * product page"). Every tile links to the tool's real product page at
 * /services/[slug] — what it does, the agent plugin it arms, and the prompt
 * that starts it. Curated order only; every catalog tool stays reachable via
 * "Browse all tools". Guard test: tests/tools-showcase.test.mts.
 */
export function ToolsShowcase() {
  const tools = TOOLS_SHOWCASE_SLUGS.map((slug) => getSkill(slug)).filter(
    (s): s is NonNullable<typeof s> => Boolean(s),
  );
  const total = getSkills().length;

  return (
    <section id="tools" className="scroll-mt-20 border-y border-line bg-card">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
        <div className="max-w-2xl">
          <Eyebrow>The Artist Shop</Eyebrow>
          <h2 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
            {total} tools. Each one arms your agent to do a real job.
          </h2>
          <p className="mt-4 text-lg text-ink-soft">
            Every tool is a plugin your assistant loads to run one job end to end — and it teaches you the job while it
            works. Open a tool to see exactly what it does, what you walk away with, and the words that start it.
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <Link
              key={tool.slug}
              href={`/services/${tool.slug}`}
              className="group rounded-ap border border-line bg-bg p-6 transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-ap"
            >
              <div className="flex items-start justify-between gap-3">
                <SkillIconTile icon={tool.icon} category={tool.category} size="lg" />
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide"
                  style={{
                    background: `${categoryAccent(tool.category)}14`,
                    color: categoryAccent(tool.category),
                    boxShadow: `inset 0 0 0 1px ${categoryAccent(tool.category)}2e`,
                  }}
                >
                  {tool.category}
                </span>
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-ink group-hover:text-brand">{tool.name}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{tool.tagline}</p>
              <p className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand">
                See what it does{" "}
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </p>
            </Link>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-ap border border-line bg-bg p-6 sm:flex-row sm:items-center">
          <p className="flex items-start gap-2 text-sm text-ink-soft">
            <Sparkle className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            <span>
              Included with membership. Every tool also downloads as a SKILL.md plugin for your own agent setup.
            </span>
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/services"
              className="inline-flex h-11 items-center rounded-[10px] bg-brand px-5 text-sm font-semibold text-white transition hover:brightness-95"
            >
              Browse all {total} tools
            </Link>
            <Link
              href="/marketplace?tab=downloads"
              className="inline-flex h-11 items-center rounded-[10px] border border-line bg-card px-5 text-sm font-semibold text-ink transition hover:border-brand/40"
            >
              Agents &amp; plugins to download
            </Link>
            <Link
              href="/label-os"
              className="inline-flex h-11 items-center rounded-[10px] border border-line bg-card px-5 text-sm font-semibold text-ink transition hover:border-brand/40"
            >
              Run a label? See Label OS
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

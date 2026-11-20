import Link from "next/link";
import { ArrowRight, CheckCircle, Clock, PlugsConnected } from "@phosphor-icons/react/dist/ssr";
import { Eyebrow } from "@/components/ui/primitives";
import {
  CHATGPT_PLUGIN_URL,
  CLAUDE_DIRECTORY_URL,
  INTEGRATIONS,
  PUBLIC_MCP_URL,
  type IntegrationStatus,
} from "@/lib/integrations";

/**
 * Integrations on the homepage. Status labels come only from lib/integrations.ts:
 * Claude and ChatGPT are live; the Grok Bot/Cursor marketplace is in review
 * ("Coming soon"), never "available". Text labels only, no third-party logos.
 */

function StatusChip({ status, label }: { status: IntegrationStatus; label: string }) {
  const live = status !== "in-review";
  const Icon = live ? CheckCircle : Clock;
  return (
    <span
      className={
        live
          ? "inline-flex items-center gap-1 self-start rounded-full bg-brand/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.08em] text-brand"
          : "inline-flex items-center gap-1 self-start rounded-full border border-line bg-card px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.08em] text-ink-faint"
      }
    >
      <Icon className="h-3.5 w-3.5" weight="bold" aria-hidden="true" />
      {label}
    </span>
  );
}

/** Compact line under the hero CTA. */
export function HeroIntegrations() {
  return (
    <div className="mt-6 flex flex-wrap items-center gap-2" aria-label="Where to use Artispreneur">
      <a
        href={CLAUDE_DIRECTORY_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-full border border-gold bg-gold-soft/40 px-3 py-1.5 text-sm font-semibold text-ink transition hover:border-brand"
      >
        <CheckCircle className="h-4 w-4 text-brand" weight="fill" aria-hidden="true" />
        Now in Claude’s connector directory
      </a>
      <a
        href={CHATGPT_PLUGIN_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-full border border-gold bg-gold-soft/40 px-3 py-1.5 text-sm font-semibold text-ink transition hover:border-brand"
      >
        <CheckCircle className="h-4 w-4 text-brand" weight="fill" aria-hidden="true" />
        Now in ChatGPT
      </a>
      <span className="rounded-full border border-line px-3 py-1.5 text-sm text-ink-soft">Grok Bot &amp; Cursor · coming soon</span>
      <Link href="#integrations" className="text-sm font-semibold text-brand hover:underline">
        Use it in your AI assistant
      </Link>
    </div>
  );
}

/** Full section: where Artispreneur works and how to connect it. */
export function IntegrationsSection() {
  return (
    <section id="integrations" className="scroll-mt-20 border-b border-line">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="max-w-2xl">
          <Eyebrow>New: Artispreneur in your AI assistant</Eyebrow>
          <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
            Already plan your career in Claude? Bring Artispreneur with you.
          </h2>
          <p className="mt-4 text-lg text-ink-soft">
            Ask for a release plan counted back from your date, the right business playbook, or a press kit outline for
            bookers, right in the chat. Free, no sign-in, and read-only: it never saves, posts, sends or charges anything.
          </p>
        </div>

        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {INTEGRATIONS.map((i) => (
            <li key={i.id} className="ap-card flex flex-col p-6">
              <StatusChip status={i.status} label={i.statusLabel} />
              <h3 className="mt-4 font-display text-xl font-bold text-ink">{i.name}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">{i.body}</p>
              {i.href && i.hrefLabel ? (
                i.href.startsWith("http") ? (
                  <a
                    href={i.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"
                  >
                    {i.hrefLabel} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : (
                  <Link href={i.href} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
                    {i.hrefLabel} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )
              ) : null}
            </li>
          ))}
        </ul>

        <div className="mt-6 flex flex-col gap-3 rounded-ap border border-line bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <PlugsConnected className="mt-0.5 h-6 w-6 shrink-0 text-brand" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-ink">Public MCP server URL</p>
              <code className="mt-1 block break-all text-sm text-ink-soft">{PUBLIC_MCP_URL}</code>
            </div>
          </div>
          <div className="flex flex-wrap gap-4 text-sm font-semibold">
            <Link href="/developers" className="text-brand hover:underline">Setup steps</Link>
            <Link href="/press/artispreneur-now-in-claude-connector-directory" className="text-brand hover:underline">
              Read the announcement
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

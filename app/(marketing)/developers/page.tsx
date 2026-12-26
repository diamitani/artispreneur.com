import Link from "next/link";
import type { Metadata } from "next";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "Developers: MCP server, API and plugins",
  description:
    "Connect Artispreneur to Claude, ChatGPT, Grok, Cursor or any agent harness with one MCP endpoint: public tools with no sign-in and account tools unlocked by OAuth sign-in, or download our agents and skills as plugins.",
  path: "/developers",
});

const SITE = "https://www.artispreneur.com";

const ENDPOINTS = [
  { name: "Unified MCP (no sign-in for public tools)", url: `${SITE}/mcp`, body: "One endpoint, mixed auth. Public tools are read-only with no sign-in: release planning, release readiness check, skill finder and catalog, EPK outlines, pricing and starter prompts. Also public: live ISRC verification (MusicBrainz, Apple Music) and distributor-readiness checks. Sign in with an Artispreneur account on the same endpoint to unlock directory searches, CRM contacts, catalog and saved deliverables, plus approval-gated writes: save to your Library, update your catalog, build your EPK, plan royalties registrations and queue outreach emails that wait for your Approve. No AI spend. Also listed in Claude's connector directory." },
  { name: "Account MCP (separate OAuth endpoint)", url: `${SITE}/mcp/account`, body: "The account tools on a separate OAuth-only endpoint, kept for Claude, Grok, Cursor and other connectors that connect with OAuth. OAuth 2.1 sign-in with an Artispreneur account; new users sign up on the consent screen." },
  { name: "OpenAPI for GPT Actions", url: `${SITE}/api/gpt/openapi`, body: "For Custom GPTs and other action-based tools. Uses a personal connection key from Settings." },
];

const CLIENTS = [
  { name: "Claude, Claude Cowork and Claude Code", steps: `Settings → Connectors → Add custom connector → paste ${SITE}/mcp → Connect. No Artispreneur account or sign-in is required. In Claude Code: claude mcp add --transport http artispreneur ${SITE}/mcp. For all 48 skills and 7 desks, run /plugin marketplace add diamitani/artispreneur-claude-plugins, then /plugin install artispreneur@artispreneur. For the artist's own directory, CRM, catalog and saved work, add ${SITE}/mcp/account instead and sign in with OAuth.` },
  { name: "ChatGPT", steps: `Settings → Apps → Developer mode → Create app → MCP server URL ${SITE}/mcp, mixed authentication: public tools need no sign-in, and OAuth sign-in unlocks account tools.` },
  { name: "Grok", steps: `grok.com/connectors → Add custom connector → ${SITE}/mcp/account. For the xAI API, add it as a remote MCP tool.` },
  { name: "Cursor, Windsurf, Codex", steps: `Add a remote MCP server named "artispreneur" with URL ${SITE}/mcp/account. Your editor opens the sign-in page on first use.` },
  { name: "Meta, Instinct and other agent marketplaces", steps: "Any platform that accepts a remote MCP server with OAuth works with the same URL. For platforms that take skill or agent files instead, use the downloads below." },
  { name: "OpenAI Agents SDK and custom harnesses", steps: `Use the hosted MCP tool (or any MCP client library) with ${SITE}/mcp/account and a user's OAuth access token.` },
];

export default function DevelopersPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-20">
      <SectionHeading
        as="h1"
        eyebrow="Developers & AI platforms"
        title="Use Artispreneur inside any AI agent."
        sub={`Start with the one MCP endpoint at ${SITE}/mcp: public tools need no Artispreneur account or sign-in, and signing in on the same endpoint unlocks the artist's own catalog, contacts and work. It works in Claude, ChatGPT, Grok, Cursor and any harness that speaks MCP.`}
        className="mb-10"
      />

      <section aria-labelledby="endpoints">
        <h2 id="endpoints" className="font-display text-2xl font-bold text-ink">Endpoints</h2>
        <ul className="mt-4 space-y-3">
          {ENDPOINTS.map((e) => (
            <li key={e.url} className="rounded-ap border border-line bg-card p-5">
              <h3 className="font-semibold text-ink">{e.name}</h3>
              <code className="mt-1 block break-all rounded bg-muted px-2 py-1 text-sm text-ink">{e.url}</code>
              <p className="mt-2 text-sm text-ink-soft">{e.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="connect" className="mt-12">
        <h2 id="connect" className="font-display text-2xl font-bold text-ink">Connect in your AI app</h2>
        <p className="mt-1 text-sm text-ink-soft">Menu names change often; look for &quot;Connectors&quot;, &quot;Apps&quot; or &quot;MCP&quot;.</p>
        <dl className="mt-4 divide-y divide-line rounded-ap border border-line bg-card">
          {CLIENTS.map((c) => (
            <div key={c.name} className="p-4">
              <dt className="font-semibold text-ink">{c.name}</dt>
              <dd className="mt-1 break-words text-sm text-ink-soft">{c.steps}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="downloads" className="mt-12 rounded-ap border border-gold/60 bg-gold-soft/50 p-6">
        <h2 id="downloads" className="font-display text-2xl font-bold text-ink">Prefer files? Download the agents</h2>
        <p className="mt-2 text-ink-soft">
          Every Artispreneur agent and skill is available as a zip with SKILL.md files, a Claude plugin manifest, agent
          instructions and an INSTALL guide for each platform.
        </p>
        <Link href="/marketplace?tab=downloads" className="mt-4 inline-block rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-deep">
          Browse agents &amp; skills
        </Link>
      </section>

      <section id="business" aria-labelledby="business-heading" className="mt-12 rounded-ap border border-line bg-card p-6">
        <h2 id="business-heading" className="font-display text-2xl font-bold text-ink">For labels, managers and businesses</h2>
        <p className="mt-2 text-ink-soft">
          Your team or your artists can use the same endpoint from their own chat agent. Public tools work right away. Account tools work per person:
          each artist signs in and approves access to their own catalogue and contacts. There is no shared company login or bulk API key today.
        </p>
        <a href="mailto:hello@artispreneur.com?subject=Artispreneur%20for%20my%20business" className="mt-4 inline-block rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-deep">
          Talk to us about your team
        </a>
      </section>

      <section aria-labelledby="security" className="mt-12">
        <h2 id="security" className="font-display text-2xl font-bold text-ink">What connected apps can and can&apos;t do</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-ink-soft">
          <li>One MCP endpoint at <code className="break-all">{`${SITE}/mcp`}</code> serves both: public tools are read-only and need no account, and signing in on the same endpoint unlocks the artist&apos;s own account tools.</li>
          <li>Account tools can read the signed-in artist&apos;s plan, directory, contacts, catalog and saved work, and add CRM contacts when asked. The separate OAuth endpoint at <code className="break-all">{`${SITE}/mcp/account`}</code> is kept for connectors that connect with OAuth.</li>
          <li>They can&apos;t spend AI credits, charge cards, send email or publish anything.</li>
          <li>Account tokens are standard OAuth 2.1 access tokens (PKCE). Artists approve each app on a consent screen.</li>
        </ul>
      </section>
    </div>
  );
}

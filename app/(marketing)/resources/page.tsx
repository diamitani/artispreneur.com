import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/primitives";
import { getRouterCatalog, PUBLIC_MCP_URL, ROUTER_BASE_PATH } from "@/lib/router-catalog";
import { FREE_RESOURCES, FEATURED_FREE_IDS } from "@/lib/artist-resources";
import { BYOK_PROVIDERS } from "@/lib/byok";

export const metadata: Metadata = {
  title: "Resources for independent artists and their agents - Artispreneur",
  description:
    "Get a free AI key, connect Artispreneur to ChatGPT, Claude, Grok, Cursor or your own agent, browse the router catalog of free and paid models and tools, and register for the royalties you are owed.",
  alternates: { canonical: "/resources" },
};

const card = "rounded-ap border border-line bg-white p-6 shadow-ap";
const body = "mt-2 text-sm leading-6 text-ink-soft";
const codeBlock =
  "mt-3 overflow-x-auto rounded-ap border border-line bg-paper p-4 font-mono text-xs leading-5 text-ink";

const featuredTools = FEATURED_FREE_IDS.map((id) => FREE_RESOURCES.find((r) => r.id === id)).filter(
  (r): r is NonNullable<typeof r> => Boolean(r),
);
const moneyResources = FREE_RESOURCES.filter((r) => r.category === "publishing");

const cursorSnippet = `{
  "mcpServers": {
    "artispreneur": {
      "url": "${PUBLIC_MCP_URL}"
    }
  }
}`;

const claudeCodeSnippet = `claude mcp add --transport http artispreneur ${PUBLIC_MCP_URL}`;

const apiSnippet = `curl https://www.artispreneur.com${ROUTER_BASE_PATH}/chat/completions \\
  -H "Authorization: Bearer YOUR_CONNECTION_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "auto",
    "messages": [{ "role": "user", "content": "Draft a release checklist for my single" }]
  }'`;

export default function ResourcesPage() {
  const catalog = getRouterCatalog();
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <Eyebrow>Resources guide</Eyebrow>
      <h1 className="mt-4 font-display text-4xl leading-tight sm:text-5xl">
        Everything an artist and their agent need, in one place.
      </h1>
      <p className="mt-5 max-w-2xl text-base leading-7 text-ink-soft">
        Get a free AI key, plug Artispreneur into the assistant you already use, run your own agent against the
        Artispreneur Router, and register for the money your music earns. Every route on this page follows the
        same rule: your own key first, free models second, paid models only on paid plans.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <ButtonLink href="/free-ai-key">Get a free AI key</ButtonLink>
        <ButtonLink href="/intake" variant="secondary">Create a free account</ButtonLink>
      </div>

      <div className="mt-12 space-y-6">
        <section className={card} id="free-ai-key">
          <h2 className="font-display text-2xl">1. Get a free AI key</h2>
          <p className={body}>
            Every account includes {catalog.freeDailyMessages} assistant messages a day on free models. Add your
            own free key and the cap disappears, because chats run on your key at no cost to you or to us. Work
            down this list: Gemini first, then OpenRouter, then a model on your own computer, then the other free
            tiers. Paid keys from OpenAI or Anthropic also work if you already have one.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-ink">
                  <th className="py-2 pr-4 font-semibold">Provider</th>
                  <th className="py-2 pr-4 font-semibold">Free tier</th>
                  <th className="py-2 font-semibold">Get a key</th>
                </tr>
              </thead>
              <tbody className="text-ink-soft">
                {BYOK_PROVIDERS.map((p) => (
                  <tr key={p.id} className="border-b border-line last:border-0">
                    <td className="py-2 pr-4 font-medium text-ink">{p.label}</td>
                    <td className="py-2 pr-4">{p.free ? "Yes" : "Paid balance"}</td>
                    <td className="py-2">
                      <a className="underline" href={p.keyUrl} target="_blank" rel="noreferrer">
                        {p.keyUrl.replace("https://", "")}
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={body}>
            Full step by step, including how keys are encrypted and how to remove one:{" "}
            <Link className="underline" href="/free-ai-key">the free AI key guide</Link>. When you have a key, save
            it in <Link className="underline" href="/app/settings/keys">Settings, Your AI keys</Link>.
          </p>
        </section>

        <section className={card} id="connect-your-agent">
          <h2 className="font-display text-2xl">2. Connect Artispreneur to your agent</h2>
          <p className={body}>
            One core, every surface. The public Artispreneur MCP server is read only and needs no account: it
            serves skill guides, agent starter prompts, and a release readiness check. Your agent calls the same tools no
            matter which app it runs in, and nothing executes or spends on your behalf from that server.
          </p>
          <h3 className="mt-5 font-semibold text-ink">ChatGPT (MCP)</h3>
          <p className={body}>
            In ChatGPT, open Settings, then Connectors, and add a custom MCP server with this URL:
          </p>
          <pre className={codeBlock}>{PUBLIC_MCP_URL}</pre>
          <h3 className="mt-5 font-semibold text-ink">Claude (MCP)</h3>
          <p className={body}>
            In Claude, open Settings, then Connectors, and add a custom connector with the same URL. In Claude
            Code, one command does it:
          </p>
          <pre className={codeBlock}>{claudeCodeSnippet}</pre>
          <h3 className="mt-5 font-semibold text-ink">Grok</h3>
          <p className={body}>
            Where Grok offers MCP or custom tool connections, point it at the same server URL above. A packaged
            Grok plugin manifest is prepared in our harness kit and goes to the Grok marketplace only after a
            manual review and submission step, so treat the direct MCP URL as the supported path today.
          </p>
          <h3 className="mt-5 font-semibold text-ink">Cursor and any MCP client</h3>
          <p className={body}>
            Add this to your MCP config (for Cursor, that is <code>.cursor/mcp.json</code> in your project, or the
            global MCP settings). Windsurf, Cline, and other MCP clients take the same server entry:
          </p>
          <pre className={codeBlock}>{cursorSnippet}</pre>
          <h3 className="mt-5 font-semibold text-ink">Your own agent (API)</h3>
          <p className={body}>
            The Artispreneur Router speaks the OpenAI chat completions shape, so LangChain, CrewAI, and custom
            code point at it with a base URL change. Use your Artispreneur connection key (the same key the GPT
            connection uses; create or revoke it from your account) as the Bearer token. Model{" "}
            <code>auto</code> picks your own key first, then the free pool:
          </p>
          <pre className={codeBlock}>{apiSnippet}</pre>
          <p className={body}>
            Honest limits for router v1: requests do not stream yet, tool calls live on the MCP surfaces above
            rather than inside chat completions, and free plans get {catalog.freeDailyMessages} free pool messages
            a day, the same allowance as Ask Artie chat.
          </p>
        </section>

        <section className={card} id="free-artist-tools">
          <h2 className="font-display text-2xl">3. Free artist tools</h2>
          <p className={body}>
            Start with the tools that protect a release before it ships: a split sheet from{" "}
            <Link className="underline" href="/contracts">Vault Contracts</Link>, an{" "}
            <Link className="underline" href="/app/epk">EPK</Link> built from your own facts, and the release
            readiness check your agent can run through the MCP server above. Then browse the verified free tools
            below. Access notes are shown as each company states them; pricing changes, so confirm on the site.
          </p>
          <ul className="mt-4 space-y-3">
            {featuredTools.map((r) => (
              <li key={r.id} className="border-b border-line pb-3 last:border-0 last:pb-0">
                <a className="font-medium text-ink underline" href={r.url} target="_blank" rel="noreferrer">
                  {r.name}
                </a>
                <p className="text-sm leading-6 text-ink-soft">
                  {r.blurb} {r.note ? <span>Free note: {r.note}</span> : null}
                </p>
              </li>
            ))}
          </ul>
          <p className={body}>
            The full verified list, by category:{" "}
            <Link className="underline" href="/directory/resources">free resources in the Directory</Link>.
          </p>
        </section>

        <section className={card} id="router-catalog">
          <h2 className="font-display text-2xl">4. The router catalog</h2>
          <p className={body}>
            What the router can reach today. This table is generated from the same constants the router enforces,
            and the machine readable version lives at{" "}
            <Link className="underline" href="/api/router/v1/models">
              /api/router/v1/models
            </Link>
            . Free models are free because the provider offers a free tier; Artispreneur adds no markup and no
            invented prices.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-ink">
                  <th className="py-2 pr-4 font-semibold">Model</th>
                  <th className="py-2 pr-4 font-semibold">Pool</th>
                  <th className="py-2 pr-4 font-semibold">Access</th>
                  <th className="py-2 font-semibold">Notes</th>
                </tr>
              </thead>
              <tbody className="text-ink-soft">
                {catalog.models.map((m) => (
                  <tr key={m.id} className="border-b border-line last:border-0">
                    <td className="py-2 pr-4 font-mono text-xs text-ink">{m.id}</td>
                    <td className="py-2 pr-4">{m.pool}</td>
                    <td className="py-2 pr-4">{m.access}</td>
                    <td className="py-2">{m.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3 className="mt-5 font-semibold text-ink">Routable tools</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-ink">
                  <th className="py-2 pr-4 font-semibold">Tool</th>
                  <th className="py-2 pr-4 font-semibold">Surface</th>
                  <th className="py-2 pr-4 font-semibold">Access</th>
                  <th className="py-2 font-semibold">Notes</th>
                </tr>
              </thead>
              <tbody className="text-ink-soft">
                {catalog.tools.map((t) => (
                  <tr key={`${t.surface}-${t.name}`} className="border-b border-line last:border-0">
                    <td className="py-2 pr-4 font-mono text-xs text-ink">{t.name}</td>
                    <td className="py-2 pr-4">{t.surface}</td>
                    <td className="py-2 pr-4">{t.access}</td>
                    <td className="py-2">{t.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={body}>
            Free routes are hard limits, not marketing: a free plan that asks the router for a paid model gets a
            clear refusal, and free OpenRouter traffic only ever reaches models on the free allowlist.
          </p>
        </section>

        <section className={card} id="money-resources">
          <h2 className="font-display text-2xl">5. Money resources: register, then collect</h2>
          <p className={body}>
            Royalties leak when a song is not registered in the right place. A performance rights organization
            (PRO) pays for public performance, The MLC pays U.S. digital mechanical royalties for songs, and
            SoundExchange pays digital performance royalties for recordings. Register with each one that applies
            to you, directly at the source:
          </p>
          <ul className="mt-4 space-y-3">
            {moneyResources.map((r) => (
              <li key={r.id} className="border-b border-line pb-3 last:border-0 last:pb-0">
                <a className="font-medium text-ink underline" href={r.url} target="_blank" rel="noreferrer">
                  {r.name}
                </a>
                <p className="text-sm leading-6 text-ink-soft">
                  {r.blurb} {r.note ? <span>{r.note}</span> : null}
                </p>
              </li>
            ))}
          </ul>
          <p className={body}>
            Not sure what is missing? Run the{" "}
            <Link className="underline" href="/royalty-check">Royalty Health Check</Link>: send us your songs and
            we check them against the public PRO, The MLC, and SoundExchange databases, then email you what is
            missing and exactly how to fix it. Free, no account needed.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <ButtonLink href="/royalty-check">Run the Royalty Health Check</ButtonLink>
            <ButtonLink href="/pricing" variant="secondary">Compare plans</ButtonLink>
          </div>
        </section>
      </div>
    </div>
  );
}

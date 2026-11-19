import Link from "next/link";
import { creditsEnabled } from "@/lib/credits/server";

/** Distinguish model access from connecting an external client to our tools. */
export function ArtieAccessChoices() {
  const credits = creditsEnabled();
  return (
    <section id="artie-access" className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
      <h2 className="font-display text-lg">Choose how to use Artie</h2>
      <p className="mt-2 text-sm text-ink-soft">Use the free assistant, your own AI key, prepaid credits, or Artispreneur tools inside another AI client. These are different routes, not interchangeable subscriptions.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-ap border border-line p-3"><h3 className="font-semibold">Free daily usage</h3><p className="mt-1 text-sm text-ink-soft">Available now. Free accounts get 20 messages a day on available free OpenRouter models. Personal Gemini keys are never shared with users. No card needed.</p><Link className="mt-2 inline-block text-sm text-brand underline" href="/app">Open Artie</Link></div>
        <div className="rounded-ap border border-line p-3"><h3 className="font-semibold">Bring your own AI key</h3><p className="mt-1 text-sm text-ink-soft">Available now. Connect a supported provider key. Your provider handles quota and any charges; no Artispreneur model credits are used. Gemini 4 Hydrogen is the new-key default; your provider controls access, quota and charges.</p><Link className="mt-2 inline-block text-sm text-brand underline" href="/app/settings/keys">Set up your key</Link></div>
        <div className="rounded-ap border border-line p-3"><h3 className="font-semibold">Buy AI credits</h3><p className="mt-1 text-sm text-ink-soft">{credits ? "See your balance and available packs below." : "Not on sale yet. Checkout and wallet testing are in progress. No live credit purchases are enabled."} One credit is $0.01. Model cost is divided by 0.70 and rounded up to a whole credit.</p><a className="mt-2 inline-block text-sm text-brand underline" href="#credits">Credit status</a></div>
        <div className="rounded-ap border border-line p-3"><h3 className="font-semibold">Connect Claude, Codex or another MCP client</h3><p className="mt-1 text-sm text-ink-soft">Public tools are live: pricing, release planning and public playbooks. Your AI client supplies the model. Private account sign-in is not enabled yet. Client setup has not been end-to-end verified.</p><a className="mt-2 inline-block text-sm text-brand underline" href="#mcp-setup">Setup steps</a></div>
      </div>
      <details id="mcp-setup" className="mt-4 border-t border-line pt-4 text-sm">
        <summary className="cursor-pointer font-semibold">MCP setup: public tools</summary>
        <p className="mt-2 text-ink-soft">Endpoint: <code className="break-all">https://www.artispreneur.com/mcp</code>. No Artispreneur sign-in is needed for public tools. Private account tools will not work until OAuth is enabled and tested.</p>
        <h3 className="mt-3 font-semibold">Claude Code</h3>
        <pre className="mt-1 overflow-x-auto rounded bg-muted p-2 text-xs">claude mcp add --transport http artispreneur https://www.artispreneur.com/mcp</pre>
        <p className="mt-1 text-ink-soft">Open Claude Code, run <code>/mcp</code>, and check the connection. Ask it to list Artispreneur desks. This uses the documented HTTP setup; this app has not verified it inside your client.</p>
        <h3 className="mt-3 font-semibold">Codex CLI or IDE extension</h3>
        <pre className="mt-1 overflow-x-auto rounded bg-muted p-2 text-xs">{"codex mcp add artispreneur --url https://www.artispreneur.com/mcp\ncodex mcp list"}</pre>
        <p className="mt-1 text-ink-soft">CLI and IDE share configuration. Ask Codex to list Artispreneur desks. If it tries to require sign-in, account OAuth is not ready; use public tools only or wait for verified client support.</p>
        <p className="mt-3 text-ink-soft">Claude web/Desktop and other clients: support and account eligibility vary. No directory listing or private connector support is promised. These setup steps do not connect your AI subscription to Artie itself.</p>
        <p className="mt-2"><a href="https://code.claude.com/docs/en/mcp" className="text-brand underline">Claude Code docs</a>{" · "}<a href="https://developers.openai.com/learn/docs-mcp" className="text-brand underline">Codex setup reference</a></p>
      </details>
    </section>
  );
}

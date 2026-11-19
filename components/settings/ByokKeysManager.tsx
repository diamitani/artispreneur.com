"use client";
import { FREE_PROVIDER_GUIDES } from "@/lib/ai/free-provider-guides";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

/**
 * Multi-provider BYOK manager (migration 032 store, /api/byok).
 * Keys are write-only: the API returns provider + last 4 characters only.
 * A saved key removes the free plan's daily message cap entirely.
 */

type SavedKey = { provider: string; last4: string; model: string | null; updatedAt: string };

const PROVIDERS: { id: string; label: string; blurb: string; keysUrl?: string }[] = [
  { id: "gemini", label: "Google Gemini (your API key)", blurb: "New setups default to Gemini 4 Hydrogen. Model access, quota and charges depend on your Google project.", keysUrl: "https://aistudio.google.com/apikey" },
  { id: "openrouter", label: "OpenRouter (free models)", blurb: "One key, many free models marked :free.", keysUrl: "https://openrouter.ai/keys" },
  { id: "groq", label: "Groq (free tier)", blurb: "Free plan for testing; model and organization quotas apply.", keysUrl: "https://console.groq.com/keys" },
  { id: "together", label: "Together AI", blurb: "Open models, some free credits at signup.", keysUrl: "https://api.together.xyz/settings/api-keys" },
  { id: "mistral", label: "Mistral AI", blurb: "Free experiment tier available.", keysUrl: "https://console.mistral.ai/api-keys" },
  { id: "openai", label: "OpenAI", blurb: "Your own OpenAI API balance.", keysUrl: "https://platform.openai.com/api-keys" },
  { id: "ollama", label: "Ollama (local or cloud)", blurb: "Runs on your machine. For the hosted assistant, use a reachable Ollama endpoint or Ollama Cloud key." },
];

export function ByokKeysManager() {
  const [saved, setSaved] = useState<SavedKey[]>([]);
  const [provider, setProvider] = useState("gemini");
  const [apiKey, setApiKey] = useState("");
  const [consent, setConsent] = useState(false);
  const [eligible, setEligible] = useState(false);
  const [paidPrivate, setPaidPrivate] = useState(false);
  const [model, setModel] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [usage, setUsage] = useState<{ limited?: boolean; used?: number; limit?: number } | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/byok", { cache: "no-store" });
      const data = await r.json();
      if (r.ok && Array.isArray(data.keys)) setSaved(data.keys as SavedKey[]);
      else if (!r.ok) setMessage(data.error ?? "Key storage is not available yet.");
    } catch {
      setMessage("Could not load your keys.");
    }
  }, []);

  useEffect(() => {
    void load();
    void fetch("/api/chat/usage", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setUsage(d))
      .catch(() => setUsage(null));
  }, [load]);

  async function save() {
    setBusy(true);
    setMessage("");
    try {
      const r = await fetch("/api/byok", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, key: apiKey, model: model || undefined, baseUrl: baseUrl || undefined, consent, googleEligible: eligible, paidPrivate }),
      });
      const data = await r.json();
      if (!r.ok) {
        setMessage(data.error ?? "Could not save the key.");
        return;
      }
      setApiKey("");
      setMessage(`Saved. Ask Artie now runs on your ${data.provider} key (…${data.last4}), subject to provider quota and charges. Free-provider keys use restricted non-sensitive mode.`);
      await load();
    } catch {
      setMessage("Could not save the key. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    setBusy(true);
    setMessage("");
    try {
      const r = await fetch("/api/byok/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, key: apiKey || undefined, baseUrl: baseUrl || undefined }),
      });
      const data = await r.json();
      setMessage(r.ok && data.ok ? `Provider accepted the models-list request. This does not prove generation eligibility or available quota.` : data.error ?? "Test failed.");
    } catch {
      setMessage("Test failed. Check the key and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(p: string) {
    setBusy(true);
    setMessage("");
    try {
      const r = await fetch(`/api/byok?provider=${encodeURIComponent(p)}`, {
        method: "DELETE",
      });
      const data = await r.json();
      if (!r.ok) {
        setMessage(data.error ?? "Could not delete the key.");
        return;
      }
      setMessage("Key deleted.");
      await load();
    } catch {
      setMessage("Could not delete the key.");
    } finally {
      setBusy(false);
    }
  }

  const meta = PROVIDERS.find((p) => p.id === provider);

  return (
    <div className="space-y-4">
      <section aria-label="Google key quick setup" className="rounded-ap border border-brand/30 bg-elevated p-5 shadow-ap">
        <h2 className="font-display text-xl">Use Artie now, or add your own key</h2>
        <p className="mt-2 text-sm text-ink-soft">No key is required for the daily free allowance. Your own key uses your provider quota instead, with its own limits and charges.</p>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
          <li><a className="underline" target="_blank" rel="noreferrer" href="https://aistudio.google.com/apikey">Open Google AI Studio</a>, sign in, and create an API key in a project you own. Do not enable billing unless you accept Google charges.</li>
          <li><a className="underline" href="#add-key">Paste it in Add a key below</a>. Choose Google Gemini, review eligibility and consent, then Save key. Never paste a key in chat.</li>
          <li><Link className="underline" href="/app">Return to Ask Artie</Link> and start a new chat. Google quota and model access still apply.</li>
        </ol>
        <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold"><Link href="/app" className="text-brand underline">Chat now without a key</Link><Link href="/free-ai-key#gemini-steps" className="text-brand underline">Full Google instructions and privacy</Link></div>
      </section>
      {usage?.limited && (
        <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
          <h2 className="font-display text-lg">Your free assistant messages</h2>
          <p className="mt-2 text-sm text-ink-soft">
            {typeof usage.used === "number" && typeof usage.limit === "number"
              ? `You have used ${usage.used} of ${usage.limit} free messages today. Add your own key below and the cap goes away.`
              : "Add your own key below and the daily cap goes away."}
          </p>
        </section>
      )}

      <section className="mb-4 rounded-ap border border-line bg-elevated p-5 shadow-ap"><h2 className="font-display text-lg">Connect a model or connect an app</h2><p className="mt-2 text-sm text-ink-soft">Your API key pays your provider directly. A ChatGPT, Claude or other consumer subscription does not automatically include an API key. Model access and quota are not guaranteed by signing in.</p><p className="mt-2 text-sm text-ink-soft">Gemini setups default to Gemini 4 Hydrogen. Saved custom model choices are yours. The built-in free assistant uses free OpenRouter models, never the personal Gemini key of the site owner.</p><p className="mt-2 text-sm"><Link className="underline" href="/app/connections">Connect apps through Composio</Link> for supported app permissions. This is separate from model billing and does not turn an app login into a model API key.</p><p className="mt-2 text-sm text-ink-soft">For a documented OpenAI-compatible provider (including Vercel AI Gateway or xAI), choose OpenAI below, then set its official HTTPS base URL and exact model ID. Keys go only to the endpoint you select; use only a provider you trust. Native Anthropic API keys need an adapter and are not supported by this form. No model-provider OAuth sign-in is promised here.</p><p className="mt-2 text-sm"><a className="underline" href="https://vercel.com/docs/ai-gateway/openai-compat">Gateway endpoint setup</a>{" · "}<a className="underline" href="https://docs.x.ai/docs/api-reference">xAI endpoint setup</a></p></section>
      <section className="grid gap-4 sm:grid-cols-2">{FREE_PROVIDER_GUIDES.map(guide => <article key={guide.id} className="rounded-ap border border-line bg-elevated p-5 shadow-ap"><h2 className="font-display text-lg">{guide.name}</h2><p className="mt-2 text-sm">{guide.summary}</p><p className="mt-2 text-xs text-ink-soft">Restricted non-sensitive mode. Provider quotas and privacy terms apply; no generation guarantee.</p><Link className="mt-3 inline-block text-sm underline" href={`/free-ai-key#${guide.id}`}>Setup, limits and privacy</Link><button className="ml-3 text-sm underline" onClick={() => { setProvider(guide.id); setConsent(false); setPaidPrivate(false); }}>Choose {guide.id}</button></article>)}</section>
      <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
        <h2 className="font-display text-lg">Saved keys</h2>
        {saved.length === 0 ? (
          <p className="mt-2 text-sm text-ink-soft">No keys saved yet. The free plan gives you 20 assistant messages a day; your own key uses your provider quota, which is not unlimited.</p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {saved.map((k) => (
              <li key={k.provider} className="flex items-center justify-between gap-4 rounded-ap border border-line bg-white px-3 py-2">
                <span>
                  <span className="font-semibold capitalize">{k.provider}</span>{" "}
                  <span className="text-ink-soft">key …{k.last4}</span>
                  {k.model && <span className="text-ink-soft"> · {k.model}</span>}
                </span>
                <button type="button" disabled={busy} onClick={() => void remove(k.provider)} className="rounded border border-line px-3 py-1 text-xs font-semibold">
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="add-key" className="scroll-mt-24 rounded-ap border border-line bg-elevated p-5 shadow-ap">
        <h2 className="font-display text-lg">Add a key</h2>
        <p className="mt-2 text-sm text-ink-soft">
          New to this? Follow the step-by-step guide:{" "}
          <Link href="/free-ai-key" className="underline">Gemini setup and quota guide</Link>. Keys are encrypted before
          storage, are never shown again, and are only used for your own chats.
        </p>
        <label className="mt-4 block text-sm">
          Provider
          <select className="mt-1 block w-full rounded border border-line bg-white p-2" value={provider} onChange={(e) => { setProvider(e.target.value); setConsent(false); setEligible(false); setPaidPrivate(false); }} disabled={busy}>
            {PROVIDERS.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        </label>
        {meta && (
          <p className="mt-2 text-sm text-ink-soft">
            {meta.blurb}{" "}
            {meta.keysUrl && (
              <a className="underline" href={meta.keysUrl} target="_blank" rel="noreferrer">Get a key</a>
            )}
          </p>
        )}
        <label className="mt-3 block text-sm">
          API key
          <input
            type="password"
            autoComplete="off"
            spellCheck={false}
            data-ph-no-capture
            data-sentry-mask
            className="ph-no-capture sentry-mask mt-1 block w-full rounded border border-line bg-white p-2"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            disabled={busy}
            placeholder="Paste your key"
          />
        </label>
        <label className="mt-3 block text-sm">
          Model (optional)
          <input
            type="text"
            autoComplete="off"
            spellCheck={false}
            className="mt-1 block w-full rounded border border-line bg-white p-2"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            disabled={busy}
            placeholder="Leave blank for the provider default"
          />
        </label>
        {provider === "ollama" && (
          <label className="mt-3 block text-sm">
            Ollama base URL
            <input
              type="text"
              autoComplete="off"
              spellCheck={false}
              className="mt-1 block w-full rounded border border-line bg-white p-2"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              disabled={busy}
              placeholder="https://your-reachable-ollama-host/v1"
            />
          </label>
        )}
        <div className="mt-4 space-y-3 rounded-ap border border-line p-4 text-sm">
          <p>Provider quotas and charges apply. Saving a key does not guarantee inference access. A models-list test does not generate an answer.</p>
          {["groq", "openrouter", "mistral", "together"].includes(provider) && <p><strong>Restricted non-sensitive mode.</strong> Only your current message and public web tools are sent. No automatic history, profile, roadmap, saved memory, uploads or connected apps. Do not enter personal, sensitive or confidential content. Provider logging/training rules vary; review the guide and provider terms.</p>}
          {provider === "gemini" && <><p><strong>Restricted Gemini mode is the default.</strong> Only your current message and public web tools are sent. No previous chats, profile, roadmap, saved memory, uploads or connected apps. Do not type personal, sensitive or confidential information. Google unpaid inputs and outputs may be used for product improvement and human review. <a className="underline" href="https://aistudio.google.com/docs/terms">Google terms</a>.</p><label className="flex gap-2"><input type="checkbox" checked={eligible} onChange={e => setEligible(e.target.checked)} />I am 18+, in a supported region, and meet Google eligibility requirements. If serving users in the EEA, Switzerland or UK, I use paid services.</label><label className="flex gap-2"><input type="checkbox" checked={paidPrivate} onChange={e => setPaidPrivate(e.target.checked)} />Enable full artist context. I confirm this key uses a Google Cloud project with active billing and paid-service data terms, and authorize sending my chat history, profile, roadmap, saved memory and requested uploads to Google. Provider charges apply.</label></>}
          <label className="flex gap-2"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />I authorize sending request content to this provider and accept its data-use, quota and billing terms.</label>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" disabled={busy || !apiKey || !consent || (provider === "gemini" && !eligible)} onClick={() => void save()} className="rounded border border-brand px-4 py-2 text-sm font-semibold disabled:opacity-50">
            {busy ? "Working..." : "Save key"}
          </button>
          <button type="button" disabled={busy} onClick={() => void test()} className="rounded border border-line px-4 py-2 text-sm">
            Test key
          </button>
        </div>
        <p role="status" className="mt-3 text-sm">{message}</p>
        {message.startsWith("Saved.") && <Link href="/app" className="mt-3 inline-block rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white">Start a new chat with Artie</Link>}
      </section>
    </div>
  );
}

"use client";
import { useEffect, useState } from "react";
export function ByokCard() {
  const [provider, setProvider] = useState("google");
  const [key, setKey] = useState("");
  const [configured, setConfigured] = useState(false);
  const [consent, setConsent] = useState(false);
  const [eligible, setEligible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [deploymentOff, setDeploymentOff] = useState(false);
  useEffect(() => { void fetch("/api/settings/ai-key", { cache: "no-store" }).then(async r => {
    const data = await r.json();
    if (!r.ok) {
      // The key API answers 401 when ARTISPRENEUR_BYOK_ENABLED is off on this
      // deployment, even for a signed-in artist. Say so honestly instead of
      // echoing "Sign in" to someone who is signed in.
      if (r.status === 401) setDeploymentOff(true);
      setMessage(data.error); return;
    }
    setConfigured(data.configured); if (data.provider) setProvider(data.provider);
  }).catch(() => setMessage("Could not load key settings.")); }, []);
  async function save(remove = false) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/settings/ai-key", { method: remove ? "DELETE" : "PUT",
        headers: { "Content-Type": "application/json" },
        ...(remove ? {} : { body: JSON.stringify({ provider, key, consent, googleEligible: eligible }) }) });
      const data = await response.json();
      if (!response.ok) { setMessage(data.error ?? "Could not update the key."); return; }
      setKey(""); setConfigured(!remove);
      setMessage(remove ? "Key deleted. The Groq starter is used only when explicitly selected in the pilot." : "Key saved securely. The provider will check it on your first request.");
    } catch { setMessage("Could not update the key. Try again."); }
    finally { setBusy(false); }
  }
  if (deploymentOff) return <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
    <h2 className="font-display text-lg">AI with your own key</h2>
    <p className="mt-2 text-sm text-ink-soft">Own-key AI is not enabled on this deployment yet. When it is, you will be able to run your agent team on your own free Google Gemini, Groq, OpenRouter or Ollama Cloud key - no Artispreneur credits used.</p>
  </section>;
  return <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
    <h2 className="font-display text-lg">AI with your own key</h2>
    <p className="mt-2 text-sm text-ink-soft">Run your agent team on your own AI account: Google Gemini, Groq, OpenRouter, Ollama Cloud, OpenAI or xAI Grok. Free options exist - see the guides below. With a key saved, agent chat uses no Artispreneur credits: the agent can search the directory, build EPKs, write split sheets and save to your Vault. Video renders, the print sandbox and connected-app actions (Gmail, Drive…) aren&apos;t available on your own key yet. Your provider quota and charges apply. A ChatGPT subscription is not an OpenAI API balance. We never silently switch to our paid credits when your key fails.</p>
    <details className="mt-4 text-sm"><summary className="cursor-pointer font-semibold">Get a Google AI Studio key</summary><ol className="mt-2 list-decimal space-y-2 pl-5">
      <li>Open <a className="underline" href="https://aistudio.google.com/" target="_blank" rel="noreferrer">Google AI Studio</a> and sign in with your Google/Gmail account.</li>
      <li>Review and accept Google terms if eligible. New users get a default project and key; otherwise open the API Keys page and create a key in a project you own.</li>
      <li>Choose a project without paid billing for available free-tier quota. Creating a key does not guarantee free access to every model. Do not enable billing unless you want Google charges.</li>
      <li>Copy the key into the field below, read the notice, then save. Keep the key private. You can revoke it in AI Studio at any time.</li>
    </ol><p className="mt-3">Free quota varies by project/model and is limited. See <a className="underline" href="https://ai.google.dev/gemini-api/docs/rate-limits">Google rate limits</a>.</p></details>
    <details className="mt-3 text-sm"><summary className="cursor-pointer font-semibold">Get a free Groq key (fast open models)</summary><ol className="mt-2 list-decimal space-y-2 pl-5">
      <li>Open <a className="underline" href="https://console.groq.com/" target="_blank" rel="noreferrer">Groq Console</a> and sign up free.</li>
      <li>Open API Keys and create a key. The free tier needs no card.</li>
      <li>Paste it below and choose Groq as the provider. Free-tier limits are shared across everything you use the key for (org-level, roughly 1,000 requests/day on the default model).</li>
    </ol><p className="mt-2">Limits: <a className="underline" href="https://console.groq.com/docs/rate-limits" target="_blank" rel="noreferrer">Groq rate limits</a>.</p></details>
    <details className="mt-3 text-sm"><summary className="cursor-pointer font-semibold">Get a free OpenRouter key (many models, one key)</summary><ol className="mt-2 list-decimal space-y-2 pl-5">
      <li>Open <a className="underline" href="https://openrouter.ai/" target="_blank" rel="noreferrer">OpenRouter</a> and sign up.</li>
      <li>Open Keys and create a key. No card needed for free models.</li>
      <li>Paste it below and choose OpenRouter. The default model is the free-models router; free models allow about 50 requests/day, or 1,000/day after a one-time $10 credit purchase. Free-model prompts may be used by providers for training.</li>
    </ol><p className="mt-2">Details: <a className="underline" href="https://openrouter.ai/docs/api_reference/limits" target="_blank" rel="noreferrer">OpenRouter free usage limits</a>.</p></details>
    <details className="mt-3 text-sm"><summary className="cursor-pointer font-semibold">Get an Ollama key (open-source models)</summary><ol className="mt-2 list-decimal space-y-2 pl-5">
      <li>Open <a className="underline" href="https://ollama.com/" target="_blank" rel="noreferrer">Ollama</a>, sign up, and create an API key in Settings.</li>
      <li>The free plan includes starter usage credits and starter cloud models; heavier use needs paid credits.</li>
      <li>Paste the key below and choose Ollama Cloud. Note: Ollama running on your own computer (localhost) cannot be reached by Artispreneur&apos;s hosted app - this uses Ollama Cloud. Local Ollama works if you self-host Artispreneur.</li>
    </ol><p className="mt-2">Plans: <a className="underline" href="https://ollama.com/pricing" target="_blank" rel="noreferrer">Ollama pricing</a>.</p></details>
    <p className="mt-4 text-sm">Google unpaid API content may be used for product/model improvement and human review. Do not send sensitive, confidential or personal information, including private artist records. Chat may include conversation and artist context. Use a paid Google project or another provider if that is not appropriate. Google requires users aged 18+, supported regions, and paid services for API clients offered to users in the EEA, Switzerland or UK. <a className="underline" href="https://ai.google.dev/gemini-api/terms">Read Google terms</a>.</p>
    {provider === "xai" && <p className="mt-3 text-sm">Your xAI API balance pays for Grok. Artispreneur sends request content to xAI. No paid fallback if your key fails. <a className="underline" href="https://docs.x.ai/developers/quickstart" target="_blank" rel="noreferrer">Create an xAI API key</a>. Saving confirms encrypted storage, not validity.</p>}
    <p className="mt-3 text-sm font-semibold">{configured ? "A key is saved. It will never be displayed again." : "No key saved."}</p>
    <label className="mt-4 block text-sm">Provider<select className="mt-1 block w-full rounded border border-line bg-white p-2" value={provider} onChange={e => setProvider(e.target.value)} disabled={busy}><option value="google">Google Gemini (free tier)</option><option value="groq">Groq (free tier)</option><option value="openrouter">OpenRouter (free models)</option><option value="ollama">Ollama Cloud (starter credits)</option><option value="openai">OpenAI API (paid)</option><option value="xai">xAI Grok API (paid)</option></select></label>
    <label className="mt-3 block text-sm">API key<input type="password" autoComplete="off" spellCheck={false} data-ph-no-capture data-sentry-mask className="ph-no-capture sentry-mask mt-1 block w-full rounded border border-line bg-white p-2" value={key} onChange={e => setKey(e.target.value)} disabled={busy} placeholder={configured ? "Enter a replacement key" : "Paste your API key"} /></label>
    <label className="mt-3 flex gap-2 text-sm"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />I authorize sending AI request content to the chosen provider and understand its quota, billing and data-use terms.</label>
    {provider === "google" && <label className="mt-2 flex gap-2 text-sm"><input type="checkbox" checked={eligible} onChange={e => setEligible(e.target.checked)} />I am 18+, in a supported region, and meet Google requirements above. I will not use unpaid Google quota for sensitive, confidential or personal content.</label>}
    <div className="mt-4 flex gap-3"><button type="button" disabled={busy || !key || !consent || (provider === "google" && !eligible)} onClick={() => void save()} className="rounded border border-brand px-4 py-2 text-sm font-semibold disabled:opacity-50">{busy ? "Working..." : "Save key"}</button>{configured && <button type="button" disabled={busy} onClick={() => void save(true)} className="rounded border border-line px-4 py-2 text-sm">Delete key</button>}</div>
    <p role="status" className="mt-3 text-sm">{message}</p>
  </section>;
}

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
  useEffect(() => { void fetch("/api/settings/ai-key", { cache: "no-store" }).then(async r => {
    const data = await r.json();
    if (!r.ok) { setMessage(data.error); return; }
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
  return <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
    <h2 className="font-display text-lg">AI with your own key</h2>
    <p className="mt-2 text-sm text-ink-soft">Run your agent team on your own Google Gemini, OpenAI or xAI Grok API account. With a key saved, agent chat uses no Artispreneur credits: the agent can search the directory, build EPKs, write split sheets and save to your Vault. Video renders, the print sandbox and connected-app actions (Gmail, Drive…) aren&apos;t available on your own key yet. Your provider quota and charges apply. A ChatGPT subscription is not an OpenAI API balance. We never silently switch to our paid credits when your key fails.</p>
    <details className="mt-4 text-sm"><summary className="cursor-pointer font-semibold">Get a Google AI Studio key</summary><ol className="mt-2 list-decimal space-y-2 pl-5">
      <li>Open <a className="underline" href="https://aistudio.google.com/" target="_blank" rel="noreferrer">Google AI Studio</a> and sign in with your Google/Gmail account.</li>
      <li>Review and accept Google terms if eligible. New users get a default project and key; otherwise open the API Keys page and create a key in a project you own.</li>
      <li>Choose a project without paid billing for available free-tier quota. Creating a key does not guarantee free access to every model. Do not enable billing unless you want Google charges.</li>
      <li>Copy the key into the field below, read the notice, then save. Keep the key private. You can revoke it in AI Studio at any time.</li>
    </ol><p className="mt-3">Free quota varies by project/model and is limited. See <a className="underline" href="https://ai.google.dev/gemini-api/docs/rate-limits">Google rate limits</a>.</p></details>
    <p className="mt-4 text-sm">Google unpaid API content may be used for product/model improvement and human review. Do not send sensitive, confidential or personal information, including private artist records. Chat may include conversation and artist context. Use a paid Google project or another provider if that is not appropriate. Google requires users aged 18+, supported regions, and paid services for API clients offered to users in the EEA, Switzerland or UK. <a className="underline" href="https://ai.google.dev/gemini-api/terms">Read Google terms</a>.</p>
    {provider === "xai" && <p className="mt-3 text-sm">Your xAI API balance pays for Grok. Artispreneur sends request content to xAI. No paid fallback if your key fails. <a className="underline" href="https://docs.x.ai/developers/quickstart" target="_blank" rel="noreferrer">Create an xAI API key</a>. Saving confirms encrypted storage, not validity.</p>}
    <p className="mt-3 text-sm font-semibold">{configured ? "A key is saved. It will never be displayed again." : "No key saved."}</p>
    <label className="mt-4 block text-sm">Provider<select className="mt-1 block w-full rounded border border-line bg-white p-2" value={provider} onChange={e => setProvider(e.target.value)} disabled={busy}><option value="google">Google Gemini</option><option value="openai">OpenAI API</option><option value="xai">xAI Grok API</option></select></label>
    <label className="mt-3 block text-sm">API key<input type="password" autoComplete="off" spellCheck={false} data-ph-no-capture data-sentry-mask className="ph-no-capture sentry-mask mt-1 block w-full rounded border border-line bg-white p-2" value={key} onChange={e => setKey(e.target.value)} disabled={busy} placeholder={configured ? "Enter a replacement key" : "Paste your API key"} /></label>
    <label className="mt-3 flex gap-2 text-sm"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />I authorize sending AI request content to the chosen provider and understand its quota, billing and data-use terms.</label>
    {provider === "google" && <label className="mt-2 flex gap-2 text-sm"><input type="checkbox" checked={eligible} onChange={e => setEligible(e.target.checked)} />I am 18+, in a supported region, and meet Google requirements above. I will not use unpaid Google quota for sensitive, confidential or personal content.</label>}
    <div className="mt-4 flex gap-3"><button type="button" disabled={busy || !key || !consent || (provider === "google" && !eligible)} onClick={() => void save()} className="rounded border border-brand px-4 py-2 text-sm font-semibold disabled:opacity-50">{busy ? "Working..." : "Save key"}</button>{configured && <button type="button" disabled={busy} onClick={() => void save(true)} className="rounded border border-line px-4 py-2 text-sm">Delete key</button>}</div>
    <p role="status" className="mt-3 text-sm">{message}</p>
  </section>;
}

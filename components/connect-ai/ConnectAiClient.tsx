"use client";

import { useState } from "react";

type TestState = { status: "idle" | "testing" | "ok" | "fail"; message?: string };

function KeyCard(props: {
  title: string;
  badge: string;
  steps: string[];
  provider: "google" | "openrouter";
  saveNote: string;
  saveHref?: string;
}) {
  const [key, setKey] = useState("");
  const [consent, setConsent] = useState(false);
  const [test, setTest] = useState<TestState>({ status: "idle" });
  const [saved, setSaved] = useState<string | null>(null);

  async function testKey() {
    setTest({ status: "testing" });
    setSaved(null);
    try {
      const res = await fetch("/api/settings/ai-key/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: props.provider, key }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) setTest({ status: "ok", message: "Works. Your key reached the provider and came back fine." });
      else setTest({ status: "fail", message: data.error || "The test did not go through. Check the key and try again." });
    } catch {
      setTest({ status: "fail", message: "Could not reach the site to test. Check your connection and try again." });
    }
  }

  async function saveKey() {
    setSaved(null);
    try {
      const res = await fetch("/api/settings/ai-key", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: props.provider, key, consent }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.saved) setSaved("Saved. Artie now runs on your key, with no trial cap.");
      else setSaved(data.error || "Could not save the key. Try again, or use Settings then Your AI keys.");
    } catch {
      setSaved("Could not reach the site to save. Try again in a moment.");
    }
  }

  return (
    <section className="rounded-2xl border border-line bg-white p-6 shadow-sm">
      <div className="flex items-center gap-3">
        <h2 className="font-display text-xl">{props.title}</h2>
        <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">{props.badge}</span>
      </div>
      <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-sm text-ink-soft">
        {props.steps.map((s, i) => <li key={i}>{s}</li>)}
      </ol>
      <div className="mt-4">
        <label className="block text-xs font-semibold uppercase tracking-widest text-ink-soft">Paste your key</label>
        <input
          type="password"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder="Paste the key you copied"
          className="mt-1.5 w-full rounded-lg border border-line px-3 py-2 text-sm"
          autoComplete="off"
        />
      </div>
      <label className="mt-3 flex items-start gap-2 text-xs text-ink-soft">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
        <span>I understand Artie sends my words to this provider to answer me, and the provider&apos;s own terms and free-tier limits apply to my key.</span>
      </label>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          onClick={testKey}
          disabled={key.trim().length < 20 || test.status === "testing"}
          className="rounded-lg border border-line px-4 py-2 text-sm font-medium hover:bg-card disabled:opacity-50"
        >
          {test.status === "testing" ? "Testing..." : "Test my key"}
        </button>
        {props.saveHref ? (
          <a href={props.saveHref} className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white">
            {props.saveNote}
          </a>
        ) : (
          <button
            onClick={saveKey}
            disabled={!consent || key.trim().length < 20}
            className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {props.saveNote}
          </button>
        )}
      </div>
      {test.status === "ok" && <p className="mt-3 text-sm text-green-700">{test.message}</p>}
      {test.status === "fail" && <p className="mt-3 text-sm text-red-700">{test.message}</p>}
      {saved && <p className="mt-3 text-sm text-green-700">{saved}</p>}
    </section>
  );
}

function OllamaCard() {
  const [test, setTest] = useState<TestState>({ status: "idle" });

  async function testOllama() {
    setTest({ status: "testing" });
    try {
      const res = await fetch("http://localhost:11434/api/tags");
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json().catch(() => ({}));
      const count = Array.isArray(data.models) ? data.models.length : 0;
      setTest({ status: "ok", message: count > 0 ? `Ollama is running on this computer with ${count} model${count === 1 ? "" : "s"} ready.` : "Ollama is running. Add a model with: ollama pull qwen3:8b" });
    } catch {
      setTest({ status: "fail", message: "Nothing answered on this computer. Make sure Ollama is running, and if the page still cannot reach it, start Ollama with browser access allowed: OLLAMA_ORIGINS=\"https://www.artispreneur.com\" ollama serve" });
    }
  }

  return (
    <section className="rounded-2xl border border-dashed border-line bg-card p-6">
      <div className="flex items-center gap-3">
        <h2 className="font-display text-xl">Run it on your own computer</h2>
        <span className="rounded-full bg-card px-2.5 py-0.5 text-xs font-semibold text-ink-soft">Advanced</span>
      </div>
      <p className="mt-2 text-sm text-ink-soft">
        Ollama runs the AI on your own machine instead of a provider account. Free forever, works
        offline, but it needs a reasonably strong computer and a little setup. Skip this if you
        just want the easy path: pick one of the two cards above.
      </p>
      <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-sm text-ink-soft">
        <li>Install Ollama from ollama.com and open it.</li>
        <li>In a terminal, run: ollama pull qwen3:8b</li>
        <li>Come back here and press Test my Ollama. The check happens between this page and your own computer; nothing leaves your machine.</li>
      </ol>
      <div className="mt-4">
        <button
          onClick={testOllama}
          disabled={test.status === "testing"}
          className="rounded-lg border border-line px-4 py-2 text-sm font-medium hover:bg-white disabled:opacity-50"
        >
          {test.status === "testing" ? "Testing..." : "Test my Ollama"}
        </button>
      </div>
      {test.status === "ok" && <p className="mt-3 text-sm text-green-700">{test.message}</p>}
      {test.status === "fail" && <p className="mt-3 text-sm text-red-700">{test.message}</p>}
    </section>
  );
}

export function ConnectAiClient() {
  return (
    <div className="space-y-6">
      <KeyCard
        title="Google AI Studio key"
        badge="Easiest"
        provider="google"
        saveNote="Save in Your AI keys"
        saveHref="/app/settings/keys#add-key"
        steps={[
          "Go to aistudio.google.com and sign in with any Google account.",
          "Choose Get API key, then Create API key.",
          "Copy the key and paste it below. Google's free tier is enough for everyday Artie use.",
        ]}
      />
      <KeyCard
        title="OpenRouter key"
        badge="Also free"
        provider="openrouter"
        saveNote="Save my key"
        steps={[
          "Go to openrouter.ai and sign up.",
          "Open Keys in the menu and create a key.",
          "Copy it and paste it below. Artie uses OpenRouter's free models on your key, so the shared trial cap no longer applies to you.",
        ]}
      />
      <OllamaCard />
    </div>
  );
}

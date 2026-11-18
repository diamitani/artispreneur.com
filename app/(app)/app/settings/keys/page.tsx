import type { Metadata } from "next";
import Link from "next/link";
import { ByokKeysManager } from "@/components/settings/ByokKeysManager";

export const metadata: Metadata = {
  title: "Your AI keys",
  description: "Bring your own AI key: Gemini, OpenRouter, Groq, Together, Mistral, OpenAI or Ollama. Encrypted storage; provider quota and data terms apply.",
};

export default function AiKeysPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand">Settings</p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl">Your AI keys</h1>
        <p className="mt-3 text-sm text-ink-soft">
          The free plan includes 20 messages a day on available free models. Your own key uses your provider quota instead of Artispreneur credits. Quotas, eligibility, data-use terms and charges apply. Gemini defaults to restricted non-sensitive mode. Read the <Link href="/free-ai-key" className="underline">Gemini setup guide</Link> before adding a key.
        </p>
      </header>
      <ByokKeysManager />
    </div>
  );
}

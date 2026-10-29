import type { Metadata } from "next";
import Link from "next/link";
import { ByokKeysManager } from "@/components/settings/ByokKeysManager";

export const metadata: Metadata = {
  title: "Your AI keys",
  description: "Bring your own AI key: Gemini, OpenRouter, Groq, Together, Mistral, OpenAI or Ollama. Encrypted at rest, unlimited chats.",
};

export default function AiKeysPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand">Settings</p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl">Your AI keys</h1>
        <p className="mt-3 text-sm text-ink-soft">
          The free plan includes 20 assistant messages a day on free models. Add your own free key and Ask Artie
          runs on it instead, with no daily cap and no cost to you beyond your provider&apos;s free tier. The guide at{" "}
          <Link href="/free-ai-key" className="underline">/free-ai-key</Link> walks through getting a key in about
          two minutes.
        </p>
      </header>
      <ByokKeysManager />
    </div>
  );
}

import type { Metadata } from "next";
import { ConnectAiClient } from "@/components/connect-ai/ConnectAiClient";

export const metadata: Metadata = {
  title: "Connect your AI",
  description: "Give Artie a free AI key so it works for you with no trial cap: a Google AI Studio key, an OpenRouter key, or Ollama on your own computer.",
};

export default function ConnectAiPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand">First step</p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl">Connect your AI</h1>
        <p className="mt-3 max-w-2xl text-sm text-ink-soft">
          Artie needs an AI brain to work. You get 2 free runs to try it, then you connect a free
          key of your own so it keeps working with no cap. All three options below are free. Most
          artists pick the first one and are done in two minutes.{" "}
          <a href="/app/docs/get-your-key" className="font-semibold text-brand hover:underline">Step-by-step guide</a>
        </p>
      </header>
      <ConnectAiClient />
    </div>
  );
}

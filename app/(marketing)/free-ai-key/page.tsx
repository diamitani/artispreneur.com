import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Get a free AI key — Artispreneur",
  description:
    "Step by step: get a free AI API key from Google Gemini, OpenRouter, Ollama, Groq and more, then plug it into Artispreneur for unlimited assistant chats at no cost.",
  alternates: { canonical: "/free-ai-key" },
};

const card = "rounded-ap border border-line bg-white p-6 shadow-ap";
const step = "mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-ink-soft";

export default function FreeAiKeyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <Eyebrow>Free AI key guide</Eyebrow>
      <h1 className="mt-4 font-display text-4xl leading-tight sm:text-5xl">
        20 free AI messages a day, bring your own free key
      </h1>
      <p className="mt-5 max-w-2xl text-base leading-7 text-ink-soft">
        Every Artispreneur account includes 20 assistant messages a day on free models. Add your own free API key
        and the cap disappears: chats run on your key, on free tiers that cost you nothing. Getting a key takes
        about two minutes. Start with Gemini, it is the easiest free key there is.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <ButtonLink href="/signup?next=/app/settings/keys">Create free account, then add my key</ButtonLink>
        <ButtonLink href="/app/settings/keys" variant="secondary">I have a key, add it now</ButtonLink>
      </div>

      <div className="mt-12 space-y-6">
        <section className={card}>
          <h2 className="font-display text-2xl">Option 1: Google Gemini (recommended)</h2>
          <p className="mt-2 text-sm leading-6 text-ink-soft">
            Google AI Studio gives a free Gemini API key with no credit card. The free tier currently allows
            roughly 10 to 15 requests per minute and up to about 1,500 requests per day on the Flash models,
            which is far more than a day of career work. Exact limits live in Google&apos;s docs and change over time.
          </p>
          <ol className={step}>
            <li>Go to <a className="underline" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">aistudio.google.com/apikey</a> and sign in with your Google account.</li>
            <li>Click &ldquo;Create API key&rdquo;. Pick the default project Google offers, or create a new one.</li>
            <li>Copy the key. It starts with &ldquo;AIza&rdquo;. Treat it like a password.</li>
            <li>In Artispreneur, open <Link className="underline" href="/app/settings/keys">Settings, Your AI keys</Link>, choose Google Gemini, paste the key, press Test, then Save.</li>
            <li>Ask Artie anything. Your chats now run on Gemini Flash through your own key, with no daily cap.</li>
          </ol>
          <p className="mt-3 text-sm text-ink-soft">
            One caution: on Google&apos;s unpaid tier, Google may use submitted content to improve its products.
            Do not paste sensitive contracts or private personal data into chats running on a free Google key.
            Rate limits: <a className="underline" href="https://ai.google.dev/gemini-api/docs/rate-limits" target="_blank" rel="noreferrer">ai.google.dev/gemini-api/docs/rate-limits</a>.
          </p>
        </section>

        <section className={card}>
          <h2 className="font-display text-2xl">Option 2: OpenRouter (many free models, one key)</h2>
          <p className="mt-2 text-sm leading-6 text-ink-soft">
            OpenRouter routes one key to dozens of models. Models whose names end in <code>:free</code> cost
            nothing, including strong open models from DeepSeek, Meta Llama and Qwen. Free usage is rate limited
            (about 50 free requests a day on a fresh account, more after a small one-time credit purchase, which
            is optional).
          </p>
          <ol className={step}>
            <li>Go to <a className="underline" href="https://openrouter.ai/keys" target="_blank" rel="noreferrer">openrouter.ai/keys</a> and create an account (email or Google sign-in).</li>
            <li>Click &ldquo;Create Key&rdquo;, name it &ldquo;Artispreneur&rdquo;, and copy it. It starts with &ldquo;sk-or-&rdquo;.</li>
            <li>In Artispreneur, open <Link className="underline" href="/app/settings/keys">Settings, Your AI keys</Link>, choose OpenRouter, paste the key, Test, then Save.</li>
            <li>Artispreneur only routes OpenRouter chats to models on the free allowlist, so a free key never bills you.</li>
          </ol>
        </section>

        <section className={card}>
          <h2 className="font-display text-2xl">Option 3: Ollama (free forever, runs on your computer)</h2>
          <p className="mt-2 text-sm leading-6 text-ink-soft">
            Ollama runs open models locally, so there is no key and no per-message cost at all. Two honest
            caveats: local models are only reachable while your computer is on and reachable, and quality
            depends on your hardware. Ollama also offers a hosted cloud option if you prefer that.
          </p>
          <ol className={step}>
            <li>Install Ollama from <a className="underline" href="https://ollama.com/download" target="_blank" rel="noreferrer">ollama.com/download</a> (Mac, Windows or Linux).</li>
            <li>Pull a model: run <code>ollama pull llama3.1</code> for a balanced default, or <code>ollama pull qwen3</code> for stronger reasoning. Smaller models like <code>llama3.2</code> run on modest machines.</li>
            <li>Ollama serves an OpenAI-compatible API at <code>http://localhost:11434/v1</code> on your machine.</li>
            <li>To use it with the hosted Artispreneur app, Artispreneur&apos;s servers need a reachable address for your Ollama: use Ollama Cloud, or expose your machine through a secure tunnel you control, then paste that base URL plus any key in <Link className="underline" href="/app/settings/keys">Settings, Your AI keys</Link> under Ollama.</li>
            <li>If you run Artispreneur tools locally instead, the default localhost address works as is.</li>
          </ol>
        </section>

        <section className={card}>
          <h2 className="font-display text-2xl">Other providers that work here</h2>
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
                <tr className="border-b border-line">
                  <td className="py-2 pr-4 font-medium text-ink">Groq</td>
                  <td className="py-2 pr-4">Generous free tier, extremely fast</td>
                  <td className="py-2"><a className="underline" href="https://console.groq.com/keys" target="_blank" rel="noreferrer">console.groq.com/keys</a></td>
                </tr>
                <tr className="border-b border-line">
                  <td className="py-2 pr-4 font-medium text-ink">Together AI</td>
                  <td className="py-2 pr-4">Signup credits, open models</td>
                  <td className="py-2"><a className="underline" href="https://api.together.xyz/settings/api-keys" target="_blank" rel="noreferrer">api.together.xyz</a></td>
                </tr>
                <tr className="border-b border-line">
                  <td className="py-2 pr-4 font-medium text-ink">Mistral AI</td>
                  <td className="py-2 pr-4">Free experiment tier</td>
                  <td className="py-2"><a className="underline" href="https://console.mistral.ai/api-keys" target="_blank" rel="noreferrer">console.mistral.ai</a></td>
                </tr>
                <tr className="border-b border-line">
                  <td className="py-2 pr-4 font-medium text-ink">OpenAI</td>
                  <td className="py-2 pr-4">Paid balance, no free tier</td>
                  <td className="py-2"><a className="underline" href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer">platform.openai.com</a></td>
                </tr>
                <tr>
                  <td className="py-2 pr-4 font-medium text-ink">Anthropic (Claude)</td>
                  <td className="py-2 pr-4">Paid balance; reachable via OpenRouter</td>
                  <td className="py-2"><a className="underline" href="https://openrouter.ai/keys" target="_blank" rel="noreferrer">Use an OpenRouter key</a></td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-ink-soft">
            Any provider with an OpenAI-compatible API can be added from the keys page. Your provider&apos;s terms,
            quota and any charges are between you and that provider.
          </p>
        </section>

        <section className={card}>
          <h2 className="font-display text-2xl">How your key is handled</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-ink-soft">
            <li>Keys are encrypted with AES-256-GCM before they touch the database. The database never holds a readable key.</li>
            <li>After saving, a key is never shown again, not even to you. Only its last 4 characters display.</li>
            <li>Your key is only used for your own chats. If it fails, Artispreneur says so plainly and never silently switches you to a paid route.</li>
            <li>You can delete a key any time in Settings, and revoke it at the provider for a full cutoff.</li>
            <li>No key yet? The free plan still gives you 20 assistant messages a day on free models, no card required.</li>
          </ul>
          <div className="mt-5 flex flex-wrap gap-3">
            <ButtonLink href="/signup?next=/app/settings/keys">Start free, add my key</ButtonLink>
            <ButtonLink href="/pricing" variant="secondary">Compare plans</ButtonLink>
          </div>
        </section>
      </div>
    </div>
  );
}

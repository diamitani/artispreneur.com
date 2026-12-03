import Link from "next/link";
import type { ChatUsage } from "@/lib/agent/usage";

export function ArtieQuickStart({ usage }: { usage: ChatUsage | null }) {
  const exhausted = Boolean(usage?.limited && usage.remaining <= 0);
  // Quiet first screen: the reassurance + BYOK links collapse to one tiny
  // line (the Enably-style disclaimer pattern). The full banner only
  // appears at the moment it matters, when free messages run out.
  if (!exhausted) {
    return (
      <p className="shrink-0 px-4 py-1.5 text-center text-[11px] text-ink-faint">
        No AI key or card needed. Your artist profile can wait.{" "}
        <Link href="/app/settings/keys#add-key" className="font-semibold text-brand hover:underline">Use your own AI key</Link>
        {" · "}
        <Link href="/free-ai-key#gemini-steps" className="font-semibold text-brand hover:underline">Get a free Google key: step-by-step</Link>
      </p>
    );
  }
  return <section aria-label="Start using Artie" className="shrink-0 border-b border-line bg-card px-4 py-3 text-sm">
    <p className="font-semibold text-ink">{exhausted ? "Your free messages are used for today" : "Start chatting. No AI key or card needed."}</p>
    <p className="mt-1 text-xs text-ink-soft">{exhausted ? "Add your own AI key to keep chatting, or wait for the daily reset below." : "Type your question below. Free accounts include 20 messages a day. Your artist profile can wait."}</p>
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold">
      <Link href="/app/settings/keys#add-key" className="text-brand underline">Use your own AI key</Link>
      <Link href="/free-ai-key#gemini-steps" className="text-brand underline">Get a free Google key: step-by-step</Link>
    </div>
  </section>;
}

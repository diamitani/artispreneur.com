"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LOW_MESSAGES_WARNING, formatReset, usageLine, type ChatUsage } from "@/lib/agent/usage";
import { cn } from "@/lib/utils";

/**
 * The free-plan allowance under the composer: "4 of 7 messages left today",
 * an amber warning at 2 left, and a friendly card at 0 with the reset time in
 * the artist's own timezone. Renders nothing for plans without a count.
 */
export default function UsageMeter({ usage }: { usage: ChatUsage | null }) {
  // Local time needs the browser: format after mount to avoid a hydration mismatch.
  const [reset, setReset] = useState<string | null>(null);
  useEffect(() => {
    setReset(usage?.limited ? formatReset(usage.resetsAt) : null);
  }, [usage]);
  if (!usage?.limited) return null;

  if (usage.remaining <= 0) {
    return (
      <div role="status" className="mt-2 rounded-ap border border-amber-300/70 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-100">
        <p className="font-semibold">You&apos;ve used today&apos;s {usage.limit} free messages.</p>
        <p className="mt-0.5">
          They reset {reset ?? "at midnight UTC"}. Your chats are saved, so you can pick up right here.
        </p>
        <p className="mt-2 flex flex-wrap gap-3 font-semibold">
          <Link href="/pricing" className="underline underline-offset-2">See plans</Link>
          <Link href="/app/settings?tab=credits#byok" className="underline underline-offset-2">Add your own AI key</Link>
        </p>
      </div>
    );
  }

  const low = usage.remaining <= LOW_MESSAGES_WARNING;
  return (
    <p
      role="status"
      aria-live="polite"
      className={cn("mt-2 text-center text-xs", low ? "font-semibold text-amber-700 dark:text-amber-300" : "text-ink-faint")}
    >
      {usageLine(usage)}
      {low ? (
        <>
          {" "}· resets {reset ?? "at midnight UTC"} ·{" "}
          <Link href="/pricing" className="underline underline-offset-2">Upgrade</Link>
        </>
      ) : null}
    </p>
  );
}

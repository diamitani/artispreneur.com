"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

/**
 * Activation panel on /app/home: shows today's free assistant message count
 * (the visible 20/day counter) and the BYOK escape hatch. Renders nothing
 * for unlimited plans (paid, credits, or own key already saved).
 */
export function FreeMessagesPanel() {
  const [usage, setUsage] = useState<{ limited?: boolean; used?: number; limit?: number; remaining?: number } | null>(null);

  useEffect(() => {
    void fetch("/api/chat/usage", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setUsage(d))
      .catch(() => setUsage(null));
  }, []);

  if (!usage?.limited || typeof usage.limit !== "number") return null;
  const used = typeof usage.used === "number" ? usage.used : 0;
  const remaining = typeof usage.remaining === "number" ? usage.remaining : usage.limit - used;

  return (
    <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap" aria-label="Your free assistant messages">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg">Your free assistant messages</h2>
          <p className="mt-1 text-sm text-ink-soft">
            {remaining > 0
              ? `${remaining} of ${usage.limit} free messages left today. They reset at midnight UTC.`
              : `You have used all ${usage.limit} of today's free messages. They reset at midnight UTC.`}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/app/settings/keys" className="rounded-ap border border-brand px-4 py-2 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white">
            Add a free AI key, go unlimited
          </Link>
          <Link href="/free-ai-key" className="rounded-ap border border-line px-4 py-2 text-sm font-semibold">
            How it works
          </Link>
        </div>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-line/60">
        <div
          className="h-full rounded-full bg-brand transition-all"
          style={{ width: `${Math.min(100, Math.max(0, (used / usage.limit) * 100))}%` }}
        />
      </div>
    </section>
  );
}

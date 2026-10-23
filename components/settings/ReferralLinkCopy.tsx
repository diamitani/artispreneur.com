"use client";

import { useState } from "react";

/** Copy button for the personal referral link in Settings. */
export function ReferralLinkCopy({ link }: { link: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <code className="rounded-ap border border-line bg-bg px-3 py-2 text-xs text-ink">{link}</code>
      <button
        type="button"
        onClick={copy}
        className="rounded-ap border border-brand px-4 py-2 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
      >
        {copied ? "Copied" : "Copy link"}
      </button>
    </div>
  );
}

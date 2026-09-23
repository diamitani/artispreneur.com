"use client";

import Link from "next/link";
import { useEffect } from "react";

/**
 * Global error boundary — catches render/SSR failures in any segment and
 * offers a retry instead of a blank 500. The error is logged for diagnostics;
 * nothing sensitive is shown to the visitor.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[artispreneur] segment error:", error.digest ?? error.message);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 text-center font-sans text-ink">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
        Art Means Business.
      </p>
      <h1 className="mt-4 max-w-lg font-display text-3xl font-bold sm:text-4xl">
        Something missed its cue.
      </h1>
      <p className="mt-4 max-w-md text-lg leading-relaxed text-ink-soft">
        This part of the site hit a snag. Try again — if it keeps happening,
        come back in a few minutes.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-ap bg-brand px-6 py-3 font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-ap border border-brand px-6 py-3 font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
        >
          Back home
        </Link>
      </div>
    </div>
  );
}

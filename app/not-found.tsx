import Link from "next/link";

/**
 * Global 404 — rendered inside the root layout for any unmatched route.
 * Keeps the clear editorial voice: plain words, one clear next step.
 */
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 text-center font-sans text-ink">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
        Art Means Business.
      </p>
      <h1 className="mt-4 font-display text-5xl font-bold sm:text-6xl">404</h1>
      <p className="mt-4 max-w-md text-lg leading-relaxed text-ink-soft">
        This page is off the setlist — it moved, never existed, or the link
        has a wrong note in it.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-ap bg-brand px-6 py-3 font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
        >
          Back home
        </Link>
        <Link
          href="/directory"
          className="rounded-ap border border-brand px-6 py-3 font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
        >
          Search the directory
        </Link>
      </div>
    </div>
  );
}

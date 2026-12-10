import type { Metadata } from "next";
import Link from "next/link";
import { DOC_PAGES } from "@/lib/docs/content";

export const metadata: Metadata = {
  title: "Docs | Artispreneur",
  description: "How Artie works, the modules, skills, approvals and how to get your free AI key.",
};

export default function DocsHome() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6">
      <header>
        <h1 className="ap-page-title font-display text-3xl font-bold text-ink">Docs</h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-soft">
          Short, plain guides to how Artie and the app work. Start with how Artie works, or jump to getting your free AI key.
        </p>
      </header>
      <div className="grid gap-3 sm:grid-cols-2">
        {DOC_PAGES.map((p) => (
          <Link
            key={p.slug}
            href={`/app/docs/${p.slug}`}
            className="rounded-ap border border-line bg-white p-5 transition-colors hover:border-ink/30 hover:bg-muted"
          >
            <h2 className="font-display text-base font-semibold text-ink">{p.title}</h2>
            <p className="mt-1 text-sm text-ink-soft">{p.summary}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

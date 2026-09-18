import Link from "next/link";

const DOCS = [
  { href: "/legal/terms", label: "Terms of Sale" },
  { href: "/legal/refunds", label: "Refund Policy" },
  { href: "/legal/privacy", label: "Privacy Policy" },
];

/**
 * Shared shell for the legal docs: narrow reading column, Signal styling,
 * cross-links between the three documents.
 */
export default function LegalLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <article className="rounded-ap border border-line bg-card p-8 shadow-ap sm:p-10">
        {children}
      </article>
      <nav className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
        {DOCS.map((d) => (
          <Link
            key={d.href}
            href={d.href}
            className="font-semibold text-brand hover:underline"
          >
            {d.label}
          </Link>
        ))}
        <Link
          href="/pricing"
          className="font-semibold text-ink-soft hover:text-brand"
        >
          ← Back to pricing
        </Link>
      </nav>
    </div>
  );
}

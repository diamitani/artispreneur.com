import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Console template kit — the patterns picked for the new shell (shadcn
 * sidebar-08 layout + 21st.dev "Onboarding Checklist", "Stats Cards",
 * "Card Grid", "Empty State"), built with our tokens and no new dependencies.
 * Server-safe: no hooks.
 */

export function PageHeader({ eyebrow, title, subtitle, action }: {
  eyebrow?: string; title: string; subtitle?: string; action?: ReactNode;
}) {
  return (
    <header className="relative flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
      <span aria-hidden="true" className="absolute -bottom-px left-0 h-0.5 w-14 rounded-full" style={{ background: "var(--section-accent, var(--ap-brand))" }} />
      <div>
        {eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--section-accent,var(--ap-brand))]">{eyebrow}</p>}
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

export function Panel({ title, children, className, action }: {
  title?: string; children: ReactNode; className?: string; action?: ReactNode;
}) {
  return (
    <section className={cn("min-w-0 rounded-ap border border-line bg-card p-5 shadow-ap", className)}>
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-3">
          {title && <h2 className="font-display text-lg font-bold text-ink">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}
      className="h-2 w-full overflow-hidden rounded-full bg-line">
      <div className="h-full rounded-full bg-gradient-to-r from-brand to-gold transition-[width]" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function StatTile({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="rounded-ap border border-line bg-card px-4 py-3 shadow-ap">
      <p className="font-display text-2xl font-bold tabular-nums text-ink">{value}</p>
      <p className="text-xs text-ink-soft">{label}</p>
    </div>
  );
}

export function EmptyState({ title, body, href, cta }: { title: string; body: string; href?: string; cta?: string }) {
  return (
    <div className="rounded-ap border border-dashed border-line bg-muted/40 p-10 text-center">
      <p className="font-display text-lg font-bold text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-ink-soft">{body}</p>
      {href && cta && (
        <Link href={href} className="mt-4 inline-block rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-deep">
          {cta}
        </Link>
      )}
    </div>
  );
}

export function TabLinks({ tabs, active }: { tabs: { id: string; label: string; href: string }[]; active: string }) {
  return (
    <nav aria-label="Sections" className="-mb-px flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((t) => (
        <Link
          key={t.id}
          href={t.href}
          aria-current={t.id === active ? "page" : undefined}
          className={cn(
            "whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold transition",
            t.id === active ? "border-brand text-brand" : "border-transparent text-ink-soft hover:text-ink",
          )}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

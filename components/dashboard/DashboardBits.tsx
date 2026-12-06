/**
 * Shared dashboard primitives for the redesigned (app) surfaces.
 *
 * Anti-slop discipline (design-taste skill, applied to dashboard
 * surfaces only as discipline — see build notes §13 honesty note):
 * one accent (press-red), one radius scale (--ap-*), hairline borders,
 * DM Sans only, and REAL loading / empty / error states on every page.
 * No duplicate CTA intents: each page owns one primary action.
 */

import type { ReactNode } from "react";
import { WarningCircle } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/*  Page header                                                        */
/* ------------------------------------------------------------------ */

export function DashboardPageHeader({
  title,
  description,
  actions,
  badge,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  badge?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
            {title}
          </h1>
          {badge}
        </div>
        {description ? (
          <p className="mt-1 max-w-2xl text-sm text-ink-soft">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </header>
  );
}

/** Section label for in-page groupings (Attio-style small caps). */
export function DashboardSectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
      {children}
    </p>
  );
}

/* ------------------------------------------------------------------ */
/*  States                                                             */
/* ------------------------------------------------------------------ */

export function DashboardEmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-ap border border-dashed border-line bg-bg px-6 py-12 text-center">
      <p className="font-display text-lg font-bold text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-ink-soft">{body}</p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function DashboardErrorState({
  title = "Something went wrong",
  body,
  onRetry,
}: {
  title?: string;
  body: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex gap-3 rounded-ap border border-red-200 bg-[var(--ap-danger-soft)] px-4 py-4 text-sm text-ink"
    >
      <WarningCircle
        className="h-5 w-5 shrink-0 text-danger"
        aria-hidden
        weight="fill"
      />
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        <p className="mt-0.5 text-ink-soft">{body}</p>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 rounded-ap border border-line bg-bg px-3 py-1.5 text-sm font-semibold text-ink transition hover:bg-muted"
          >
            Try again
          </button>
        ) : null}
      </div>
    </div>
  );
}

/** Skeleton rows shaped like the table they stand in for. */
export function DashboardTableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div
      aria-label="Loading"
      className="overflow-hidden rounded-ap border border-line bg-elevated"
    >
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="flex items-center gap-4 border-b border-line/60 px-5 py-4 last:border-0"
        >
          <div className="h-3.5 w-40 animate-pulse rounded-full bg-muted" />
          <div className="hidden h-3.5 w-28 animate-pulse rounded-full bg-muted sm:block" />
          <div className="hidden h-3.5 w-24 animate-pulse rounded-full bg-muted md:block" />
          <div className="ml-auto h-3.5 w-16 animate-pulse rounded-full bg-muted" />
        </div>
      ))}
    </div>
  );
}

/** Skeleton cards shaped like the grid they stand in for. */
export function DashboardGridSkeleton({ cards = 6 }: { cards?: number }) {
  return (
    <div aria-label="Loading" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: cards }, (_, i) => (
        <div
          key={i}
          className="h-36 animate-pulse rounded-ap border border-line bg-elevated"
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Badges + pills                                                     */
/* ------------------------------------------------------------------ */

/** Marks sample/placeholder data. Never render sample rows without it. */
export function SampleBadge({ label = "Sample data" }: { label?: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-gold/60 bg-gold-soft px-2.5 py-0.5 text-xs font-semibold text-ink">
      {label}
    </span>
  );
}

export function StatusPill({
  tone,
  children,
}: {
  tone: "brand" | "muted" | "gold" | "green";
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold",
        tone === "brand" && "bg-brand/10 text-brand",
        tone === "muted" && "bg-muted text-ink-soft",
        tone === "gold" && "bg-gold-soft text-ink",
        tone === "green" && "bg-[var(--ap-success-soft)] text-[var(--ap-success)]",
      )}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  Form controls (one shape everywhere)                               */
/* ------------------------------------------------------------------ */

export const dashboardInputClass =
  "rounded-ap border border-line bg-elevated px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-brand/60 focus:outline-none";

export const dashboardButtonPrimaryClass =
  "rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep disabled:opacity-40";

export const dashboardButtonSecondaryClass =
  "rounded-ap border border-line bg-elevated px-4 py-2 text-sm font-medium text-ink transition hover:bg-muted disabled:opacity-40";

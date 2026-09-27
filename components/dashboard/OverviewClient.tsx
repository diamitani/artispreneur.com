"use client";

import Link from "next/link";
import StatCard from "@/components/dashboard/StatCard";
import {
  MusicNotes,
  Sparkle,
  Waveform,
} from "@phosphor-icons/react";

interface OverviewClientProps {
  catalogCount: number | null;
}

export default function OverviewClient({ catalogCount }: OverviewClientProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8 animate-fade-in">
      {/* 1. Header with greeting and analytics link */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-line pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Your workspace
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            Only account-backed data is shown here. Browse the Academy to see your saved course progress.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/app/catalog"
            className="inline-flex items-center gap-1.5 rounded-ap border border-line bg-card px-4 py-2 text-xs font-semibold text-ink shadow-sm transition hover:border-brand/60 hover:text-brand"
          >
            <span>View All Analytics</span>
            <Waveform className="h-3.5 w-3.5 text-brand" />
          </Link>
          <Link
            href="/app"
            className="inline-flex items-center gap-1.5 rounded-ap bg-brand px-4 py-2 text-xs font-semibold text-white shadow-ap transition hover:bg-brand-deep"
          >
            <Sparkle className="h-3.5 w-3.5" />
            <span>Ask Agent</span>
          </Link>
        </div>
      </div>

      {/* Catalog is the only account-backed metric on this page. Null means unavailable, not zero. */}
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          label="Songs in catalog"
          value={catalogCount === null ? "Unavailable" : catalogCount}
          icon={MusicNotes}
          hint={catalogCount === null ? "Couldn't load your catalog count. Try again later." : undefined}
        />
      </div>

      <div className="rounded-ap border border-line bg-card p-6 shadow-ap">
        <h2 className="font-display text-lg font-bold text-ink">Your learning</h2>
        <p className="mt-2 text-sm text-ink-soft">Course progress is available in your Academy dashboard.</p>
        <Link href="/academy/dashboard" className="mt-3 inline-block font-semibold text-brand hover:underline">
          View Academy progress
        </Link>
      </div>
    </div>
  );
}

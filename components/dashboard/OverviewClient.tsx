"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import StatCard from "@/components/dashboard/StatCard";
import { fetchProjects } from "@/lib/agent/projects";
import { flattenThreads } from "@/lib/dashboard/thread-groups";
import {
  MusicNotes,
  Sparkle,
  Waveform,
} from "@phosphor-icons/react";

interface OverviewClientProps {
  catalogCount: number | null;
}

export default function OverviewClient({ catalogCount }: OverviewClientProps) {
  // Daily-home additions (2026-11-18 redesign, merged into main's rewritten
  // overview): continue-where-you-left-off is wired to the real browser
  // thread store; money/follow-ups are honest TODO panels — no numbers are
  // invented. Main's header, catalog StatCard, and learning card below are
  // kept verbatim (J-AR1 CURRENT wins on the rewritten surfaces); the base
  // 4-stat grid + quick actions main removed are NOT restored, and the
  // courses-in-progress count that fed only that grid is omitted.
  const [chatCount, setChatCount] = useState<number | null>(null);
  const [lastThread, setLastThread] = useState<{
    threadId: string;
    title: string;
    projectName: string;
  } | null>(null);
  const [projectCount, setProjectCount] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchProjects()
      .then((projects) => {
        if (cancelled) return;
        const chats = projects.reduce((n, p) => n + p.threads.length, 0);
        setChatCount(chats);
        setProjectCount(projects.length);
        const mostRecent = flattenThreads(projects)[0];
        setLastThread(
          mostRecent
            ? {
                threadId: mostRecent.thread.id,
                title: mostRecent.thread.title,
                projectName: mostRecent.project.name,
              }
            : null,
        );
      })
      .catch(() => {
        if (cancelled) return;
        setChatCount(0);
        setProjectCount(0);
        setLastThread(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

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

      {/* Daily home (2026-11-18, additive): continue + today's panels. */}
      {lastThread && (
        <Link
          href={`/app/threads?thread=${lastThread.threadId}`}
          className="flex items-center justify-between gap-4 rounded-ap border border-brand/40 bg-brand/5 px-5 py-4 transition hover:border-brand/60"
        >
          <span className="min-w-0">
            <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-brand">
              Continue where you left off
            </span>
            <span className="mt-0.5 block truncate font-display text-lg font-bold text-ink">
              {lastThread.title}
            </span>
            <span className="block text-xs text-ink-soft">
              {lastThread.projectName} · saved in this browser
            </span>
          </span>
          <span aria-hidden className="shrink-0 text-brand">→</span>
        </Link>
      )}

      <section aria-label="Today" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-ap border border-dashed border-line bg-bg p-4">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-faint">
            Money
          </h2>
          <p className="mt-2 text-sm text-ink-soft">
            Royalties, payouts, and money in/out need a money backend — no
            figures are shown until real data is wired (TODO).
          </p>
        </div>
        <div className="rounded-ap border border-line bg-elevated p-4">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-faint">
            Open work
          </h2>
          <p className="mt-2 font-display text-2xl font-bold text-ink">
            {projectCount ?? "…"} {projectCount === 1 ? "project" : "projects"}
          </p>
          <p className="text-sm text-ink-soft">
            {chatCount ?? "…"} chats, saved in this browser.
          </p>
          <Link
            href="/app/threads"
            className="mt-2 inline-block text-sm font-medium text-brand hover:underline"
          >
            Open threads
          </Link>
        </div>
        <div className="rounded-ap border border-line bg-elevated p-4">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-faint">
            Releases
          </h2>
          <p className="mt-2 font-display text-2xl font-bold text-ink">
            {catalogCount ?? "n/a"} {catalogCount === 1 ? "track" : "tracks"}
          </p>
          <p className="text-sm text-ink-soft">In your catalog.</p>
          <Link
            href="/app/catalog"
            className="mt-2 inline-block text-sm font-medium text-brand hover:underline"
          >
            Open catalog
          </Link>
        </div>
        <div className="rounded-ap border border-dashed border-line bg-bg p-4">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-faint">
            Follow-ups
          </h2>
          <p className="mt-2 text-sm text-ink-soft">
            Who to follow up with, and when, needs CRM activity data (TODO).
            Your contacts are in the CRM today.
          </p>
          <Link
            href="/app/crm"
            className="mt-2 inline-block text-sm font-medium text-brand hover:underline"
          >
            Open CRM
          </Link>
        </div>
      </section>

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

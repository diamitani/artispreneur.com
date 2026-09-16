"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Badge {
  id: string;
  name: string;
  description: string;
}
interface Cert {
  courseSlug: string;
  title: string;
  code: string;
  issuedAt: string;
}
interface CourseStat {
  slug: string;
  title: string;
  passedSections: number;
  totalSections: number;
  completionPct: number;
  completed: boolean;
  certificateCode: string | null;
}
interface DashboardData {
  xp: number;
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  currentStreak: number;
  longestStreak: number;
  badges: Badge[];
  stats: {
    completedCourses: number;
    inProgressCourses: number;
    certificates: number;
    totalCourses: number;
  };
  certificates: Cert[];
  courses: CourseStat[];
}

export function DashboardClient() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch("/api/academy/dashboard")
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then(setData)
      .catch(() => setError(true));
  }, []);

  if (error) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-20 text-center">
        <p className="text-brand">Couldn&apos;t load your dashboard. Please refresh.</p>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-20 text-center">
        <p className="text-ink-soft">Loading your progress…</p>
      </div>
    );
  }

  const levelPct = Math.round((data.xpIntoLevel / data.xpForNextLevel) * 100);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
        My Academy
      </p>
      <h1 className="mt-2 font-display text-4xl font-bold text-ink">
        Your progress
      </h1>

      {/* Stats row */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Level" value={String(data.level)} sub={`${data.xp} total XP`} />
        <StatCard
          label="Day streak"
          value={`${data.currentStreak} 🔥`}
          sub={`Longest: ${data.longestStreak} days`}
        />
        <StatCard
          label="Courses done"
          value={`${data.stats.completedCourses}/${data.stats.totalCourses}`}
          sub={`${data.stats.inProgressCourses} in progress`}
        />
        <StatCard
          label="Certificates"
          value={String(data.stats.certificates)}
          sub="Verifiable & shareable"
        />
      </div>

      {/* Level progress */}
      <div className="mt-6 rounded-ap border border-line bg-elevated p-6">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-ink">Level {data.level}</span>
          <span className="text-ink-faint">
            {data.xpIntoLevel}/{data.xpForNextLevel} XP to level {data.level + 1}
          </span>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand to-gold transition-all"
            style={{ width: `${levelPct}%` }}
          />
        </div>
      </div>

      {/* Badges */}
      <section className="mt-10">
        <h2 className="font-display text-2xl font-bold text-ink">Badges</h2>
        {data.badges.length === 0 ? (
          <p className="mt-2 text-sm text-ink-soft">
            No badges yet — pass your first quiz to earn one.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.badges.map((b) => (
              <div
                key={b.id}
                className="rounded-ap border border-gold/50 bg-gold-soft/30 p-4"
              >
                <p className="font-semibold text-ink">🏅 {b.name}</p>
                <p className="mt-1 text-xs text-ink-soft">{b.description}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Certificates */}
      {data.certificates.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-2xl font-bold text-ink">Certificates</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {data.certificates.map((c) => (
              <Link
                key={c.code}
                href={`/academy/certificate/${c.code}`}
                className="rounded-ap border border-line bg-elevated p-4 transition hover:border-brand"
              >
                <p className="font-semibold text-ink">{c.title}</p>
                <p className="mt-1 font-mono text-xs text-ink-faint">{c.code}</p>
                <p className="mt-1 text-xs text-ink-soft">
                  Issued {new Date(c.issuedAt).toLocaleDateString()} · Verify →
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Courses */}
      <section className="mt-10">
        <h2 className="font-display text-2xl font-bold text-ink">Courses</h2>
        <div className="mt-4 space-y-3">
          {data.courses.map((c) => (
            <Link
              key={c.slug}
              href={c.completed ? `/academy/certificate/${c.certificateCode}` : `/learn/${c.slug}`}
              className="block rounded-ap border border-line bg-elevated p-4 transition hover:border-brand"
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-ink">
                    {c.completed && "🏆 "}
                    {c.title}
                  </p>
                  <p className="mt-1 text-xs text-ink-faint">
                    {c.passedSections}/{c.totalSections} sections ·{" "}
                    {c.completed ? "Complete" : c.passedSections > 0 ? "In progress" : "Not started"}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-bold text-brand">
                  {c.completionPct}%
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-line">
                <div
                  className="h-full rounded-full bg-brand transition-all"
                  style={{ width: `${c.completionPct}%` }}
                />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-ap border border-line bg-elevated p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-faint">
        {label}
      </p>
      <p className="mt-2 font-display text-3xl font-bold text-ink">{value}</p>
      <p className="mt-1 text-xs text-ink-soft">{sub}</p>
    </div>
  );
}

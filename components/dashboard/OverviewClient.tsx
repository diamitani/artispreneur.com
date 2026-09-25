"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import StatCard from "@/components/dashboard/StatCard";
import { loadProjects } from "@/lib/agent/projects";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";

const QUICK_ACTIONS = [
  { label: "Ask the agent", href: "/app", note: "Every service, one chat" },
  { label: "Business Registration Setup", href: "/free", note: "The free wedge: EIN, LLC, bank, PRO" },
  { label: "Academy", href: "/academy", note: "17 courses, 146 modules" },
  { label: "Directory", href: "/directory", note: `${DIRECTORY_TOTAL_LABEL} industry listings` },
];

export default function OverviewClient({ catalogCount }: { catalogCount: number | null }) {
  const [coursesInProgress, setCoursesInProgress] = useState<number | null>(null);
  const [chatCount, setChatCount] = useState<number | null>(null);

  useEffect(() => {
    try {
      let inProgress = 0;
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k?.startsWith("ap-course-progress:")) inProgress++;
      }
      setCoursesInProgress(inProgress);
    } catch {
      setCoursesInProgress(0);
    }
    try {
      const chats = loadProjects().reduce((n, p) => n + p.threads.length, 0);
      setChatCount(chats);
    } catch {
      setChatCount(0);
    }
  }, []);

  const stats = [
    {
      label: "Catalog tracks",
      value: catalogCount ?? "n/a",
      hint: catalogCount === null ? "Couldn't load. Check Supabase config." : undefined,
    },
    { label: "Courses in progress", value: coursesInProgress ?? "…" },
    { label: "Project chats", value: chatCount ?? "…", hint: "Saved in this browser" },
    { label: "Directory listings", value: DIRECTORY_TOTAL_LABEL },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl">Overview</h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-soft">
          Learn it in the Academy. Find who in the Directory. Automate it in Services.
          Run it all from the agent.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map((s) => (
          <StatCard key={s.label} label={s.label} value={s.value} hint={s.hint} />
        ))}
      </div>

      <div className="mt-6 rounded-ap border border-line bg-elevated p-5 shadow-ap">
        <h2 className="font-display text-lg">Quick actions</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {QUICK_ACTIONS.map((a) => (
            <li key={a.href}>
              <Link
                href={a.href}
                className="flex items-center justify-between gap-4 rounded-ap border border-line px-4 py-3 text-sm transition hover:border-brand/60"
              >
                <span>
                  <span className="font-semibold text-ink">{a.label}</span>
                  <span className="block text-xs text-ink-soft">{a.note}</span>
                </span>
                <span aria-hidden className="text-brand">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

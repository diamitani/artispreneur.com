"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import StatCard from "@/components/dashboard/StatCard";
import {
  CaretLeft,
  CaretRight,
  CheckCircle,
  Clock,
  CurrencyDollar,
  GraduationCap,
  MusicNotes,
  Robot,
  Sparkle,
  Waveform,
  CheckSquare,
  ArrowRight,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { getCourses, type Course } from "@/lib/content";

interface OverviewClientProps {
  catalogCount: number | null;
  artistName?: string;
}

interface AgentTask {
  id: string;
  title: string;
  agent: string;
  deskHref: string;
  priority: "High" | "Medium" | "Low";
  status: "In Progress" | "Pending" | "Complete";
}

const DEFAULT_TASKS: AgentTask[] = [
  {
    id: "task-1",
    title: "Write Press Release",
    agent: "PR Agent",
    deskHref: "/app?seed=create-an-artist-bio",
    priority: "High",
    status: "In Progress",
  },
  {
    id: "task-2",
    title: "Spotify Playlist Pitch",
    agent: "Booking Agent",
    deskHref: "/app?seed=add-music-to-collaborative-playlist",
    priority: "Medium",
    status: "Pending",
  },
  {
    id: "task-3",
    title: "Update EPK",
    agent: "Brand Agent",
    deskHref: "/app?seed=create-an-epk",
    priority: "Medium",
    status: "In Progress",
  },
  {
    id: "task-4",
    title: "Royalty Report Review",
    agent: "Finance Agent",
    deskHref: "/app?seed=claim-tracks-with-pro",
    priority: "Low",
    status: "Complete",
  },
];

export default function OverviewClient({
  catalogCount,
  artistName = "Jay",
}: OverviewClientProps) {
  const [courses, setCourses] = useState<{ course: Course; progress: number }[]>([]);
  const [tasks] = useState<AgentTask[]>(DEFAULT_TASKS);
  const [carouselIndex, setCarouselIndex] = useState(0);

  useEffect(() => {
    try {
      const allCourses = getCourses().slice(0, 6);
      const withProgress = allCourses.map((c, i) => {
        // Read real or demo progress
        const saved = window.localStorage.getItem(`ap-course-progress:${c.slug}`);
        const pct = saved ? parseInt(saved, 10) : [60, 40, 25, 0, 15, 80][i % 6];
        return { course: c, progress: isNaN(pct) ? 0 : pct };
      });
      setCourses(withProgress);
    } catch {
      setCourses([]);
    }
  }, []);

<<<<<<< HEAD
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
=======
  const nextCourses = () => {
    if (courses.length > 4) {
      setCarouselIndex((prev) => (prev + 1) % (courses.length - 2));
    }
  };

  const prevCourses = () => {
    if (courses.length > 4) {
      setCarouselIndex((prev) => (prev === 0 ? courses.length - 3 : prev - 1));
    }
  };
>>>>>>> 05b1744 (feat: integrate Artie master agent, 12 sub-agents, LangChain core, and UI components)

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8 animate-fade-in">
      {/* 1. Header with greeting and analytics link */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-line pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Welcome back, {artistName} <span className="inline-block animate-bounce">👋</span>
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            Here is your music business pulse across catalogue, active agent tasks, and Academy milestones.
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

      {/* 2. Top Metric Cards (Matches Screen 3) */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Songs Released"
          value={catalogCount ?? 12}
          delta="+2 this month"
          deltaType="positive"
          icon={MusicNotes}
          hint={catalogCount === null ? "Using demo catalogue" : undefined}
        />
        <StatCard
          label="Streams"
          value="128K"
          delta="+18% this month"
          deltaType="positive"
          icon={Waveform}
        />
        <StatCard
          label="Tasks Due"
          value={tasks.filter((t) => t.status !== "Complete").length + 4}
          delta="3 overdue"
          deltaType="warning"
          icon={CheckSquare}
        />
        <StatCard
          label="Revenue"
          value="$4,620"
          delta="+22% this month"
          deltaType="positive"
          icon={CurrencyDollar}
        />
      </div>

      {/* 3. Academy Courses Carousel Section */}
      <div className="rounded-ap border border-line bg-card p-6 shadow-ap">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-brand" />
            <h2 className="font-display text-lg font-bold text-ink">My Academy Courses</h2>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/academy/dashboard"
              className="text-xs font-semibold text-brand hover:underline"
            >
              View All
            </Link>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={prevCourses}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-line bg-card text-ink-soft hover:bg-muted hover:text-ink transition"
                aria-label="Previous courses"
              >
                <CaretLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={nextCourses}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-line bg-card text-ink-soft hover:bg-muted hover:text-ink transition"
                aria-label="Next courses"
              >
                <CaretRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Carousel grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {courses.slice(carouselIndex, carouselIndex + 4).map(({ course, progress }) => (
            <Link
              key={course.slug}
              href={`/learn/${course.slug}`}
              className="group relative flex flex-col justify-between overflow-hidden rounded-ap border border-line bg-muted/40 p-4 transition hover:border-brand/60 hover:bg-card hover:shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between text-[11px] text-ink-faint">
                  <span className="font-semibold uppercase tracking-wider">{course.category}</span>
                  <span>{course.duration_note || "15m"}</span>
                </div>
                <h3 className="mt-2 line-clamp-2 font-display text-sm font-bold text-ink group-hover:text-brand transition-colors">
                  {course.title}
                </h3>
              </div>

              <div className="mt-4 pt-3 border-t border-line/60">
                <div className="flex items-center justify-between text-xs font-medium mb-1.5">
                  <span className="text-ink-soft">{progress}% Complete</span>
                  {progress === 100 ? (
                    <CheckCircle className="h-3.5 w-3.5 text-emerald-600" weight="fill" />
                  ) : null}
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-line">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-300",
                      progress === 100
                        ? "bg-emerald-600"
                        : "bg-gradient-to-r from-brand to-gold"
                    )}
                    style={{ width: `${Math.max(progress, 4)}%` }}
                  />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* 4. Today's Agent Tasks Section (Matches Screen 3) */}
      <div className="rounded-ap border border-line bg-card p-6 shadow-ap">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Robot className="h-5 w-5 text-brand" />
            <h2 className="font-display text-lg font-bold text-ink">Today&apos;s Agent Tasks</h2>
          </div>
          <Link
            href="/app/desks"
            className="text-xs font-semibold text-brand hover:underline"
          >
            View All Desks
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs font-semibold uppercase tracking-wider text-ink-faint">
                <th className="pb-3 pl-2">Task</th>
                <th className="pb-3">Agent Desk</th>
                <th className="pb-3">Priority</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 pr-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {tasks.map((task) => (
                <tr key={task.id} className="group transition hover:bg-muted/30">
                  <td className="py-3.5 pl-2 font-medium text-ink">
                    <span className="group-hover:text-brand transition-colors">
                      {task.title}
                    </span>
                  </td>
                  <td className="py-3.5 text-ink-soft">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2.5 py-1 text-xs font-medium text-ink">
                      <Sparkle className="h-3 w-3 text-brand" />
                      {task.agent}
                    </span>
                  </td>
                  <td className="py-3.5">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
                        task.priority === "High" && "bg-red-50 text-red-700 border border-red-200",
                        task.priority === "Medium" && "bg-amber-50 text-amber-700 border border-amber-200",
                        task.priority === "Low" && "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      )}
                    >
                      {task.priority}
                    </span>
                  </td>
                  <td className="py-3.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-soft">
                      <span
                        className={cn(
                          "h-2 w-2 rounded-full",
                          task.status === "In Progress" && "bg-amber-500 animate-pulse",
                          task.status === "Pending" && "bg-neutral-400",
                          task.status === "Complete" && "bg-emerald-500"
                        )}
                      />
                      {task.status}
                    </span>
                  </td>
                  <td className="py-3.5 pr-2 text-right">
                    <Link
                      href={task.deskHref}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                    >
                      <span>Execute</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

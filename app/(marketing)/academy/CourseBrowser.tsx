"use client";

import { useMemo, useState } from "react";
import type { Course } from "@/lib/content";
import { CourseCard } from "@/components/marketing/CourseCard";
import { cn } from "@/lib/utils";

interface CourseBrowserProps {
  courses: Course[];
  categories: string[];
}

export function CourseBrowser({ courses, categories }: CourseBrowserProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((c) => {
      const matchesCategory = category === "All" || c.category === category;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.excerpt.toLowerCase().includes(q) ||
        c.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [courses, query, category]);

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row">
        <input data-clarity-mask="true"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search courses — try “publishing”, “LLC”, “sync”…"
          aria-label="Search courses"
          className="w-full rounded-ap border border-line bg-card px-4 py-3 text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
        />
      </div>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
        {["All", ...categories].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
              category === cat
                ? "border-brand bg-brand text-white"
                : "border-line bg-card text-ink-soft hover:border-brand hover:text-brand"
            )}
            aria-pressed={category === cat}
          >
            {cat}
          </button>
        ))}
      </div>
      <p className="mt-6 text-sm text-ink-faint" aria-live="polite">
        {filtered.length} of {courses.length} courses
      </p>
      <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((course) => (
          <CourseCard key={course.slug} course={course} />
        ))}
      </div>
      {filtered.length === 0 && (
        <p className="mt-10 rounded-ap border border-dashed border-line bg-elevated p-8 text-center text-ink-soft">
          No courses match that search. Try a different word — or start with
          “How to Register an E.I.N”.
        </p>
      )}
    </div>
  );
}

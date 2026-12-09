"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { ArrowUpRight, Clock, Flask, MagnifyingGlass, X } from "@phosphor-icons/react/dist/ssr";
import type { SkillIcon } from "@/lib/skills/catalog";
import { cn } from "@/lib/utils";
import { SkillIconTile, categoryAccent } from "./SkillIcon";
import RequestSkillForm from "./RequestSkillForm";

export interface ShopSkill {
  slug: string;
  name: string;
  category: string;
  tagline: string;
  blurb: string;
  price: string;
  icon: SkillIcon;
  minutes: number;
  deliverableCount: number;
  /** Lab / coming — hidden from primary marketplace until launch-ready. */
  lab?: boolean;
}

export default function SkillShop({
  skills,
  labSkills = [],
  pageSize,
}: {
  skills: ShopSkill[];
  labSkills?: ShopSkill[];
  /** When set, the grid paginates instead of rendering every card at once. */
  pageSize?: number;
}) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("All");
  const [showLab, setShowLab] = useState(false);
  const [page, setPage] = useState(1);
  const topRef = useRef<HTMLDivElement>(null);

  const updateQ = (v: string) => {
    setQ(v);
    setPage(1);
  };
  const updateCat = (c: string) => {
    setCat(c);
    setPage(1);
  };
  const goToPage = (n: number) => {
    setPage(n);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of skills) counts.set(s.category, (counts.get(s.category) ?? 0) + 1);
    return Array.from(counts.entries());
  }, [skills]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return skills.filter(
      (s) =>
        (cat === "All" || s.category === cat) &&
        (!needle ||
          s.name.toLowerCase().includes(needle) ||
          s.tagline.toLowerCase().includes(needle) ||
          s.blurb.toLowerCase().includes(needle) ||
          s.category.toLowerCase().includes(needle)),
    );
  }, [skills, q, cat]);

  const shownLab = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle && !showLab) return [];
    return labSkills.filter(
      (s) =>
        !needle ||
        s.name.toLowerCase().includes(needle) ||
        s.tagline.toLowerCase().includes(needle) ||
        s.blurb.toLowerCase().includes(needle) ||
        s.category.toLowerCase().includes(needle),
    );
  }, [labSkills, q, showLab]);

  const pageCount = pageSize ? Math.max(1, Math.ceil(shown.length / pageSize)) : 1;
  const currentPage = Math.min(page, pageCount);
  const visible = pageSize
    ? shown.slice((currentPage - 1) * pageSize, currentPage * pageSize)
    : shown;

  return (
    <div ref={topRef} className="scroll-mt-32">
      <div className="z-20 -mx-4 border-b border-line bg-bg/90 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6 md:sticky md:top-16">
        <label className="relative block">
          <MagnifyingGlass className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-faint" aria-hidden />
          <input
            value={q}
            onChange={(e) => updateQ(e.target.value)}
            placeholder={`Search ${skills.length} playbooks — EIN, EPK, PRO, release, booking…`}
            aria-label="Search tools"
            className="w-full rounded-2xl border border-line bg-card py-3.5 pl-12 pr-11 text-base text-ink shadow-sm outline-none transition placeholder:text-ink-faint focus:border-brand/50 focus:shadow-ap"
          />
          {q && (
            <button
              type="button"
              onClick={() => updateQ("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-ink-faint hover:bg-muted hover:text-ink"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          <Chip active={cat === "All"} onClick={() => updateCat("All")} label="All" count={skills.length} />
          {categories.map(([c, n]) => (
            <Chip key={c} active={cat === c} onClick={() => updateCat(c)} label={c} count={n} accent={categoryAccent(c)} />
          ))}
        </div>
      </div>

      <p className="mt-6 text-sm text-ink-faint" aria-live="polite">
        {shown.length === skills.length
          ? `${skills.length} playbooks — every one runs in your Workspace`
          : `${shown.length} of ${skills.length} playbooks`}
        {pageSize && pageCount > 1 ? ` — page ${currentPage} of ${pageCount}` : ""}
      </p>
      {shown.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-line p-12 text-center">
          <p className="font-display text-lg font-bold text-ink">No playbooks match “{q}”.</p>
          <p className="mt-1 text-sm text-ink-soft">
            Try “EIN”, “EPK”, or “PRO” — or search the{" "}
            <Link href="/prompts" className="font-semibold text-brand hover:underline">prompt library</Link>.
          </p>
        </div>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((s) => (
            <li key={s.slug}>
              <SkillCard skill={s} />
            </li>
          ))}
          {cat === "All" && !q && currentPage === pageCount && (
            <li className="lg:col-span-3 xl:col-span-3">
              <div className="flex h-full flex-col justify-center gap-4 rounded-2xl border border-dashed border-line bg-muted/50 p-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-display text-lg font-bold text-ink">Need something more specific?</p>
                  <p className="mt-1 max-w-md text-sm leading-relaxed text-ink-soft">
                    Browse the prompt library for hundreds of ready-to-run prompts, or request a new tool and we&apos;ll build it.
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <a
                    href="#request-skill"
                    className="rounded-ap bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand hover:text-white"
                  >
                    Request a tool
                  </a>
                  <Link
                    href="/prompts"
                    className="rounded-ap border border-line bg-card px-4 py-2 text-sm font-semibold text-ink transition hover:border-ink/30"
                  >
                    Browse prompts
                  </Link>
                </div>
              </div>
            </li>
          )}
        </ul>
      )}

      {pageSize && pageCount > 1 && shown.length > 0 && (
        <nav className="mt-6 flex items-center justify-center gap-2" aria-label="Playbook pages">
          <button
            type="button"
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage === 1}
            className="rounded-ap border border-line bg-card px-3 py-1.5 text-sm font-semibold text-ink transition hover:border-ink/30 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Prev
          </button>
          {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => goToPage(n)}
              aria-current={n === currentPage ? "page" : undefined}
              className={
                n === currentPage
                  ? "rounded-ap bg-ink px-3 py-1.5 text-sm font-semibold text-white"
                  : "rounded-ap border border-line bg-card px-3 py-1.5 text-sm font-semibold text-ink transition hover:border-ink/30"
              }
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage === pageCount}
            className="rounded-ap border border-line bg-card px-3 py-1.5 text-sm font-semibold text-ink transition hover:border-ink/30 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
        </nav>
      )}

      <div className="mt-12">
        <RequestSkillForm />
      </div>

      {labSkills.length > 0 && (
        <section className="mt-14 border-t border-line pt-10" aria-label="Lab tools">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-ink-faint">
                <Flask className="h-4 w-4" weight="duotone" aria-hidden /> Lab
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold text-ink">Coming next</h2>
              <p className="mt-1 max-w-xl text-sm text-ink-soft">
                {labSkills.length} more playbooks are being built. You can see them here, but they are not runnable yet.
                Request one and we build the most asked-for first.
              </p>
            </div>
            {!showLab && !q && (
              <button
                type="button"
                onClick={() => setShowLab(true)}
                className="rounded-ap border border-line bg-card px-4 py-2 text-sm font-semibold text-ink transition hover:border-ink/30"
              >
                Show Lab ({labSkills.length})
              </button>
            )}
          </div>
          {(showLab || q) && (
            <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {(q ? shownLab : labSkills).map((s) => (
                <li key={s.slug}>
                  <SkillCard skill={{ ...s, lab: true }} />
                </li>
              ))}
              {q && shownLab.length === 0 && (
                <li className="col-span-full text-sm text-ink-faint">No Lab tools match “{q}”.</li>
              )}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

function Chip({
  active,
  onClick,
  label,
  count,
  accent,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
  accent?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition",
        active ? "border-ink bg-ink text-white" : "border-line bg-card text-ink-soft hover:border-ink/30 hover:text-ink",
      )}
    >
      {accent && <span className="h-2 w-2 rounded-full" style={{ background: active ? "#fff" : accent }} aria-hidden />}
      {label}
      <span className={cn("text-xs tabular-nums", active ? "text-white/70" : "text-ink-faint")}>{count}</span>
    </button>
  );
}

function SkillCard({ skill }: { skill: ShopSkill }) {
  const accent = categoryAccent(skill.category);
  return (
    <Link
      href={`/services/${skill.slug}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-transparent hover:shadow-[0_18px_40px_-20px_rgb(13_13_18/0.35)]"
    >
      <span
        className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 transition-transform duration-300 group-hover:scale-x-100"
        style={{ background: accent }}
        aria-hidden
      />
      <div className="flex items-start justify-between gap-3">
        <SkillIconTile icon={skill.icon} category={skill.category} />
        {skill.lab ? (
          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-amber-800">
            Lab
          </span>
        ) : (
          <span className="rounded-full bg-muted px-2.5 py-1 text-sm font-bold tabular-nums text-ink">{skill.price}</span>
        )}
      </div>
      <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: accent }}>
        {skill.category}
      </p>
      <h3 className="mt-1 font-display text-lg font-bold leading-snug text-ink">{skill.name}</h3>
      <p className="mt-1.5 line-clamp-3 flex-1 text-sm leading-relaxed text-ink-soft">{skill.tagline}</p>
      <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs text-ink-faint">
        <span className="inline-flex items-center gap-1">
          {skill.lab ? (
            <>
              <Flask className="h-3.5 w-3.5" aria-hidden /> Coming soon · request it
            </>
          ) : (
            <>
              <Clock className="h-3.5 w-3.5" aria-hidden /> ~{skill.minutes} min · {skill.deliverableCount} deliverables
            </>
          )}
        </span>
        <ArrowUpRight
          className="h-4 w-4 text-ink-faint transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink"
          aria-hidden
        />
      </div>
    </Link>
  );
}

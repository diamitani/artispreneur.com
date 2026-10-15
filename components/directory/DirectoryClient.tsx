"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CaretDown,
  CaretUp,
  Copy,
  DownloadSimple,
  Envelope,
  Funnel,
  Lock,
  MagnifyingGlass,
  MapPin,
  Phone,
  Rows,
  SealCheck,
  SquaresFour,
  Star,
  X,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { canonicalCategory, type DirectoryFacets } from "@/lib/directory";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";

/** DB-shaped directory row (flat contacts on the authed tier). */
export interface DirectoryRow {
  id: string;
  name: string;
  category: string;
  city: string | null;
  state: string | null;
  genre: string[];
  url: string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
  description: string | null;
  verified: boolean;
  verification_status: string;
}

interface DirectoryClientProps {
  initialResults: DirectoryRow[];
  initialTotal: number;
  facets: DirectoryFacets;
  /** public = anon; paid = any signed-in account with contacts + CSV */
  tier: "public" | "paid";
  /** Optional category from ?category= URL (server-hydrated). */
  initialCategory?: string;
  /** Where listing detail pages live: /directory (public) or /app/shop/directory (in-app). */
  basePath?: string;
}

type SortKey = "name" | "category" | "city" | "region";
type SortDir = "asc" | "desc";
type ViewMode = "cards" | "table";

const PAGE_SIZE = 24;
const SAVED_KEY = "ap-directory-saved";
const VIEW_KEY = "ap-directory-view";

/** Per-category tints: avatar tile + chip + rail dot, so the list scans at a glance. */
const CATEGORY_TONES: Record<string, { chip: string; dot: string }> = {
  Radio: { chip: "bg-amber-100 text-amber-900", dot: "bg-amber-500" },
  Playlists: { chip: "bg-emerald-100 text-emerald-900", dot: "bg-emerald-500" },
  Venues: { chip: "bg-violet-100 text-violet-900", dot: "bg-violet-500" },
  Newspapers: { chip: "bg-stone-200 text-stone-800", dot: "bg-stone-500" },
  "Music Blogs": { chip: "bg-orange-100 text-orange-900", dot: "bg-orange-500" },
  Podcasts: { chip: "bg-rose-100 text-rose-900", dot: "bg-rose-500" },
  Reviewers: { chip: "bg-teal-100 text-teal-900", dot: "bg-teal-500" },
  Magazines: { chip: "bg-indigo-100 text-indigo-900", dot: "bg-indigo-500" },
  Press: { chip: "bg-brand/10 text-brand", dot: "bg-brand" },
};
const FALLBACK_TONE = { chip: "bg-brand/10 text-brand", dot: "bg-brand" };

function tone(raw: string) {
  return CATEGORY_TONES[canonicalCategory(raw)] ?? FALLBACK_TONE;
}

const STATUS_STYLES: Record<string, { dot: string; label: string }> = {
  valid: { dot: "bg-success", label: "Valid" },
  unchecked: { dot: "bg-ink-faint/60", label: "Unchecked" },
  invalid: { dot: "bg-danger", label: "Invalid" },
  bounced: { dot: "bg-danger", label: "Bounced" },
};

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

/** Numbered pagination items: 1 2 … 5 6 7 … 5545 5546 */
function pageItems(page: number, pageCount: number): (number | "gap")[] {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const keep = new Set<number>([1, 2, page - 1, page, page + 1, pageCount - 1, pageCount]);
  const nums = Array.from(keep)
    .filter((n) => n >= 1 && n <= pageCount)
    .sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  let prev = 0;
  for (const n of nums) {
    if (n - prev > 1) out.push("gap");
    out.push(n);
    prev = n;
  }
  return out;
}

function locationOf(r: DirectoryRow): string {
  return [r.city, r.state].filter(Boolean).join(", ") || "—";
}

function initialsOf(name: string): string {
  const words = name.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
  if (words.length === 0) return "•";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function Avatar({ row, size = "md" }: { row: DirectoryRow; size?: "md" | "lg" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-xl font-display font-bold",
        size === "lg" ? "h-12 w-12 text-base" : "h-10 w-10 text-sm",
        tone(row.category).chip,
      )}
    >
      {initialsOf(row.name)}
    </span>
  );
}

function StatusPill({ status }: { status: string }) {
  const s = STATUS_STYLES[status] ?? STATUS_STYLES.unchecked;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-soft">
      <span className={cn("h-2 w-2 rounded-full", s.dot)} aria-hidden />
      {STATUS_STYLES[status] ? s.label : status}
    </span>
  );
}

export function DirectoryClient({
  initialResults,
  initialTotal,
  facets,
  tier,
  initialCategory,
  basePath = "/directory",
}: DirectoryClientProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(
    initialCategory && initialCategory.trim() ? initialCategory.trim() : "All",
  );
  const [state, setState] = useState("All");
  const [genre, setGenre] = useState("All");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [vStatus, setVStatus] = useState("All");
  // Default sort: region-first — US listings surface before UK/international
  // press on this US-artist platform (server orders US states first).
  const [sortKey, setSortKey] = useState<SortKey>("region");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [page, setPage] = useState(1);
  const [view, setView] = useState<ViewMode>("table");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [results, setResults] = useState<DirectoryRow[]>(initialResults);
  const [total, setTotal] = useState(initialTotal);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [exportMsg, setExportMsg] = useState("");
  const [bulkMsg, setBulkMsg] = useState("");

  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const debouncedQuery = useDebounced(query.trim(), 350);
  const firstLoad = useRef(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_KEY);
      if (raw) setSaved(new Set(JSON.parse(raw) as string[]));
      const v = localStorage.getItem(VIEW_KEY);
      if (v === "cards" || v === "table") setView(v);
      else if (window.innerWidth < 1024) setView("cards"); // table needs room
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(Array.from(saved)));
    } catch {
      /* ignore */
    }
  }, [saved]);

  const chooseView = (v: ViewMode) => {
    setView(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {
      /* ignore */
    }
  };

  const fetchResults = useCallback(async () => {
    const params = new URLSearchParams();
    if (debouncedQuery) params.set("q", debouncedQuery);
    if (category !== "All") params.set("category", category);
    if (state !== "All") params.set("state", state);
    if (genre !== "All") params.set("genre", genre);
    if (verifiedOnly) params.set("verified", "true");
    if (vStatus !== "All") params.set("verification_status", vStatus);
    params.set("sort", sortKey);
    params.set("dir", sortDir);
    params.set("limit", String(PAGE_SIZE));
    params.set("offset", String((page - 1) * PAGE_SIZE));

    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/directory?${params.toString()}`);
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Directory request failed");
      setResults(body.results ?? []);
      setTotal(body.total ?? 0);
      setSelected(new Set());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load results.");
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, category, state, genre, verifiedOnly, vStatus, sortKey, sortDir, page]);

  useEffect(() => {
    if (firstLoad.current) {
      firstLoad.current = false;
      return; // first page already rendered server-side
    }
    void fetchResults();
  }, [fetchResults]);

  // Reset to page 1 whenever a filter changes.
  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, category, state, genre, verifiedOnly, vStatus, sortKey, sortDir]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const toggleSaved = (id: string) =>
    setSaved((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleSelected = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = () =>
    setSelected((prev) =>
      prev.size === results.length && results.length > 0 ? new Set() : new Set(results.map((r) => r.id)),
    );

  const saveSelected = () => {
    setSaved((prev) => new Set([...Array.from(prev), ...Array.from(selected)]));
    setBulkMsg(`Saved ${selected.size} ${selected.size === 1 ? "listing" : "listings"}.`);
  };

  async function copySelectedEmails() {
    const emails = results
      .filter((r) => selected.has(r.id) && r.contact_email)
      .map((r) => r.contact_email as string);
    if (emails.length === 0) {
      setBulkMsg("None of the selected listings has an email on file.");
      return;
    }
    try {
      await navigator.clipboard.writeText(emails.join(", "));
      setBulkMsg(`Copied ${emails.length} ${emails.length === 1 ? "email" : "emails"}.`);
    } catch {
      setBulkMsg("Couldn't copy — your browser blocked clipboard access.");
    }
  }

  async function exportCsv() {
    setExportMsg("");
    const params = new URLSearchParams();
    if (debouncedQuery) params.set("q", debouncedQuery);
    if (category !== "All") params.set("category", category);
    if (state !== "All") params.set("state", state);
    if (genre !== "All") params.set("genre", genre);
    params.set("sort", sortKey);
    params.set("dir", sortDir);
    try {
      const res = await fetch(`/api/directory/export?${params.toString()}`);
      if (res.status === 401) {
        setExportMsg("Sign in to export directory contacts.");
        return;
      }
      if (!res.ok) throw new Error("Export failed — try again.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `artispreneur-directory-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setExportMsg(`Exported ${res.headers.get("x-export-rows") ?? ""} rows.`.trim());
    } catch {
      setExportMsg("Export failed — try again.");
    }
  }

  const savedHere = useMemo(() => results.filter((r) => saved.has(r.id)).length, [results, saved]);

  const activeFilters: Array<{ key: string; label: string; onClear: () => void }> = [];
  if (debouncedQuery) activeFilters.push({ key: "q", label: `“${debouncedQuery}”`, onClear: () => setQuery("") });
  if (category !== "All") activeFilters.push({ key: "category", label: category, onClear: () => setCategory("All") });
  if (state !== "All") activeFilters.push({ key: "state", label: state, onClear: () => setState("All") });
  if (genre !== "All") activeFilters.push({ key: "genre", label: genre, onClear: () => setGenre("All") });
  if (verifiedOnly) activeFilters.push({ key: "verified", label: "Verified only", onClear: () => setVerifiedOnly(false) });
  if (vStatus !== "All") activeFilters.push({ key: "vstatus", label: `Status: ${vStatus}`, onClear: () => setVStatus("All") });
  if (debouncedQuery)
    activeFilters.push({ key: "q", label: `“${debouncedQuery}”`, onClear: () => setQuery("") });
  if (category !== "All")
    activeFilters.push({ key: "category", label: category, onClear: () => setCategory("All") });
  if (state !== "All")
    activeFilters.push({ key: "state", label: state, onClear: () => setState("All") });
  if (genre !== "All")
    activeFilters.push({ key: "genre", label: genre, onClear: () => setGenre("All") });
  if (verifiedOnly)
    activeFilters.push({ key: "verified", label: "Source-marked only", onClear: () => setVerifiedOnly(false) });
  if (vStatus !== "All")
    activeFilters.push({ key: "vstatus", label: `Status: ${vStatus}`, onClear: () => setVStatus("All") });

  const clearAllFilters = () => {
    setQuery("");
    setCategory("All");
    setState("All");
    setGenre("All");
    setVerifiedOnly(false);
    setVStatus("All");
  };

  const sortLabel: Record<SortKey, string> = {
    region: "US first",
    name: "Name",
    category: "Category",
    city: "Location",
  };

  const selectClass =
    "w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";
  const railLabel = "mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint";

  const sortIcon = (key: SortKey) =>
    sortKey === key ? (
      sortDir === "asc" ? <CaretUp className="h-3 w-3" weight="bold" aria-hidden /> : <CaretDown className="h-3 w-3" weight="bold" aria-hidden />
    ) : null;

  const rail = (
    <div className="space-y-6">
      <div>
        <p className={railLabel}>Category</p>
        <ul className="space-y-0.5">
          <li>
  return (
    <div>
      <p className="mb-4 text-sm text-ink-soft">
        Source-marked is an imported flag, not independent verification. Machine
        checks do not prove contact ownership or email delivery. Legacy bounced
        statuses may reflect DNS or website failures, not an actual email bounce.
      </p>
      {/* Prominent search */}
      <div className="rounded-ap border border-line bg-card p-6 shadow-ap">
        <label htmlFor="directory-search" className="sr-only">
          Search the directory
        </label>
        <input
          id="directory-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search the Rolodex — venue, blog, curator, city…"
          className="w-full rounded-ap border border-line bg-bg px-5 py-4 text-lg text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
        />
        {/* Faceted filters */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="filter-category" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-ink-faint">
              Category
            </label>
            <select id="filter-category" value={category} onChange={(e) => setCategory(e.target.value)} className={selectClass}>
              <option value="All">All categories</option>
              {facets.categories.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.value} ({c.count.toLocaleString()})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-state" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-ink-faint">
              State / region
            </label>
            <select id="filter-state" value={state} onChange={(e) => setState(e.target.value)} className={selectClass}>
              <option value="All">All regions</option>
              {facets.states.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.value} ({s.count.toLocaleString()})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-genre" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-ink-faint">
              Genre
            </label>
            <select id="filter-genre" value={genre} onChange={(e) => setGenre(e.target.value)} className={selectClass}>
              <option value="All">All genres</option>
              {facets.genres.slice(0, 60).map((g) => (
                <option key={g.value} value={g.value}>
                  {g.value} ({g.count.toLocaleString()})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-vstatus" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-ink-faint">
              Machine-check status
            </label>
            <select id="filter-vstatus" value={vStatus} onChange={(e) => setVStatus(e.target.value)} className={selectClass}>
              <option value="All">Any status</option>
              <option value="valid">Valid</option>
              <option value="unchecked">Unchecked</option>
              <option value="invalid">Invalid</option>
              <option value="bounced">Legacy bounced status</option>
            </select>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setVerifiedOnly((v) => !v)}
            aria-pressed={verifiedOnly}
            className={cn(
              "rounded-ap border px-4 py-2.5 text-sm font-medium transition-colors",
              verifiedOnly
                ? "border-gold bg-gold-soft text-ink"
                : "border-line bg-bg text-ink-soft hover:border-gold",
            )}
          >
            Source-marked only
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="rounded-ap bg-ink px-4 py-2.5 text-sm font-semibold text-bg transition-colors hover:bg-brand"
          >
            Export CSV
          </button>
          <span className="text-xs text-ink-faint" aria-live="polite">
            {savedList.length > 0 ? `${savedList.length} saved on this page · ` : ""}
            {exportMsg}
          </span>
        </div>
        <p className="mt-3 text-xs text-ink-faint">Browse and search stay free ({DIRECTORY_TOTAL_LABEL}+ listings). Sign in for contacts and CSV at no extra cost.</p>
</div>

      {/* Active filter chips */}
      {activeFilters.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2" aria-live="polite">
          <span className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
            Filters
          </span>
          {activeFilters.map((f) => (
            <button
              type="button"
              onClick={() => setCategory("All")}
              aria-pressed={category === "All"}
              className={cn(
                "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors",
                category === "All" ? "bg-ink font-semibold text-white" : "text-ink-soft hover:bg-muted hover:text-ink",
              )}
            >
              <span>All listings</span>
              <span className={cn("text-xs tabular-nums", category === "All" ? "text-white/70" : "text-ink-faint")}>
                {DIRECTORY_TOTAL_LABEL}
              </span>
            </button>
          </li>
          {facets.categories.map((c) => {
            const on = category === c.value;
            return (
              <li key={c.value}>
                <button
                  type="button"
                  onClick={() => setCategory(c.value)}
                  aria-pressed={on}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors",
                    on ? "bg-ink font-semibold text-white" : "text-ink-soft hover:bg-muted hover:text-ink",
                  )}
                >
                  <span className={cn("h-2 w-2 shrink-0 rounded-full", tone(c.value).dot)} aria-hidden />
                  <span className="min-w-0 flex-1 truncate text-left">{c.value}</span>
                  <span className={cn("text-xs tabular-nums", on ? "text-white/70" : "text-ink-faint")}>
                    {c.count.toLocaleString()}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div>
        <label htmlFor="filter-state" className={railLabel}>State / region</label>
        <select id="filter-state" value={state} onChange={(e) => setState(e.target.value)} className={selectClass}>
          <option value="All">All regions</option>
          {facets.states.map((s) => (
            <option key={s.value} value={s.value}>
              {s.value} ({s.count.toLocaleString()})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-genre" className={railLabel}>Genre</label>
        <select id="filter-genre" value={genre} onChange={(e) => setGenre(e.target.value)} className={selectClass}>
          <option value="All">All genres</option>
          {facets.genres.slice(0, 60).map((g) => (
            <option key={g.value} value={g.value}>
              {g.value} ({g.count.toLocaleString()})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-vstatus" className={railLabel}>Email status</label>
        <select id="filter-vstatus" value={vStatus} onChange={(e) => setVStatus(e.target.value)} className={selectClass}>
          <option value="All">Any status</option>
          <option value="valid">Valid</option>
          <option value="unchecked">Unchecked</option>
          <option value="invalid">Invalid</option>
          <option value="bounced">Bounced</option>
        </select>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={verifiedOnly}
        onClick={() => setVerifiedOnly((v) => !v)}
        className="flex w-full items-center justify-between rounded-lg border border-line bg-bg px-3 py-2.5 text-sm font-medium text-ink transition-colors hover:border-gold"
      >
        <span className="inline-flex items-center gap-2">
          <SealCheck className="h-4 w-4 text-gold-ink" weight="fill" aria-hidden />
          Verified only
        </span>
        <span
          className={cn(
            "relative h-5 w-9 rounded-full transition-colors",
            verifiedOnly ? "bg-brand" : "bg-line",
          )}
          aria-hidden
        >
          <span
            className={cn(
              "absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all",
              verifiedOnly ? "left-[18px]" : "left-0.5",
            )}
          />
        </span>
      </button>
    </div>
  );

  return (
    <div className="grid gap-5 lg:grid-cols-[250px_minmax(0,1fr)] lg:items-start">
      {/* ---------- Filter rail ---------- */}
      <aside aria-label="Filters" className="lg:sticky lg:top-20">
        <button
          type="button"
          onClick={() => setFiltersOpen((o) => !o)}
          aria-expanded={filtersOpen}
          className="flex w-full items-center justify-between rounded-xl border border-line bg-card px-4 py-3 text-sm font-semibold text-ink shadow-sm lg:hidden"
        >
          <span className="inline-flex items-center gap-2">
            <Funnel className="h-4 w-4" aria-hidden /> Filters
            {activeFilters.length > 0 && (
              <span className="rounded-full bg-brand px-2 py-0.5 text-[11px] text-white">{activeFilters.length}</span>
            )}
          </span>
          <CaretDown className={cn("h-4 w-4 transition-transform", filtersOpen && "rotate-180")} aria-hidden />
        </button>
        <div
          className={cn(
            "rounded-2xl border border-line bg-card p-4 shadow-sm",
            filtersOpen ? "mt-3 block" : "hidden",
            "lg:mt-0 lg:block",
          )}
        >
          {rail}
        </div>
      </aside>

      {/* ---------- Main column ---------- */}
      <section className="min-w-0 space-y-3" aria-label="Directory results">
        {/* Toolbar */}
        <div className="rounded-2xl border border-line bg-card p-3 shadow-sm">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
            <div className="relative min-w-0 flex-1">
              <label htmlFor="directory-search" className="sr-only">
                Search the directory
              </label>
              <MagnifyingGlass className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-faint" aria-hidden />
              <input
                id="directory-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search venues, blogs, curators, cities…"
                className="w-full rounded-xl border border-line bg-bg py-2.5 pl-11 pr-3 text-sm text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="directory-sort" className="sr-only">
                Sort listings
              </label>
              <select
                id="directory-sort"
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as SortKey)}
                className="rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
              >
                {(Object.keys(sortLabel) as SortKey[]).map((k) => (
                  <option key={k} value={k}>
                    Sort: {sortLabel[k]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
                aria-label={sortDir === "asc" ? "Sort descending" : "Sort ascending"}
                className="rounded-lg border border-line bg-bg px-3 py-2 text-sm font-medium text-ink-soft transition-colors hover:border-brand"
              >
                {sortDir === "asc" ? "A–Z" : "Z–A"}
              </button>
              <div className="flex rounded-lg border border-line bg-bg p-0.5" role="group" aria-label="Change view">
                <button
                  type="button"
                  onClick={() => chooseView("table")}
                  aria-pressed={view === "table"}
                  aria-label="Table view"
                  className={cn(
                    "rounded-md p-2 transition-colors",
                    view === "table" ? "bg-ink text-white" : "text-ink-soft hover:text-ink",
                  )}
                >
                  <Rows className="h-4 w-4" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => chooseView("cards")}
                  aria-pressed={view === "cards"}
                  aria-label="Card view"
                  className={cn(
                    "rounded-md p-2 transition-colors",
                    view === "cards" ? "bg-ink text-white" : "text-ink-soft hover:text-ink",
                  )}
                >
                  <SquaresFour className="h-4 w-4" aria-hidden />
                </button>
              </div>
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-2 rounded-lg bg-brand px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-deep"
              >
                <DownloadSimple className="h-4 w-4" aria-hidden />
                Export CSV
              </button>
            </div>
          </div>

          {(activeFilters.length > 0 || exportMsg) && (
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3" aria-live="polite">
              {activeFilters.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={f.onClear}
                  className="group inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand/5 py-1 pl-3 pr-1.5 text-xs font-medium text-ink transition-colors hover:border-brand/60"
                  aria-label={`Remove filter ${f.label}`}
                >
                  {f.label}
                  <span className="grid h-4 w-4 place-items-center rounded-full bg-brand/10 text-brand group-hover:bg-brand group-hover:text-white">
                    <X className="h-2.5 w-2.5" weight="bold" aria-hidden />
                  </span>
                </button>
              ))}
              {activeFilters.length > 0 && (
                <button type="button" onClick={clearAllFilters} className="text-xs font-semibold text-brand hover:underline">
                  Clear all
                </button>
              )}
              {exportMsg && <span className="ml-auto text-xs text-ink-soft">{exportMsg}</span>}
            </div>
          )}
        </div>

        {/* Result meta / bulk bar */}
        {selected.size > 0 ? (
          <div
            className="flex flex-wrap items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm text-white shadow-ap"
            role="region"
            aria-label="Bulk actions"
          >
            <span className="font-semibold">{selected.size} selected</span>
            <span className="mx-1 hidden h-4 w-px bg-white/25 sm:block" aria-hidden />
            <button
              type="button"
              onClick={saveSelected}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-white/20"
            >
              <Star className="h-3.5 w-3.5" weight="fill" aria-hidden /> Save
            </button>
            {tier === "paid" && (
              <button
                type="button"
                onClick={copySelectedEmails}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-white/20"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden /> Copy emails
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSelected(new Set());
                setBulkMsg("");
              }}
              className="ml-auto text-xs font-semibold text-white/70 hover:text-white"
            >
              Clear selection
            </button>
            {bulkMsg && (
              <span className="basis-full text-xs text-gold" aria-live="polite">
                {bulkMsg}
              </span>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <p className="text-sm text-ink-soft" aria-live="polite">
              <span className="font-semibold text-ink">{loading ? "Searching…" : total.toLocaleString()}</span>
              {!loading && " listings"}
              {savedHere > 0 && <span className="ml-2 text-ink-faint">· {savedHere} saved on this page</span>}
            </p>
            <p className="text-xs text-ink-faint">
              {tier === "paid" ? (
                <span className="font-semibold text-brand">Contacts + CSV included with your account</span>
              ) : (
                <>
                  Browse free.{" "}
                  <Link href="/signup?next=/directory" className="font-semibold text-brand hover:underline">
                    Sign up
                  </Link>{" "}
                  to view contacts and export CSV.
                </>
              )}
            </p>
          </div>
        )}

        {error && (
          <p className="rounded-xl border border-brand/30 bg-brand/5 p-4 text-sm text-brand" role="alert">
            {error}
          </p>
        )}

        <div aria-busy={loading} className={cn("transition-opacity", loading && "opacity-60")}>
          {view === "cards" ? (
            <ul className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {results.map((r) => (
                <li key={r.id}>
                  <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-sm transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-ap-lg">
                    <div className={cn("h-1", tone(r.category).dot)} aria-hidden />
                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-start gap-3">
                        <Avatar row={r} size="lg" />
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate font-display text-base font-bold leading-snug text-ink">
                            <Link href={`${basePath}/${r.id}`} className="hover:text-brand hover:underline">
                              {r.name}
                            </Link>
                          </h3>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-faint">
                            <MapPin className="h-3 w-3 shrink-0" aria-hidden />
                            <span className="truncate">{locationOf(r)}</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleSaved(r.id)}
                          aria-label={saved.has(r.id) ? `Remove ${r.name} from saved` : `Save ${r.name}`}
                          aria-pressed={saved.has(r.id)}
                          className={cn(
                            "rounded-md p-1 transition-colors",
                            saved.has(r.id) ? "text-gold-ink" : "text-ink-faint hover:text-gold-ink",
                          )}
                        >
                          <Star className="h-5 w-5" weight={saved.has(r.id) ? "fill" : "regular"} aria-hidden />
                        </button>
                      </div>
      {view === "cards" ? (
        /* Card grid */
        <div className="mt-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((r) => (
              <article
                key={r.id}
                className="flex flex-col rounded-ap border border-line bg-card p-5 shadow-ap transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lg"
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider",
                      categoryStyle(r.category),
                    )}
                  >
                    {canonicalCategory(r.category)}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleSaved(r.id)}
                    aria-label={saved.has(r.id) ? `Remove ${r.name} from saved` : `Save ${r.name}`}
                    aria-pressed={saved.has(r.id)}
                    className={cn(
                      "text-xl leading-none transition-colors",
                      saved.has(r.id) ? "text-gold-ink" : "text-ink-faint hover:text-gold-ink",
                    )}
                  >
                    ★
                  </button>
                </div>

                <h3 className="mt-3 font-display text-lg font-bold leading-snug text-ink">
                  <Link href={`${basePath}/${r.id}`} className="hover:text-brand hover:underline">
                    {r.name}
                  </Link>
                </h3>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                  {r.verified && (
                    <span className="rounded-full bg-gold-soft px-2 py-0.5 font-semibold text-ink">
                      Source-marked
                    </span>
                  )}
                  <span className="text-ink-faint">{locationOf(r)}</span>
                </div>

                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider",
                            tone(r.category).chip,
                          )}
                        >
                          {canonicalCategory(r.category)}
                        </span>
                        {r.verified && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-gold-soft px-2 py-0.5 text-[11px] font-semibold text-gold-ink">
                            <SealCheck className="h-3 w-3" weight="fill" aria-hidden /> Verified
                          </span>
                        )}
                        {r.genre?.slice(0, 2).map((g) => (
                          <span key={g} className="rounded-full border border-line bg-bg px-2 py-0.5 text-[11px] font-medium text-ink-soft">
                            {g}
                          </span>
                        ))}
                      </div>

                      {r.description && <p className="mt-3 line-clamp-2 flex-1 text-sm text-ink-soft">{r.description}</p>}

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
                        {tier === "paid" ? (
                          <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-ink-soft">
                            <Envelope className="h-3.5 w-3.5 shrink-0 text-ink-faint" aria-hidden />
                            <span className="truncate">{r.contact_email ?? r.contact_phone ?? "No contact on file"}</span>
                          </span>
                        ) : (
                          <Link href="/signup?next=/directory" className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline">
                            <Lock className="h-3.5 w-3.5" aria-hidden /> Sign in for contacts
                          </Link>
                        )}
                        <Link
                          href={`${basePath}/${r.id}`}
                          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-ink-soft group-hover:text-brand"
                        >
                          Details <ArrowRight className="h-3 w-3" aria-hidden />
                        </Link>
                      </div>
                    </div>
                  </article>
                </li>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-4">
                  {tier === "paid" ? (
                    <span className="min-w-0 truncate text-xs text-ink-soft">
                      {r.contact_email ?? r.contact_phone ?? "—"}
                    </span>
                  ) : (
                    <Link
                      href="/signup?next=/directory"
                      className="text-xs font-semibold text-brand hover:underline"
                    >
                      🔒 Sign in for contacts
                    </Link>
                  )}
                  <Link
                    href={`${basePath}/${r.id}`}
                    className="shrink-0 text-xs font-semibold text-ink-soft hover:text-brand"
                  >
                    Details →
                  </Link>
                </div>
              </article>
            ))}
          </div>
          {!loading && results.length === 0 && (
            <p className="rounded-ap border border-line bg-card p-8 text-center text-ink-soft">
              Nothing matches. Loosen a filter or two — the Rolodex is deep.
            </p>
          )}
          {loading && (
            <p className="rounded-ap border border-line bg-card p-8 text-center text-ink-soft">
              Searching the Rolodex…
            </p>
          )}
        </div>
      ) : (
        /* Sortable table */
        <div className="mt-4 overflow-x-auto rounded-ap border border-line bg-card shadow-ap">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-elevated text-xs uppercase tracking-wider text-ink-faint">
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all visible listings"
                    checked={results.length > 0 && selected.size === results.length}
                    onChange={toggleAll}
                    className="size-4 accent-[#c0272d]"
                  />
                </th>
                <th className="px-4 py-3">
                  <button type="button" onClick={() => toggleSort("name")} className="font-semibold hover:text-brand">
                    Name{sortIndicator("name")}
                  </button>
                </th>
                <th className="px-4 py-3">
                  <button type="button" onClick={() => toggleSort("category")} className="font-semibold hover:text-brand">
                    Category{sortIndicator("category")}
                  </button>
                </th>
                <th className="px-4 py-3">
                  <button type="button" onClick={() => toggleSort("city")} className="font-semibold hover:text-brand">
                    Location{sortIndicator("city")}
                  </button>
                </th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Status</th>
                <th className="w-16 px-4 py-3 text-right">Save</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.id} className="border-b border-line last:border-0 hover:bg-muted/50">
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${r.name}`}
                      checked={selected.has(r.id)}
                      onChange={() => toggleSelected(r.id)}
                      className="size-4 accent-[#c0272d]"
                    />
                  </td>
                  <td className="px-4 py-3 font-semibold text-ink">
                    <Link href={`${basePath}/${r.id}`} className="hover:text-brand hover:underline">
                      {r.name}
                    </Link>
                    {r.verified && (
                      <span className="ml-2 rounded-full bg-gold-soft px-2 py-0.5 text-xs font-semibold text-ink">
                        Source-marked
                      </span>
                    )}
                    {r.description && (
                      <span className="mt-1 line-clamp-2 block max-w-xs text-xs font-normal text-ink-faint">
                        {r.description}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-ink-soft">{canonicalCategory(r.category)}</td>
                  <td className="px-4 py-3 text-ink-soft">{locationOf(r)}</td>
                  <td className="px-4 py-3 text-xs">
                    {tier === "paid" ? (
                      <span className="block max-w-[220px] break-words text-ink-soft">
                        {r.contact_email && <span className="block">{r.contact_email}</span>}
                        {r.contact_phone && <span className="block">{r.contact_phone}</span>}
                        {!r.contact_email && !r.contact_phone && <span className="text-ink-faint">—</span>}
                      </span>
                    ) : (
                      <Link
                        href="/signup?next=/directory"
                        className="font-semibold text-brand hover:underline"
                      >
                        🔒 Sign in
                      </Link>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-faint">
                    <span className={cn(
                      "rounded-full px-2 py-0.5 font-medium",
                      r.verification_status === "valid" && "bg-green-100 text-green-800",
                      r.verification_status === "bounced" && "bg-red-100 text-red-800",
                      r.verification_status === "invalid" && "bg-red-100 text-red-800",
                      r.verification_status === "unchecked" && "bg-elevated text-ink-faint",
                    )}>
                      {r.verification_status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSaved(r.id)}
                      aria-label={saved.has(r.id) ? `Remove ${r.name} from saved` : `Save ${r.name}`}
                      aria-pressed={saved.has(r.id)}
                      className={cn(
                        "text-xl transition-colors",
                        saved.has(r.id) ? "text-gold-ink" : "text-ink-faint hover:text-gold-ink",
                      )}
                    >
                      ★
                    </button>
                  </td>
                </tr>
              ))}
            </ul>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-line bg-muted text-[11px] uppercase tracking-[0.12em] text-ink-faint">
                      <th className="w-10 px-4 py-3">
                        <input
                          type="checkbox"
                          aria-label="Select all visible listings"
                          checked={results.length > 0 && selected.size === results.length}
                          onChange={toggleAll}
                          className="size-4 accent-[#c0272d]"
                        />
                      </th>
                      <th className="px-3 py-3" aria-sort={sortKey === "name" ? (sortDir === "asc" ? "ascending" : "descending") : "none"}>
                        <button type="button" onClick={() => toggleSort("name")} className="inline-flex items-center gap-1 font-semibold uppercase tracking-[0.12em] hover:text-brand">
                          Contact {sortIcon("name")}
                        </button>
                      </th>
                      <th className="px-3 py-3" aria-sort={sortKey === "category" ? (sortDir === "asc" ? "ascending" : "descending") : "none"}>
                        <button type="button" onClick={() => toggleSort("category")} className="inline-flex items-center gap-1 font-semibold uppercase tracking-[0.12em] hover:text-brand">
                          Category {sortIcon("category")}
                        </button>
                      </th>
                      <th className="hidden px-3 py-3 2xl:table-cell" aria-sort={sortKey === "city" ? (sortDir === "asc" ? "ascending" : "descending") : "none"}>
                        <button type="button" onClick={() => toggleSort("city")} className="inline-flex items-center gap-1 font-semibold uppercase tracking-[0.12em] hover:text-brand">
                          Location {sortIcon("city")}
                        </button>
                      </th>
                      <th className="px-3 py-3 font-semibold">Reach</th>
                      <th className="hidden px-3 py-3 font-semibold 2xl:table-cell">Status</th>
                      <th className="w-24 px-3 py-3 text-right font-semibold">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((r) => {
                      const isSel = selected.has(r.id);
                      return (
                        <tr
                          key={r.id}
                          className={cn(
                            "border-b border-line transition-colors last:border-0 hover:bg-gold-soft/40",
                            isSel && "bg-brand/5 hover:bg-brand/10",
                          )}
                        >
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              aria-label={`Select ${r.name}`}
                              checked={isSel}
                              onChange={() => toggleSelected(r.id)}
                              className="size-4 accent-[#c0272d]"
                            />
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-3">
                              <Avatar row={r} />
                              <div className="min-w-0">
                                <p className="flex items-center gap-1.5 font-semibold text-ink">
                                  <Link href={`${basePath}/${r.id}`} className="truncate hover:text-brand hover:underline">
                                    {r.name}
                                  </Link>
                                  {r.verified && (
                                    <SealCheck className="h-4 w-4 shrink-0 text-gold-ink" weight="fill" aria-label="Verified" />
                                  )}
                                </p>
                                <p className="mt-0.5 line-clamp-1 max-w-xs text-xs text-ink-faint">
                                  <span className="2xl:hidden">{locationOf(r)}</span>
                                  {r.description && <span className="hidden 2xl:inline">{r.description}</span>}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <span
                              className={cn(
                                "inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider",
                                tone(r.category).chip,
                              )}
                            >
                              {canonicalCategory(r.category)}
                            </span>
                          </td>
                          <td className="hidden px-3 py-3 text-ink-soft 2xl:table-cell">{locationOf(r)}</td>
                          <td className="px-3 py-3 text-xs">
                            {tier === "paid" ? (
                              <span className="block max-w-[230px] space-y-0.5 break-words text-ink-soft">
                                {r.contact_email && (
                                  <span className="flex items-center gap-1.5">
                                    <Envelope className="h-3.5 w-3.5 shrink-0 text-ink-faint" aria-hidden />
                                    <a href={`mailto:${r.contact_email}`} className="truncate hover:text-brand hover:underline">
                                      {r.contact_email}
                                    </a>
                                  </span>
                                )}
                                {r.contact_phone && (
                                  <span className="flex items-center gap-1.5">
                                    <Phone className="h-3.5 w-3.5 shrink-0 text-ink-faint" aria-hidden />
                                    {r.contact_phone}
                                  </span>
                                )}
                                {!r.contact_email && !r.contact_phone && <span className="text-ink-faint">—</span>}
                                <span className="block pt-0.5 2xl:hidden">
                                  <StatusPill status={r.verification_status} />
                                </span>
                              </span>
                            ) : (
                              <Link href="/signup?next=/directory" className="inline-flex items-center gap-1.5 font-semibold text-brand hover:underline">
                                <Lock className="h-3.5 w-3.5" aria-hidden /> Sign in
                              </Link>
                            )}
                          </td>
                          <td className="hidden px-3 py-3 2xl:table-cell">
                            <StatusPill status={r.verification_status} />
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => toggleSaved(r.id)}
                                aria-label={saved.has(r.id) ? `Remove ${r.name} from saved` : `Save ${r.name}`}
                                aria-pressed={saved.has(r.id)}
                                className={cn(
                                  "rounded-md p-1.5 transition-colors hover:bg-muted",
                                  saved.has(r.id) ? "text-gold-ink" : "text-ink-faint hover:text-gold-ink",
                                )}
                              >
                                <Star className="h-5 w-5" weight={saved.has(r.id) ? "fill" : "regular"} aria-hidden />
                              </button>
                              <Link
                                href={`${basePath}/${r.id}`}
                                aria-label={`Open ${r.name}`}
                                className="rounded-md p-1.5 text-ink-faint transition-colors hover:bg-muted hover:text-brand"
                              >
                                <ArrowRight className="h-5 w-5" aria-hidden />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {!loading && results.length === 0 && (
            <div className="rounded-2xl border border-dashed border-line bg-card p-10 text-center">
              <p className="font-display text-lg font-bold text-ink">Nothing matches</p>
              <p className="mt-1 text-sm text-ink-soft">Loosen a filter or two — the directory is deep.</p>
              {activeFilters.length > 0 && (
                <button type="button" onClick={clearAllFilters} className="mt-4 text-sm font-semibold text-brand hover:underline">
                  Clear all filters
                </button>
              )}
            </div>
          )}
        </div>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-1 pt-1">
          <p className="text-xs text-ink-faint">
            Page {page.toLocaleString()} of {pageCount.toLocaleString()} · {Math.min(page * PAGE_SIZE, total).toLocaleString()} of{" "}
            {total.toLocaleString()} shown
          </p>
          <nav className="flex flex-wrap items-center gap-1" aria-label="Directory pages">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-line bg-card px-3 py-2 text-sm font-medium text-ink-soft transition-colors hover:border-brand disabled:opacity-40"
              aria-label="Previous page"
            >
              ← Prev
            </button>
            {pageItems(page, pageCount).map((it, i) =>
              it === "gap" ? (
                <span key={`gap-${i}`} className="px-1 text-sm text-ink-faint" aria-hidden="true">
                  …
                </span>
              ) : (
                <button
                  key={it}
                  type="button"
                  disabled={loading}
                  onClick={() => setPage(it)}
                  aria-label={`Page ${it}`}
                  aria-current={it === page ? "page" : undefined}
                  className={cn(
                    "min-w-9 rounded-lg border px-2 py-2 text-sm font-medium transition-colors disabled:opacity-40",
                    it === page
                      ? "border-brand bg-brand font-semibold text-white"
                      : "border-line bg-card text-ink-soft hover:border-brand",
                  )}
                >
                  {it.toLocaleString()}
                </button>
              ),
            )}
            <button
              type="button"
              disabled={page >= pageCount || loading}
              onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
              className="rounded-lg border border-line bg-card px-3 py-2 text-sm font-medium text-ink-soft transition-colors hover:border-brand disabled:opacity-40"
              aria-label="Next page"
            >
              Next →
            </button>
          </nav>
        </div>

        <p className="px-1 text-xs text-ink-faint">
          Saved stars stay in your browser until Workspace sync ships.
        </p>
      </section>
    </div>
  );
                      }

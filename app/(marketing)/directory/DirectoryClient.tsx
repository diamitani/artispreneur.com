"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CheckoutButton } from "@/components/billing/CheckoutButton";
import {
  DIRECTORY_DOWNLOAD_SLUG,
  DIRECTORY_DOWNLOAD_PRICE_CENTS,
  formatPriceCents,
} from "@/lib/products";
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
  /** public = anon; free = signed-in free tier; paid = All-Access/Label contacts+CSV */
  tier: "public" | "free" | "paid";
  /** Optional category from ?category= URL (server-hydrated). */
  initialCategory?: string;
}

type SortKey = "name" | "category" | "city" | "region";
type SortDir = "asc" | "desc";
type ViewMode = "cards" | "table";

const PAGE_SIZE = 24;
const SAVED_KEY = "ap-directory-saved";
const VIEW_KEY = "ap-directory-view";

/** Subtle per-category pill tints so the grid scans at a glance. */
const CATEGORY_STYLES: Record<string, string> = {
  Radio: "bg-amber-100 text-amber-900",
  Playlists: "bg-emerald-100 text-emerald-900",
  Venues: "bg-violet-100 text-violet-900",
  Newspapers: "bg-stone-200 text-stone-800",
  "Music Blogs": "bg-orange-100 text-orange-900",
  Podcasts: "bg-rose-100 text-rose-900",
  Reviewers: "bg-teal-100 text-teal-900",
  Magazines: "bg-indigo-100 text-indigo-900",
  Press: "bg-brand/10 text-brand",
};

function categoryStyle(raw: string): string {
  return CATEGORY_STYLES[canonicalCategory(raw)] ?? "bg-brand/10 text-brand";
}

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
  if (pageCount <= 7)
    return Array.from({ length: pageCount }, (_, i) => i + 1);
  const keep = new Set<number>([
    1,
    2,
    page - 1,
    page,
    page + 1,
    pageCount - 1,
    pageCount,
  ]);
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

export function DirectoryClient({
  initialResults,
  initialTotal,
  facets,
  tier,
  initialCategory,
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
  const [view, setView] = useState<ViewMode>("cards");

  const [results, setResults] = useState<DirectoryRow[]>(initialResults);
  const [total, setTotal] = useState(initialTotal);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [exportMsg, setExportMsg] = useState("");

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

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_KEY, view);
    } catch {
      /* ignore */
    }
  }, [view]);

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
      prev.size === results.length && results.length > 0
        ? new Set()
        : new Set(results.map((r) => r.id)),
    );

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
        setExportMsg("Sign in first — then unlock CSV with All-Access or a $19.99 download.");
        return;
      }
      if (res.status === 402) {
        setExportMsg("CSV export unlocks with All-Access or a $19.99 one-time download — see Pricing.");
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

  const sortIndicator = (key: SortKey) =>
    sortKey === key ? (sortDir === "asc" ? " ▲" : " ▼") : "";

  const selectClass =
    "w-full rounded-ap border border-line bg-card px-4 py-2.5 text-sm text-ink focus:border-brand focus:outline-none";

  const savedList = useMemo(() => results.filter((r) => saved.has(r.id)), [results, saved]);

  // Active filter chips
  const activeFilters: Array<{ key: string; label: string; onClear: () => void }> = [];
  if (debouncedQuery)
    activeFilters.push({ key: "q", label: `“${debouncedQuery}”`, onClear: () => setQuery("") });
  if (category !== "All")
    activeFilters.push({ key: "category", label: category, onClear: () => setCategory("All") });
  if (state !== "All")
    activeFilters.push({ key: "state", label: state, onClear: () => setState("All") });
  if (genre !== "All")
    activeFilters.push({ key: "genre", label: genre, onClear: () => setGenre("All") });
  if (verifiedOnly)
    activeFilters.push({ key: "verified", label: "Verified only", onClear: () => setVerifiedOnly(false) });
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

  return (
    <div>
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
              Verification
            </label>
            <select id="filter-vstatus" value={vStatus} onChange={(e) => setVStatus(e.target.value)} className={selectClass}>
              <option value="All">Any status</option>
              <option value="valid">Valid</option>
              <option value="unchecked">Unchecked</option>
              <option value="invalid">Invalid</option>
              <option value="bounced">Bounced</option>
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
            ✓ Verified only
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
        <p className="mt-3 text-xs text-ink-faint">
          Browse and search stay free ({DIRECTORY_TOTAL_LABEL}+ listings). Contact details and CSV unlock with{" "}
          <Link href="/pricing" className="font-semibold text-brand hover:underline">
            All-Access
          </Link>{" "}
          ($9.99/mo) or a{" "}
          <span className="font-semibold text-ink">$19.99 one-time directory download</span>.
        </p>
</div>

      {/* Active filter chips */}
      {activeFilters.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2" aria-live="polite">
          <span className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
            Filters
          </span>
          {activeFilters.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={f.onClear}
              className="group inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand/5 py-1 pl-3 pr-2 text-xs font-medium text-ink transition-colors hover:border-brand/60"
              aria-label={`Remove filter ${f.label}`}
            >
              {f.label}
              <span className="inline-flex size-4 items-center justify-center rounded-full bg-brand/10 text-[10px] text-brand group-hover:bg-brand group-hover:text-white">
                ✕
              </span>
            </button>
          ))}
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-xs font-semibold text-brand hover:underline"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Result meta + view/sort controls */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-faint" aria-live="polite">
          {loading ? "Searching…" : `${total.toLocaleString()} listings`}
          {selected.size > 0 && (
            <span className="ml-3 font-semibold text-brand">{selected.size} selected</span>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {/* Sort (drives both views) */}
          <label htmlFor="directory-sort" className="sr-only">
            Sort listings
          </label>
          <select
            id="directory-sort"
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as SortKey)}
            className="rounded-ap border border-line bg-card px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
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
            className="rounded-ap border border-line bg-card px-3 py-2 text-sm text-ink-soft transition-colors hover:border-brand"
          >
            {sortDir === "asc" ? "↑ A–Z" : "↓ Z–A"}
          </button>
          {/* View toggle */}
          <div className="flex rounded-ap border border-line bg-card p-1" role="group" aria-label="Change view">
            <button
              type="button"
              onClick={() => setView("cards")}
              aria-pressed={view === "cards"}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                view === "cards" ? "bg-ink text-bg" : "text-ink-soft hover:text-ink",
              )}
            >
              ▦ Cards
            </button>
            <button
              type="button"
              onClick={() => setView("table")}
              aria-pressed={view === "table"}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                view === "table" ? "bg-ink text-bg" : "text-ink-soft hover:text-ink",
              )}
            >
              ☰ Table
            </button>
          </div>
        </div>
      </div>
      <p className="mt-2 text-xs text-ink-faint">
        {tier === "paid" ? (
          <span className="font-semibold text-brand">Contacts + CSV unlocked</span>
        ) : tier === "free" ? (
          <>
            Signed in on Free — unlock contacts + CSV with{" "}
            <Link href="/pricing" className="font-semibold text-brand hover:underline">
              All-Access
            </Link>{" "}
            or buy the{" "}
            <span className="font-semibold text-ink">
              {formatPriceCents(DIRECTORY_DOWNLOAD_PRICE_CENTS)} directory download
            </span>
            .
            <span className="mt-2 block">
              <CheckoutButton
                slug={DIRECTORY_DOWNLOAD_SLUG}
                label={`Buy directory download · ${formatPriceCents(DIRECTORY_DOWNLOAD_PRICE_CENTS)}`}
                className="rounded-ap bg-ink px-3 py-1.5 text-xs font-semibold text-bg transition-colors hover:bg-brand"
              />
            </span>
          </>
        ) : (
          <>
            Browse free.{" "}
            <Link href="/signup?next=/directory" className="font-semibold text-brand hover:underline">
              Sign up
            </Link>{" "}
            then unlock with All-Access or a $19.99 one-time download.
          </>
        )}
      </p>

      {error && (
        <p className="mt-4 rounded-ap border border-brand/30 bg-brand/5 p-4 text-sm text-brand" role="alert">
          {error}
        </p>
      )}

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
                      saved.has(r.id) ? "text-gold" : "text-ink-faint hover:text-gold",
                    )}
                  >
                    ★
                  </button>
                </div>

                <h3 className="mt-3 font-display text-lg font-bold leading-snug text-ink">
                  <Link href={`/directory/${r.id}`} className="hover:text-brand hover:underline">
                    {r.name}
                  </Link>
                </h3>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                  {r.verified && (
                    <span className="rounded-full bg-gold-soft px-2 py-0.5 font-semibold text-ink">
                      ✓ Verified
                    </span>
                  )}
                  <span className="text-ink-faint">{locationOf(r)}</span>
                </div>

                <div className="flex-1">
                  {r.description && (
                    <p className="mt-2 line-clamp-2 text-sm text-ink-soft">{r.description}</p>
                  )}
                  {r.genre && r.genre.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {r.genre.slice(0, 3).map((g) => (
                        <span
                          key={g}
                          className="rounded-full border border-line bg-bg px-2 py-0.5 text-[11px] font-medium text-ink-soft"
                        >
                          {g}
                        </span>
                      ))}
                      {r.genre.length > 3 && (
                        <span className="px-1 py-0.5 text-[11px] text-ink-faint">
                          +{r.genre.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-4">
                  {tier === "paid" ? (
                    <span className="min-w-0 truncate text-xs text-ink-soft">
                      {r.contact_email ?? r.contact_phone ?? "—"}
                    </span>
                  ) : (
                    <Link
                      href={tier === "free" ? "/pricing" : "/signup?next=/directory"}
                      className="text-xs font-semibold text-brand hover:underline"
                    >
                      {tier === "free" ? "🔒 Unlock with All-Access" : "🔒 Sign up · All-Access unlocks"}
                    </Link>
                  )}
                  <Link
                    href={`/directory/${r.id}`}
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
                    <Link href={`/directory/${r.id}`} className="hover:text-brand hover:underline">
                      {r.name}
                    </Link>
                    {r.verified && (
                      <span className="ml-2 rounded-full bg-gold-soft px-2 py-0.5 text-xs font-semibold text-ink">
                        Verified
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
                        href={tier === "free" ? "/pricing" : "/signup?next=/directory"}
                        className="font-semibold text-brand hover:underline"
                      >
                        {tier === "free" ? "🔒 All-Access" : "🔒 Unlock"}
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
                        saved.has(r.id) ? "text-gold" : "text-ink-faint hover:text-gold",
                      )}
                    >
                      ★
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && results.length === 0 && (
            <p className="p-8 text-center text-ink-soft">
              Nothing matches. Loosen a filter or two — the Rolodex is deep.
            </p>
          )}
          {loading && (
            <p className="p-8 text-center text-ink-soft">Searching the Rolodex…</p>
          )}
        </div>
      )}

      {/* Pagination */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-faint">
          Page {page.toLocaleString()} of {pageCount.toLocaleString()} ·{" "}
          {(Math.min(page * PAGE_SIZE, total)).toLocaleString()} of {total.toLocaleString()} shown
        </p>
        <nav className="flex flex-wrap items-center gap-1" aria-label="Directory pages">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-ap border border-line px-3 py-2 text-sm font-medium text-ink-soft transition-colors hover:border-brand disabled:opacity-40"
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
                  "min-w-9 rounded-ap border px-2 py-2 text-sm font-medium transition-colors disabled:opacity-40",
                  it === page
                    ? "border-brand bg-brand font-semibold text-white"
                    : "border-line text-ink-soft hover:border-brand",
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
            className="rounded-ap border border-line px-3 py-2 text-sm font-medium text-ink-soft transition-colors hover:border-brand disabled:opacity-40"
            aria-label="Next page"
          >
            Next →
          </button>
        </nav>
      </div>

      <p className="mt-6 text-xs text-ink-faint">
        Browse stays live for everyone. All-Access or a $19.99 one-time download unlocks contacts and bulk CSV. Saved stars stay in
        your browser until Workspace sync ships.
      </p>
    </div>
  );
}

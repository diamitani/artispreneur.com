"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { DirectoryFacets } from "@/lib/directory";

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
  tier: "public" | "authed";
}

type SortKey = "name" | "category" | "city" | "region";
type SortDir = "asc" | "desc";

const PAGE_SIZE = 25;
const SAVED_KEY = "ap-directory-saved";

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

export function DirectoryClient({
  initialResults,
  initialTotal,
  facets,
  tier,
}: DirectoryClientProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [state, setState] = useState("All");
  const [genre, setGenre] = useState("All");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [vStatus, setVStatus] = useState("All");
  // Default sort: region-first — US listings surface before UK/international
  // press on this US-artist platform (server orders US states first).
  const [sortKey, setSortKey] = useState<SortKey>("region");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [page, setPage] = useState(1);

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
        setExportMsg("Sign in first — then export unlocks with a paid plan.");
        return;
      }
      if (res.status === 402) {
        setExportMsg("CSV export is a paid feature — upgrade in your workspace to unlock it.");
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
          Browse and search are free. Contact details unlock when you{" "}
          <Link href="/login" className="font-semibold text-brand hover:underline">
            sign in
          </Link>{" "}
          — CSV export is a paid feature.
        </p>
      </div>

      {/* Result meta + selection */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-faint" aria-live="polite">
          {loading ? "Searching…" : `${total.toLocaleString()} listings`}
          {selected.size > 0 && (
            <span className="ml-3 font-semibold text-brand">{selected.size} selected</span>
          )}
        </p>
        <p className="text-xs text-ink-faint">
          {tier === "authed" ? (
            <span className="font-semibold text-brand">Signed in — contacts visible</span>
          ) : (
            <>
              Contact details unlock when you sign in — free.{" "}
              <Link href="/login" className="font-semibold text-brand hover:underline">
                Sign in
              </Link>
            </>
          )}
        </p>
      </div>

      {error && (
        <p className="mt-4 rounded-ap border border-brand/30 bg-brand/5 p-4 text-sm text-brand" role="alert">
          {error}
        </p>
      )}

      {/* Sortable table */}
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
                <td className="px-4 py-3 text-ink-soft">{r.category}</td>
                <td className="px-4 py-3 text-ink-soft">
                  {[r.city, r.state].filter(Boolean).join(", ") || "—"}
                </td>
                <td className="px-4 py-3 text-xs">
                  {tier === "authed" ? (
                    <span className="block max-w-[220px] break-words text-ink-soft">
                      {r.contact_email && <span className="block">{r.contact_email}</span>}
                      {r.contact_phone && <span className="block">{r.contact_phone}</span>}
                      {!r.contact_email && !r.contact_phone && <span className="text-ink-faint">—</span>}
                    </span>
                  ) : (
                    <Link href="/login" className="font-semibold text-brand hover:underline">
                      🔒 Sign in to reveal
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

      {/* Pagination */}
      <div className="mt-4 flex items-center justify-between">
        <p className="text-xs text-ink-faint">
          Page {page} of {pageCount.toLocaleString()} · {(Math.min(page * PAGE_SIZE, total)).toLocaleString()} of {total.toLocaleString()} shown
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-ap border border-line px-4 py-2 text-sm font-medium text-ink-soft transition-colors hover:border-brand disabled:opacity-40"
          >
            ← Prev
          </button>
          <button
            type="button"
            disabled={page >= pageCount || loading}
            onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
            className="rounded-ap border border-line px-4 py-2 text-sm font-medium text-ink-soft transition-colors hover:border-brand disabled:opacity-40"
          >
            Next →
          </button>
        </div>
      </div>

      <p className="mt-6 text-xs text-ink-faint">
        Signed-in artists reveal contact details and keep saved lists in their workspace.
        Bulk CSV export is a paid feature.
      </p>
    </div>
  );
}

"use client";

/**
 * CRM list view — Attio-style dense table over the REAL directory API.
 *
 * Contacts are industry people and places: booking contacts, venues,
 * labels, managers, radio, press, playlist curators, sync buyers. The
 * "role" column is the listing's real directory category — never a
 * relabelled generic "lead". Filters map 1:1 to /api/directory params
 * (see lib/dashboard/crm-adapter.ts). There is no pipeline stage yet:
 * stage/owner/notes need a CRM backend (TODO), so no stage column is
 * faked from verified/category data.
 */

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle,
  DownloadSimple,
  MagnifyingGlass,
} from "@phosphor-icons/react";
import {
  directoryMemberships,
  fetchCrmContacts,
  fetchCrmFacets,
  type CrmContact,
} from "@/lib/dashboard/crm-adapter";
import { canonicalCategory, type DirectoryFacets } from "@/lib/directory";
import { downloadTextFile } from "@/lib/dashboard/download";
import {
  DashboardEmptyState,
  DashboardErrorState,
  DashboardPageHeader,
  DashboardTableSkeleton,
  StatusPill,
  dashboardButtonSecondaryClass,
  dashboardInputClass,
} from "@/components/dashboard/DashboardBits";
import { ShowYourWorkNote } from "@/components/dashboard/TrustPatterns";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 25;

type SortKey = "name" | "category" | "city" | "created_at" | "region";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "name", label: "Name" },
  { value: "category", label: "Role" },
  { value: "city", label: "City" },
  { value: "created_at", label: "Recently added" },
  { value: "region", label: "Region first" },
];

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

function csvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

function locationOf(c: CrmContact): string {
  return [c.city, c.state].filter(Boolean).join(", ") || "—";
}

export default function CrmListClient({
  initialQuery = "",
  initialCategory = "All",
  initialGenre = "All",
  initialState = "All",
}: {
  initialQuery?: string;
  /** Deep-link a directory: ?category= / ?genre= / ?state= (see the
   * membership chips on list rows and the record page). */
  initialCategory?: string;
  initialGenre?: string;
  initialState?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const debouncedQuery = useDebounced(query, 300);
  // Sync the search box from ?q= when the prop changes (palette "Search
  // CRM for…" while already on /app/crm). The ref guard means typing in
  // the box is never clobbered: the effect runs only when the URL
  // value itself changes, and a new search restarts at page 1.
  const appliedQueryRef = useRef(initialQuery);
  useEffect(() => {
    if (appliedQueryRef.current === initialQuery) return;
    appliedQueryRef.current = initialQuery;
    setQuery(initialQuery);
    setPage(1);
  }, [initialQuery]);
  // Same guard for directory deep-links (?category= / ?genre= /
  // ?state= from a membership chip): a new link re-filters the list
  // without clobbering filter changes the user just made by hand.
  const appliedDirectoryRef = useRef(
    `${initialCategory}|${initialGenre}|${initialState}`,
  );
  useEffect(() => {
    const key = `${initialCategory}|${initialGenre}|${initialState}`;
    if (appliedDirectoryRef.current === key) return;
    appliedDirectoryRef.current = key;
    setCategory(initialCategory || "All");
    setGenre(initialGenre || "All");
    setStateFilter(initialState || "All");
    setPage(1);
  }, [initialCategory, initialGenre, initialState]);
  const [category, setCategory] = useState(initialCategory || "All");
  const [stateFilter, setStateFilter] = useState(initialState || "All");
  const [genre, setGenre] = useState(initialGenre || "All");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [vStatus, setVStatus] = useState("All");
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);

  const [facets, setFacets] = useState<DirectoryFacets | null>(null);
  const [facetsFailed, setFacetsFailed] = useState(false);
  const [results, setResults] = useState<CrmContact[]>([]);
  const [total, setTotal] = useState(0);
  const [tier, setTier] = useState<"public" | "authed">("public");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchCrmFacets()
      .then(setFacets)
      .catch(() => setFacetsFailed(true));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchCrmContacts({
        q: debouncedQuery || undefined,
        category: category !== "All" ? category : undefined,
        state: stateFilter !== "All" ? stateFilter : undefined,
        genre: genre !== "All" ? genre : undefined,
        verifiedOnly: verifiedOnly || undefined,
        verificationStatus:
          vStatus !== "All"
            ? (vStatus as "valid" | "invalid" | "unchecked" | "bounced")
            : undefined,
        sort: sortKey,
        dir: sortDir,
        limit: PAGE_SIZE,
        offset: (page - 1) * PAGE_SIZE,
      });
      setResults(data.results);
      setTotal(data.total);
      setTier(data.tier);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn't load contacts.",
      );
    } finally {
      setLoading(false);
    }
  }, [
    debouncedQuery,
    category,
    stateFilter,
    genre,
    verifiedOnly,
    vStatus,
    sortKey,
    sortDir,
    page,
  ]);

  useEffect(() => {
    load();
  }, [load]);

  // Any filter change restarts at page 1.
  const resetPage = () => setPage(1);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const exportVisible = () => {
    const header = "Name,Role,City,State,Sounds,Directories,Website,Verified\n";
    const rows = results
      .map((r) =>
        [
          csvCell(r.name),
          csvCell(canonicalCategory(r.category)),
          csvCell(r.city ?? ""),
          csvCell(r.state ?? ""),
          csvCell((r.genre ?? []).join("; ")),
          csvCell(directoryMemberships(r).map((m) => m.label).join("; ")),
          csvCell(r.url ?? ""),
          r.verified ? "yes" : "no",
        ].join(","),
      )
      .join("\n");
    downloadTextFile(
      `crm-contacts-page-${page}.csv`,
      header + rows,
      "text/csv;charset=utf-8",
    );
  };

  const filtersActive =
    debouncedQuery !== "" ||
    category !== "All" ||
    stateFilter !== "All" ||
    genre !== "All" ||
    verifiedOnly ||
    vStatus !== "All";

  const clearFilters = () => {
    setQuery("");
    setCategory("All");
    setStateFilter("All");
    setGenre("All");
    setVerifiedOnly(false);
    setVStatus("All");
    setPage(1);
  };

  // Multi-filter, stated plainly: search + role + sound + region +
  // verification all narrow the SAME list (AND across dimensions).
  // The Directory picker below is one control over the three
  // directory dimensions (role / sound / region): picking a directory
  // sets that dimension and clears the other two, so the list always
  // shows one directory at a time while search, verification, and
  // sort keep applying on top.
  const directoryValue =
    category !== "All"
      ? `role:${category}`
      : genre !== "All"
        ? `sound:${genre}`
        : stateFilter !== "All"
          ? `region:${stateFilter}`
          : "all";
  const applyDirectory = (value: string) => {
    if (value === "all") {
      setCategory("All");
      setGenre("All");
      setStateFilter("All");
    } else {
      const [kind, ...rest] = value.split(":");
      const picked = rest.join(":");
      setCategory(kind === "role" ? picked : "All");
      setGenre(kind === "sound" ? picked : "All");
      setStateFilter(kind === "region" ? picked : "All");
    }
    resetPage();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <DashboardPageHeader
        title="Contacts"
        description="Booking contacts, venues, labels, managers, press, and sync buyers — the people who can move a release. Pick one to see what you know and what to do next."
        actions={
          <button
            type="button"
            onClick={exportVisible}
            disabled={loading || results.length === 0}
            className={cn(
              dashboardButtonSecondaryClass,
              "inline-flex items-center gap-2",
            )}
          >
            <DownloadSimple className="h-4 w-4" aria-hidden />
            Export visible
          </button>
        }
      />

      <ShowYourWorkNote
        lines={[
          "Live directory listings from GET /api/directory (same source as the public Directory).",
          tier === "authed"
            ? "Signed-in tier: contact details are visible on the record page."
            : "Public tier: contact details stay hidden until you sign in.",
          "Filters combine — search, role, sound, region, and verification all narrow the same list.",
          "Directories: every contact belongs to a role directory, one sound directory per sound it lists, and a region directory — shown in the Directories column, each one a link to that directory.",
        ]}
        todo="Pipeline stage, owner, last follow-up, and notes need a CRM backend — no table exists yet, so they are not shown. Saved directories (your own lists) also need that backend — memberships here are only the ones the listing itself proves."
      />

      {/* Filter bar */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <label className="relative flex-1 basis-56">
          <span className="sr-only">Search contacts</span>
          <MagnifyingGlass
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint"
            aria-hidden
          />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              resetPage();
            }}
            placeholder="Search names, cities, descriptions…"
            className={cn(dashboardInputClass, "w-full pl-9")}
          />
        </label>
        {facets && (
          <>
            <select
              aria-label="Directory"
              value={directoryValue}
              onChange={(e) => applyDirectory(e.target.value)}
              className={dashboardInputClass}
            >
              <option value="all">All directories</option>
              <optgroup label="Role directories">
                {facets.categories.map((f) => (
                  <option key={`role:${f.value}`} value={`role:${f.value}`}>
                    {f.value} ({f.count.toLocaleString()})
                  </option>
                ))}
              </optgroup>
              <optgroup label="Sound directories">
                {facets.genres.map((f) => (
                  <option key={`sound:${f.value}`} value={`sound:${f.value}`}>
                    {f.value} ({f.count.toLocaleString()})
                  </option>
                ))}
              </optgroup>
              <optgroup label="Region directories">
                {facets.states.map((f) => (
                  <option key={`region:${f.value}`} value={`region:${f.value}`}>
                    {f.value} ({f.count.toLocaleString()})
                  </option>
                ))}
              </optgroup>
            </select>
            <select
              aria-label="Role"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                resetPage();
              }}
              className={dashboardInputClass}
            >
              <option value="All">All roles</option>
              {facets.categories.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.value} ({f.count.toLocaleString()})
                </option>
              ))}
            </select>
            <select
              aria-label="State"
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                resetPage();
              }}
              className={dashboardInputClass}
            >
              <option value="All">All states</option>
              {facets.states.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.value} ({f.count.toLocaleString()})
                </option>
              ))}
            </select>
            <select
              aria-label="Sound"
              value={genre}
              onChange={(e) => {
                setGenre(e.target.value);
                resetPage();
              }}
              className={dashboardInputClass}
            >
              <option value="All">All sounds</option>
              {facets.genres.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.value} ({f.count.toLocaleString()})
                </option>
              ))}
            </select>
          </>
        )}
        <select
          aria-label="Verification status"
          value={vStatus}
          onChange={(e) => {
            setVStatus(e.target.value);
            resetPage();
          }}
          className={dashboardInputClass}
        >
          <option value="All">Any verification</option>
          <option value="valid">Valid</option>
          <option value="unchecked">Unchecked</option>
          <option value="invalid">Invalid</option>
          <option value="bounced">Bounced</option>
        </select>
        <select
          aria-label="Sort by"
          value={sortKey}
          onChange={(e) => {
            setSortKey(e.target.value as SortKey);
            resetPage();
          }}
          className={dashboardInputClass}
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              Sort: {o.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
          aria-label={sortDir === "asc" ? "Sort descending" : "Sort ascending"}
          className={cn(
            dashboardButtonSecondaryClass,
            "inline-flex items-center gap-1 px-3",
          )}
        >
          {sortDir === "asc" ? (
            <ArrowUp className="h-4 w-4" aria-hidden />
          ) : (
            <ArrowDown className="h-4 w-4" aria-hidden />
          )}
          {sortKey === "created_at"
            ? sortDir === "asc"
              ? "Oldest first"
              : "Newest first"
            : sortDir === "asc"
              ? "A to Z"
              : "Z to A"}
        </button>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-ap border border-line bg-elevated px-3 py-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={verifiedOnly}
            onChange={(e) => {
              setVerifiedOnly(e.target.checked);
              resetPage();
            }}
            className="h-4 w-4 accent-brand"
          />
          Verified only
        </label>
        {filtersActive && (
          <button
            type="button"
            onClick={clearFilters}
            className="rounded-ap px-3 py-2 text-sm font-medium text-brand transition hover:bg-brand/10"
          >
            Clear filters
          </button>
        )}
      </div>
      {facetsFailed && (
        <p className="mt-2 text-sm text-ink-soft">
          Role, state, and sound filters did not load — search and sorting
          still work.
        </p>
      )}

      <p className="mt-4 text-sm text-ink-soft" aria-live="polite">
        {loading
          ? "Searching…"
          : `${total.toLocaleString()} contacts${filtersActive ? " match these filters" : ""}`}
      </p>

      {error ? (
        <div className="mt-3">
          <DashboardErrorState
            title="Contacts did not load"
            body={error}
            onRetry={load}
          />
        </div>
      ) : loading ? (
        <div className="mt-3">
          <DashboardTableSkeleton />
        </div>
      ) : results.length === 0 ? (
        <div className="mt-3">
          <DashboardEmptyState
            title="No contacts match"
            body="Widen the search and the right booker, venue, or sync buyer is usually one filter away."
            action={
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep"
              >
                Clear filters
              </button>
            }
          />
        </div>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-ap border border-line bg-elevated">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-muted text-xs uppercase tracking-wider text-ink-faint">
                <th className="px-5 py-3 font-semibold">Name</th>
                <th className="px-5 py-3 font-semibold">Role</th>
                <th className="px-5 py-3 font-semibold">Location</th>
                <th className="px-5 py-3 font-semibold">Sounds</th>
                <th className="px-5 py-3 font-semibold">Directories</th>
                <th className="px-5 py-3 font-semibold">Verified</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr
                  key={r.id}
                  className="border-b border-line/60 transition last:border-0 hover:bg-muted/50"
                >
                  <td className="px-5 py-3.5">
                    <Link
                      href={`/app/crm/${r.id}`}
                      className="font-medium text-ink hover:text-brand hover:underline"
                    >
                      {r.name}
                    </Link>
                    {r.description ? (
                      <span className="block max-w-md truncate text-xs text-ink-soft">
                        {r.description}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-5 py-3.5 text-ink-soft">
                    {canonicalCategory(r.category)}
                  </td>
                  <td className="px-5 py-3.5 text-ink-soft">
                    {locationOf(r)}
                  </td>
                  <td className="px-5 py-3.5 text-ink-soft">
                    {(r.genre ?? []).slice(0, 3).join(", ") || "—"}
                  </td>
                  <td className="px-5 py-3.5">
                    {/* Multi-directory membership, derived from the
                        listing itself (see lib/dashboard/crm-adapter):
                        role + each sound + region. Each chip filters
                        the list to that directory. */}
                    <span className="flex flex-wrap gap-1">
                      {directoryMemberships(r)
                        .slice(0, 3)
                        .map((m) => (
                          <Link
                            key={`${m.kind}:${m.label}`}
                            href={m.href}
                            title={`${m.kind === "role" ? "Role" : m.kind === "sound" ? "Sound" : "Region"} directory: ${m.label}`}
                            className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-ink-soft transition hover:bg-brand/10 hover:text-brand"
                          >
                            {m.label}
                          </Link>
                        ))}
                      {directoryMemberships(r).length > 3 && (
                        <span className="px-1 py-0.5 text-xs text-ink-faint">
                          +{directoryMemberships(r).length - 3} more
                        </span>
                      )}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    {r.verified ? (
                      <StatusPill tone="green">
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle
                            className="h-3.5 w-3.5"
                            weight="fill"
                            aria-hidden
                          />
                          Verified
                        </span>
                      </StatusPill>
                    ) : (
                      <span className="text-ink-faint">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {!error && total > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-ink-soft">
          <p>
            {((page - 1) * PAGE_SIZE + 1).toLocaleString()}–
            {Math.min(page * PAGE_SIZE, total).toLocaleString()} of{" "}
            {total.toLocaleString()} shown
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className={dashboardButtonSecondaryClass}
            >
              Previous
            </button>
            <span aria-live="polite">
              Page {page} of {pageCount.toLocaleString()}
            </span>
            <button
              type="button"
              disabled={page >= pageCount || loading}
              onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
              className={dashboardButtonSecondaryClass}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

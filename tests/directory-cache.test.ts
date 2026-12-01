import test from "node:test";
import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  FULL_TABLE,
  PUBLIC_TABLE,
  getCachedDirectoryFacets,
  getCachedPublicDirectoryPage,
  resetDirectoryCachesForTests,
  searchDirectory,
} from "../lib/directory";

interface Row {
  id: string;
  name: string;
  category: string;
  city: string | null;
  state: string | null;
  genre: string[];
  url: string | null;
  description: string | null;
  verified: boolean;
  source: string | null;
  verification_status: "valid" | "invalid" | "unchecked" | "bounced";
  last_verified_at: string | null;
  bounce_count: number;
  created_at: string;
  contact_email?: string | null;
}

const SAMPLE_ROWS: Row[] = [
  {
    id: "1",
    name: "Alpha Venue",
    category: "Venues",
    city: "Austin",
    state: "TX",
    genre: ["Indie", "Rock"],
    url: "https://alpha.example",
    description: "Austin room",
    verified: true,
    source: "seed",
    verification_status: "valid",
    last_verified_at: null,
    bounce_count: 0,
    created_at: "2026-01-01T00:00:00Z",
    contact_email: "book@alpha.example",
  },
  {
    id: "2",
    name: "Beta Press",
    category: "Music Podcasts",
    city: "London",
    state: null,
    genre: ["Pop"],
    url: "https://beta.example",
    description: "UK podcast",
    verified: false,
    source: "seed",
    verification_status: "unchecked",
    last_verified_at: null,
    bounce_count: 0,
    created_at: "2026-01-02T00:00:00Z",
    contact_email: "press@beta.example",
  },
];

function createMockSupabase(onQuery: (table: string) => void): SupabaseClient {
  return {
    from(table: string) {
      onQuery(table);
      let rows = [...SAMPLE_ROWS];
      let headOnly = false;
      let countExact = false;
      let orderAsc = true;
      let rangeStart = 0;
      let rangeEnd = rows.length - 1;

      const chain = {
        select(_cols?: string, opts?: { count?: string; head?: boolean }) {
          headOnly = Boolean(opts?.head);
          countExact = opts?.count === "exact";
          return chain;
        },
        eq(col: string, val: unknown) {
          rows = rows.filter((r) => (r as unknown as Record<string, unknown>)[col] === val);
          return chain;
        },
        in(col: string, vals: unknown[]) {
          rows = rows.filter((r) => vals.includes((r as unknown as Record<string, unknown>)[col]));
          return chain;
        },
        contains(col: string, vals: unknown[]) {
          rows = rows.filter((r) => {
            const arr = (r as unknown as Record<string, unknown>)[col];
            return Array.isArray(arr) && vals.every((v) => arr.includes(v));
          });
          return chain;
        },
        or(expr: string) {
          if (expr.includes("state.is.null")) {
            rows = rows.filter((r) => r.state === null || r.state === "UK");
          }
          return chain;
        },
        order(_col: string, opts?: { ascending?: boolean }) {
          orderAsc = opts?.ascending !== false;
          return chain;
        },
        range(from: number, to: number) {
          rangeStart = from;
          rangeEnd = to;
          return chain;
        },
        then<TResult1 = unknown, TResult2 = never>(
          onfulfilled?: ((value: { data: Row[] | null; error: null; count: number | null }) => TResult1 | PromiseLike<TResult1>) | null,
          onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
        ) {
          const exec = async () => {
            await new Promise((r) => setTimeout(r, 5));
            const sorted = [...rows].sort((a, b) =>
              orderAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name),
            );
            const sliced = sorted.slice(rangeStart, rangeEnd + 1);
            return {
              data: headOnly ? null : sliced,
              error: null as null,
              count: countExact ? sorted.length : null,
            };
          };
          return exec().then(onfulfilled, onrejected);
        },
      };
      return chain;
    },
  } as unknown as SupabaseClient;
}

test("getCachedDirectoryFacets coalesces concurrent scans and caches subsequent calls on public view", async () => {
  resetDirectoryCachesForTests();
  const tables: string[] = [];
  const sb = createMockSupabase((t) => tables.push(t));

  const [a, b] = await Promise.all([
    getCachedDirectoryFacets(sb),
    getCachedDirectoryFacets(sb),
  ]);
  const c = await getCachedDirectoryFacets(sb);

  assert.equal(tables.length, 1);
  assert.equal(tables[0], PUBLIC_TABLE);
  assert.deepEqual(a, b);
  assert.deepEqual(b, c);
  assert.equal(a.categories.find((x) => x.value === "Podcasts")?.count, 1);
  assert.equal(a.categories.find((x) => x.value === "Venues")?.count, 1);
});

test("getCachedPublicDirectoryPage caches per category on PUBLIC_TABLE while authed reads stay uncached on FULL_TABLE", async () => {
  resetDirectoryCachesForTests();
  const tables: string[] = [];
  const sb = createMockSupabase((t) => tables.push(t));

  const [p1, p2] = await Promise.all([
    getCachedPublicDirectoryPage(undefined, sb),
    getCachedPublicDirectoryPage(undefined, sb),
  ]);
  assert.equal(p1.total, 2);
  assert.equal(p1.results.length, 2);
  // US listing comes before non-US listing in region-first order.
  assert.equal(p1.results[0]?.name, "Alpha Venue");
  assert.equal(p1.results[1]?.name, "Beta Press");
  assert.deepEqual(p1, p2);

  const countAfterFirstCategory = tables.length;
  assert.ok(tables.every((t: string) => t === PUBLIC_TABLE));

  await getCachedPublicDirectoryPage(undefined, sb);
  assert.equal(tables.length, countAfterFirstCategory, "repeat public load hits cache");

  const venuesOnly = await getCachedPublicDirectoryPage("Venues", sb);
  assert.equal(venuesOnly.total, 1);
  assert.equal(venuesOnly.results[0]?.name, "Alpha Venue");
  assert.ok(tables.length > countAfterFirstCategory, "distinct category misses cache once");

  const fullBefore = tables.length;
  const authed = await searchDirectory(sb, { limit: 24, sort: "region", dir: "asc" }, { authed: true });
  assert.equal(authed.total, 2);
  assert.ok(tables.slice(fullBefore).every((t: string) => t === FULL_TABLE));
});

/**
 * A tiny in-memory stand-in for the Supabase query builder, enough for
 * server helpers that do select / insert / update / delete with eq, is, gt,
 * ilike, order and limit. Tables not seeded behave as empty; tables listed in
 * `missing` fail like an unmigrated table (code 42P01).
 */
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

type Row = Record<string, unknown>;
type Filter = (r: Row) => boolean;

export interface FakeDb {
  tables: Record<string, Row[]>;
  missing: Set<string>;
  client: SupabaseClient;
}

export function fakeSupabase(seed: Record<string, Row[]> = {}, missing: string[] = []): FakeDb {
  const tables: Record<string, Row[]> = Object.fromEntries(Object.entries(seed).map(([k, v]) => [k, v.map((r) => ({ ...r }))]));
  const db: FakeDb = { tables, missing: new Set(missing), client: null as unknown as SupabaseClient };
  db.client = { from: (t: string) => new Query(db, t) } as unknown as SupabaseClient;
  return db;
}

type Result = { data: unknown; error: unknown; count?: number | null };

class Query implements PromiseLike<Result> {
  private filters: Filter[] = [];
  private op: "select" | "insert" | "update" | "delete" = "select";
  private payload: Row[] | Row | null = null;
  private returning = false;
  private head = false;
  private wantCount = false;
  private orderBy: { col: string; asc: boolean } | null = null;
  private max: number | null = null;
  private mode: "maybe" | "one" | null = null;

  constructor(private db: FakeDb, private table: string) {}

  select(_cols?: string, opts?: { count?: string; head?: boolean }) {
    if (this.op === "select") { this.head = Boolean(opts?.head); this.wantCount = Boolean(opts?.count); } else this.returning = true;
    return this;
  }
  insert(rows: Row | Row[]) { this.op = "insert"; this.payload = rows; return this; }
  update(patch: Row) { this.op = "update"; this.payload = patch; return this; }
  delete() { this.op = "delete"; return this; }
  eq(c: string, v: unknown) { this.filters.push((r) => r[c] === v); return this; }
  neq(c: string, v: unknown) { this.filters.push((r) => r[c] !== v); return this; }
  is(c: string, v: unknown) { this.filters.push((r) => (r[c] ?? null) === v); return this; }
  gt(c: string, v: string) { this.filters.push((r) => String(r[c]) > v); return this; }
  lt(c: string, v: string) { this.filters.push((r) => String(r[c]) < v); return this; }
  ilike(c: string, pattern: string) {
    const needle = pattern.replace(/^%|%$/g, "").replace(/\\(.)/g, "$1").toLowerCase();
    this.filters.push((r) => String(r[c] ?? "").toLowerCase().includes(needle));
    return this;
  }
  order(col: string, o?: { ascending?: boolean }) { this.orderBy = { col, asc: o?.ascending !== false }; return this; }
  limit(n: number) { this.max = n; return this; }
  maybeSingle() { this.mode = "maybe"; return this; }
  single() { this.mode = "one"; return this; }

  then<A = Result, B = never>(ok?: ((v: Result) => A | PromiseLike<A>) | null, bad?: ((e: unknown) => B | PromiseLike<B>) | null): PromiseLike<A | B> {
    return Promise.resolve().then(() => this.run()).then(ok, bad);
  }

  private run(): Result {
    if (this.db.missing.has(this.table)) return { data: null, error: { code: "42P01", message: `relation "${this.table}" does not exist` }, count: null };
    const rows = (this.db.tables[this.table] ??= []);
    const match = (r: Row) => this.filters.every((f) => f(r));
    let out: Row[];
    if (this.op === "insert") {
      const list = (Array.isArray(this.payload) ? this.payload : [this.payload!]).map((r) => ({ id: randomUUID(), created_at: new Date().toISOString(), ...r }));
      rows.push(...list);
      out = list;
    } else if (this.op === "update") {
      out = rows.filter(match);
      for (const r of out) Object.assign(r, this.payload);
    } else if (this.op === "delete") {
      out = rows.filter(match);
      this.db.tables[this.table] = rows.filter((r) => !match(r));
    } else {
      out = rows.filter(match);
    }
    if (this.orderBy) {
      const { col, asc } = this.orderBy;
      out = [...out].sort((a, b) => (String(a[col]) < String(b[col]) ? -1 : String(a[col]) > String(b[col]) ? 1 : 0) * (asc ? 1 : -1));
    }
    if (this.max !== null) out = out.slice(0, this.max);
    const count = out.length;
    if (this.op !== "select" && !this.returning && !this.mode) return { data: null, error: null };
    if (this.head) return { data: null, error: null, count };
    const copy = out.map((r) => ({ ...r }));
    if (this.mode === "maybe") return { data: copy[0] ?? null, error: null };
    if (this.mode === "one") return copy[0] ? { data: copy[0], error: null } : { data: null, error: { message: "no rows" } };
    return { data: copy, error: null, count: this.wantCount ? count : null };
  }
}

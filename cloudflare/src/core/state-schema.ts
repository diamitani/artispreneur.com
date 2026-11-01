/**
 * The State Index, as code. Each agent's state-index/index.json must declare
 * exactly these namespaces (validated at build time), and the Durable Object
 * creates its SQLite tables from this one definition. Anything not declared
 * here is state the platform does not keep.
 */
export interface NamespaceDef {
  name: string;
  table: string;
  /** Who writes it. Agents never write state directly; the runtime does. */
  writer: "runtime";
  /** none | artist_facts (text the artist supplied, PII-class) | ticket */
  pii: "none" | "artist_facts" | "ticket";
  retentionDays: number;
  /** Column name -> SQLite type. */
  columns: Record<string, string>;
  primaryKey: string;
  /** Column holding the unix-ms timestamp retention is measured from. */
  retentionColumn: string;
}

export const STATE_NAMESPACES: readonly NamespaceDef[] = [
  {
    name: "runs", table: "runs", writer: "runtime", pii: "artist_facts", retentionDays: 30,
    primaryKey: "run_id", retentionColumn: "created_at",
    columns: {
      run_id: "TEXT", agent: "TEXT", skill: "TEXT", artist_hash: "TEXT", status: "TEXT", goal: "TEXT",
      facts: "TEXT", draft: "TEXT", checks_json: "TEXT", error_code: "TEXT", trace_id: "TEXT", model: "TEXT",
      created_at: "INTEGER", updated_at: "INTEGER",
    },
  },
  {
    name: "approvals", table: "approvals", writer: "runtime", pii: "none", retentionDays: 30,
    primaryKey: "run_id", retentionColumn: "approved_at",
    columns: { run_id: "TEXT", approved_at: "INTEGER" },
  },
  {
    name: "ticket_nonces", table: "ticket_nonces", writer: "runtime", pii: "ticket", retentionDays: 1,
    primaryKey: "nonce", retentionColumn: "used_at",
    columns: { nonce: "TEXT", used_at: "INTEGER" },
  },
];

export function createTableSql(ns: NamespaceDef): string {
  const cols = Object.entries(ns.columns)
    .map(([name, type]) => `${name} ${type}${name === ns.primaryKey ? " PRIMARY KEY" : ""}`)
    .join(", ");
  return `CREATE TABLE IF NOT EXISTS ${ns.table} (${cols})`;
}

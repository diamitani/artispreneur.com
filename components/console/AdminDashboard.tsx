"use client";

import React, { useEffect, useState, useCallback } from "react";
import { OfficialFunnelPanel } from "@/components/console/OfficialFunnelPanel";
import { AdoptionPanel } from "@/components/console/AdoptionPanel";

/**
 * AdminDashboard — operator console for platform management.
 *
 * Sections:
 * 1. KPI cards — total users, MRR, paid conversion, waitlist
 * 2. Signup chart — daily signups (last 30 days)
 * 3. Tier distribution — free vs all_access vs label
 * 4. Product usage — desks, skill outputs, AI tokens, feedback
 * 5. User list — searchable, filterable, paginated
 */

interface Metrics {
  timestamp: string;
  users: {
    total: number | null;
    tiers: Record<string, number | null>;
    recentSignups: number | null;
    dailySignups: Record<string, number> | null;
  };
  revenue: {
    mrr: number | null;
    paidUsers: number | null;
    conversionRate: number | null;
  };
  product: {
    totalDesks: number | null;
    totalDeskItems: number | null;
    totalTokensUsed: number | null;
    totalTokensReserved: number | null;
    feedback: { positive: number | null; negative: number | null; total: number | null };
  };
  waitlist: { total: number | null };
}

interface UserRow {
  user_id: string;
  email: string | null;
  tier: string;
  subscription_status: string | null;
  stripe_customer_id: string | null;
  created_at: string;
}

export function AdminDashboard({ operatorEmail }: { operatorEmail: string }) {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [usersTotal, setUsersTotal] = useState<number | null>(null);
  const [metricsError, setMetricsError] = useState<string | null>(null);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [usersPage, setUsersPage] = useState(1);
  const [tierFilter, setTierFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  // Fetch metrics
  useEffect(() => {
    fetch("/api/admin/metrics")
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok || !d.users || !d.product) throw new Error(d.error || "Metrics unavailable");
        setMetrics(d);
      })
      .catch(() => { setMetrics(null); setMetricsError("Metrics unavailable. Source data could not be read."); })
      .finally(() => setLoading(false));
  }, []);

  // Fetch users
  const fetchUsers = useCallback(async () => {
    const params = new URLSearchParams({ page: String(usersPage), limit: "20" });
    if (tierFilter) params.set("tier", tierFilter);
    if (searchQuery) params.set("search", searchQuery);
    try {
      const res = await fetch(`/api/admin/users?${params}`);
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.users) || typeof data.total !== "number") throw new Error("Users unavailable");
      setUsers(data.users);
      setUsersTotal(data.total);
      setUsersError(null);
    } catch (e) {
      setUsers([]); setUsersTotal(null); setUsersError("User list unavailable. Source data could not be read.");
    }
  }, [usersPage, tierFilter, searchQuery]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loadingPulse}>Loading admin console…</div>
      </div>
    );
  }

  const m = metrics;

  return (
    <div style={styles.container}>
      {/* Header */}
      <header style={styles.header}>
        <div>
          <h1 style={styles.h1}>🛡️ Operator Console</h1>
          <p style={styles.subtitle}>
            Logged in as <strong>{operatorEmail}</strong> · Data as of{" "}
            {m?.timestamp ? new Date(m.timestamp).toLocaleString() : "—"}
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <a href="/admin/artists" style={{ ...styles.refreshBtn, textDecoration: "none", display: "inline-block" }}>
            Artist listings
          </a>
          <a href="/admin/royalty-checks" style={{ ...styles.refreshBtn, textDecoration: "none", display: "inline-block" }}>
            Royalty checks
          </a>
          <button
            onClick={() => window.location.reload()}
            style={styles.refreshBtn}
          >
            ↻ Refresh
          </button>
        </div>
      </header>

      <p style={styles.subtitle} role="status">{metricsError ?? "Counts: Supabase exact counts. Profile access tiers are not payment receipts. Revenue reconciliation is not connected."}</p>
      {/* KPI Cards */}
      <section style={styles.kpiGrid}>
        <KpiCard
          label="Total Users"
          value={displayCount(m?.users.total)}
          sub={`${displayCount(m?.users.recentSignups)} last 30 days`}
          color="#8b5cf6"
        />
        <KpiCard
          label="MRR"
          value="Unavailable"
          sub="Requires reconciled payment records"
          color="#22c55e"
        />
        <KpiCard
          label="Conversion"
          value="Unavailable"
          sub="Paid subscription cohort not connected"
          color="#3b82f6"
        />
        <KpiCard
          label="Waitlist"
          value={displayCount(m?.waitlist.total)}
          sub="Waitlist leads, not newsletter subscribers"
          color="#f59e0b"
        />
      </section>

      {/* Get Official funnel: artists we helped become a business */}
      <OfficialFunnelPanel />

      <AdoptionPanel />

      {/* Tier Distribution + Product */}
      <section style={styles.twoCol}>
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Tier Distribution</h2>
          <div style={styles.tierBars}>
            {["free", "all_access", "label"].map((tier) => {
              const count = m?.users.tiers[tier];
              const total = m?.users.total;
              const pct = count != null && total != null ? (total > 0 ? Math.round((count / total) * 100) : 0) : null;
              return (
                <div key={tier} style={{ marginBottom: 12 }}>
                  <div style={styles.tierLabel}>
                    <span style={styles.tierName}>{formatTier(tier)}</span>
                    <span style={styles.tierCount}>
                      {displayCount(count)}{pct !== null ? ` (${pct}%)` : ""}
                    </span>
                  </div>
                  <div style={styles.barBg}>
                    <div
                      style={{
                        ...styles.barFill,
                        width: `${pct ?? 0}%`,
                        background: tierColor(tier),
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Product totals & legacy token usage</h2>
          <div style={styles.statGrid}>
            <StatItem label="Teams Created" value={displayCount(m?.product.totalDesks)} />
            <StatItem label="Skill Outputs" value={displayCount(m?.product.totalDeskItems)} />
            <StatItem
              label="Legacy tokens (30 days)"
              value={displayCount(m?.product.totalTokensUsed)}
            />
            <StatItem
              label="Feedback (👍/👎)"
              value={`${displayCount(m?.product.feedback.positive)} / ${displayCount(m?.product.feedback.negative)}`}
            />
          </div>
        </div>
      </section>

      {/* Daily Signups Chart */}
      <section style={styles.card}>
        <h2 style={styles.cardTitle}>Daily Signups (Last 30 Days)</h2>
        <div style={styles.chartContainer}>
          {m?.users.dailySignups &&
          Object.keys(m.users.dailySignups).length > 0 ? (
            <div style={styles.barChart}>
              {Object.entries(m.users.dailySignups).map(([day, count]) => {
                const max = Math.max(
                  ...Object.values(m.users.dailySignups ?? {}),
                  1,
                );
                const height = Math.max((count / max) * 120, 4);
                return (
                  <div key={day} style={styles.barCol} title={`${day}: ${count}`}>
                    <div
                      style={{
                        ...styles.chartBar,
                        height,
                      }}
                    />
                    <span style={styles.barLabel}>{day.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p style={styles.emptyText}>{m?.users.dailySignups ? "No signups in this period." : "Signup chart unavailable or source rows incomplete."}</p>
          )}
        </div>
      </section>

      {/* User List */}
      <section style={styles.card}>
        <div style={styles.userListHeader}>
          <h2 style={styles.cardTitle}>Users ({displayCount(usersTotal)})</h2>
          <div style={styles.userFilters}>
            <input
              type="text"
              placeholder="Search email…"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setUsersPage(1);
              }}
              style={styles.searchInput}
            />
            <select
              value={tierFilter}
              onChange={(e) => {
                setTierFilter(e.target.value);
                setUsersPage(1);
              }}
              style={styles.filterSelect}
            >
              <option value="">All tiers</option>
              <option value="free">Free</option>
              <option value="all_access">All Access</option>
              <option value="label">Label</option>
            </select>
          </div>
        </div>

        <div style={styles.tableWrap}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Email</th>
                <th style={styles.th}>Tier</th>
                <th style={styles.th}>Status</th>
                <th style={styles.th}>Joined</th>
                <th style={styles.th}>Stripe</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr>
                  <td colSpan={5} style={styles.emptyRow}>
                    {usersError ?? (loading ? "Loading…" : "No users found")}
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.user_id}>
                    <td style={styles.td}>{u.email || "—"}</td>
                    <td style={styles.td}>
                      <span
                        style={{
                          ...styles.badge,
                          background: tierColor(u.tier) + "22",
                          color: tierColor(u.tier),
                        }}
                      >
                        {formatTier(u.tier)}
                      </span>
                    </td>
                    <td style={styles.td}>
                      {u.subscription_status === "active" ? (
                        <span style={{ color: "#22c55e" }}>Active</span>
                      ) : (
                        <span style={{ color: "#737373" }}>
                          {u.subscription_status || "—"}
                        </span>
                      )}
                    </td>
                    <td style={styles.td}>
                      {new Date(u.created_at).toLocaleDateString()}
                    </td>
                    <td style={styles.td}>
                      {u.stripe_customer_id ? (
                        <a
                          href={`https://dashboard.stripe.com/customers/${u.stripe_customer_id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={styles.link}
                        >
                          View ↗
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {usersTotal !== null && usersTotal > 20 && (
          <div style={styles.pagination}>
            <button
              onClick={() => setUsersPage((p) => Math.max(1, p - 1))}
              disabled={usersPage === 1}
              style={styles.pageBtn}
            >
              ← Prev
            </button>
            <span style={styles.pageInfo}>
              Page {usersPage} of {Math.ceil(usersTotal / 20)}
            </span>
            <button
              onClick={() =>
                setUsersPage((p) =>
                  p < Math.ceil(usersTotal / 20) ? p + 1 : p,
                )
              }
              disabled={usersPage >= Math.ceil(usersTotal / 20)}
              style={styles.pageBtn}
            >
              Next →
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function KpiCard({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string | number;
  sub: string;
  color: string;
}) {
  return (
    <div style={styles.kpiCard}>
      <div style={{ ...styles.kpiAccent, background: color }} />
      <p style={styles.kpiLabel}>{label}</p>
      <p style={styles.kpiValue}>{value}</p>
      <p style={styles.kpiSub}>{sub}</p>
    </div>
  );
}

function StatItem({ label, value }: { label: string; value: string | number }) {
  return (
    <div style={styles.statItem}>
      <p style={styles.statLabel}>{label}</p>
      <p style={styles.statValue}>{value}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatTier(t: string): string {
  const map: Record<string, string> = {
    free: "Free",
    all_access: "All Access",
    label: "Label",
  };
  return map[t] || t;
}

function tierColor(t: string): string {
  const map: Record<string, string> = {
    free: "#737373",
    all_access: "#8b5cf6",
    label: "#f59e0b",
  };
  return map[t] || "#737373";
}

function displayCount(n: number | null | undefined): string {
  return n == null ? "Unavailable" : formatNumber(n);
}

function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

// ---------------------------------------------------------------------------
// Styles (inline for operator-only console — no design system dependency)
// ---------------------------------------------------------------------------

const styles: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: 1200,
    margin: "0 auto",
    padding: "32px 24px",
    color: "#e5e5e5",
    fontFamily: "var(--font-sans), -apple-system, sans-serif",
  },
  loadingPulse: {
    textAlign: "center",
    padding: 80,
    color: "#737373",
    fontSize: 16,
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 32,
    flexWrap: "wrap" as const,
    gap: 16,
  },
  h1: {
    fontSize: 28,
    fontWeight: 800,
    color: "#fff",
    margin: "0 0 4px",
  },
  subtitle: {
    fontSize: 14,
    color: "#737373",
    margin: 0,
  },
  refreshBtn: {
    padding: "8px 16px",
    borderRadius: 8,
    border: "1px solid #262626",
    background: "#141414",
    color: "#a3a3a3",
    fontSize: 13,
    cursor: "pointer",
  },
  kpiGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: 16,
    marginBottom: 24,
  },
  kpiCard: {
    position: "relative" as const,
    background: "#111",
    border: "1px solid #1f1f1f",
    borderRadius: 12,
    padding: "20px 20px 16px",
    overflow: "hidden",
  },
  kpiAccent: {
    position: "absolute" as const,
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    borderRadius: "12px 12px 0 0",
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: 600,
    color: "#737373",
    textTransform: "uppercase" as const,
    letterSpacing: "0.05em",
    margin: "0 0 8px",
  },
  kpiValue: {
    fontSize: 32,
    fontWeight: 800,
    color: "#fff",
    margin: "0 0 4px",
    letterSpacing: "-0.02em",
  },
  kpiSub: {
    fontSize: 12,
    color: "#525252",
    margin: 0,
  },
  twoCol: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
    gap: 16,
    marginBottom: 24,
  },
  card: {
    background: "#111",
    border: "1px solid #1f1f1f",
    borderRadius: 12,
    padding: 24,
    marginBottom: 24,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 700,
    color: "#fff",
    margin: "0 0 20px",
  },
  tierBars: {},
  tierLabel: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  tierName: {
    fontSize: 13,
    color: "#a3a3a3",
    fontWeight: 500,
  },
  tierCount: {
    fontSize: 13,
    color: "#737373",
    fontFamily: "monospace",
  },
  barBg: {
    height: 8,
    borderRadius: 4,
    background: "#1a1a1a",
    overflow: "hidden",
  },
  barFill: {
    height: 8,
    borderRadius: 4,
    transition: "width 0.6s ease",
  },
  statGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 16,
  },
  statItem: {},
  statLabel: {
    fontSize: 12,
    color: "#737373",
    margin: "0 0 4px",
  },
  statValue: {
    fontSize: 20,
    fontWeight: 700,
    color: "#fff",
    margin: 0,
    fontFamily: "monospace",
  },
  chartContainer: {
    minHeight: 160,
  },
  barChart: {
    display: "flex",
    alignItems: "flex-end",
    gap: 4,
    height: 150,
    overflowX: "auto" as const,
    paddingBottom: 24,
  },
  barCol: {
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    minWidth: 24,
    flex: 1,
  },
  chartBar: {
    width: "100%",
    maxWidth: 20,
    background: "linear-gradient(to top, #8b5cf6, #a78bfa)",
    borderRadius: "4px 4px 0 0",
    transition: "height 0.5s ease",
  },
  barLabel: {
    fontSize: 9,
    color: "#525252",
    marginTop: 4,
    whiteSpace: "nowrap" as const,
  },
  emptyText: {
    color: "#525252",
    fontSize: 14,
    textAlign: "center" as const,
    padding: "40px 0",
  },
  userListHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap" as const,
    gap: 12,
    marginBottom: 16,
  },
  userFilters: {
    display: "flex",
    gap: 8,
  },
  searchInput: {
    padding: "8px 12px",
    borderRadius: 8,
    border: "1px solid #262626",
    background: "#0a0a0a",
    color: "#e5e5e5",
    fontSize: 13,
    outline: "none",
    width: 200,
  },
  filterSelect: {
    padding: "8px 12px",
    borderRadius: 8,
    border: "1px solid #262626",
    background: "#0a0a0a",
    color: "#e5e5e5",
    fontSize: 13,
    outline: "none",
  },
  tableWrap: {
    overflowX: "auto" as const,
  },
  table: {
    width: "100%",
    borderCollapse: "collapse" as const,
    fontSize: 13,
  },
  th: {
    textAlign: "left" as const,
    padding: "8px 12px",
    color: "#525252",
    fontWeight: 600,
    fontSize: 11,
    textTransform: "uppercase" as const,
    letterSpacing: "0.05em",
    borderBottom: "1px solid #1f1f1f",
  },
  td: {
    padding: "10px 12px",
    borderBottom: "1px solid #141414",
    color: "#a3a3a3",
  },
  emptyRow: {
    padding: 24,
    textAlign: "center" as const,
    color: "#525252",
  },
  badge: {
    display: "inline-block",
    padding: "2px 8px",
    borderRadius: 6,
    fontSize: 11,
    fontWeight: 600,
  },
  link: {
    color: "#8b5cf6",
    textDecoration: "none",
    fontSize: 12,
  },
  pagination: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: 16,
    marginTop: 16,
  },
  pageBtn: {
    padding: "6px 14px",
    borderRadius: 6,
    border: "1px solid #262626",
    background: "#141414",
    color: "#a3a3a3",
    fontSize: 12,
    cursor: "pointer",
  },
  pageInfo: {
    fontSize: 12,
    color: "#525252",
  },
};

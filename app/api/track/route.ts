import { NextRequest, NextResponse } from "next/server";

/**
 * POST /api/track — first-party pageview ingestion for the CEO analytics loop.
 * Body: { vid, sid, path, ref }. Upserts the Supabase `visitors` row for the
 * visitor id and bumps per-day counters inside meta.daily (America/Chicago).
 *
 * meta shape:
 * {
 *   daily:   { "2026-10-03": { s: sessions, v: pageviews, paths: {"/": n}, refs: {"google": n} } },
 *   paths_all: { "/": 123 },          // all-time, top 40
 *   sessions:  { "<sid>": "2026-10-03" }, // recent session ids, capped at 40
 *   first_ref: "t.co" | null
 * }
 * Always returns 204. Never throws to the client.
 */

const SUPABASE_URL =
  process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

function todayKey(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function refHost(ref: string | null): string | null {
  if (!ref) return null;
  try {
    return new URL(ref).hostname.replace(/^www\./, "").slice(0, 80) || null;
  } catch {
    return null;
  }
}

type DayBucket = { s: number; v: number; paths: Record<string, number>; refs: Record<string, number> };

export async function POST(req: NextRequest) {
  try {
    if (!SUPABASE_URL || !SERVICE_KEY) return new NextResponse(null, { status: 204 });

    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    const vid = typeof body?.vid === "string" ? body.vid.slice(0, 64) : "";
    const sid = typeof body?.sid === "string" ? body.sid.slice(0, 64) : "";
    let path = typeof body?.path === "string" ? body.path.slice(0, 200) : "/";
    if (!path.startsWith("/")) path = "/";
    const ref = typeof body?.ref === "string" && body.ref ? body.ref.slice(0, 300) : null;
    if (!vid || !sid) return new NextResponse(null, { status: 204 });
    // skip internal paths (defense in depth; the beacon shouldn't send these anyway)
    if (path.startsWith("/_next") || path.startsWith("/api/")) {
      return new NextResponse(null, { status: 204 });
    }

    const day = todayKey();
    const host = refHost(ref);
    const headers: Record<string, string> = {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "Content-Type": "application/json",
    };
    const base = `${SUPABASE_URL}/rest/v1/visitors`;

    const getRes = await fetch(
      `${base}?visitor_id=eq.${encodeURIComponent(vid)}&select=id,meta`,
      { headers }
    );
    const rows = (getRes.ok ? await getRes.json().catch(() => []) : []) as Array<{
      id: string;
      meta: Record<string, unknown>;
    }>;

    if (rows.length === 0) {
      const meta = {
        daily: { [day]: { s: 1, v: 1, paths: { [path]: 1 }, refs: host ? { [host]: 1 } : {} } as DayBucket },
        paths_all: { [path]: 1 },
        sessions: { [sid]: day },
        first_ref: host,
      };
      await fetch(base, {
        method: "POST",
        headers: { ...headers, Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify({ visitor_id: vid, meta }),
      }).catch(() => {});
      return new NextResponse(null, { status: 204 });
    }

    const row = rows[0];
    const meta = (row.meta || {}) as Record<string, any>;
    meta.daily = meta.daily || {};
    meta.sessions = meta.sessions || {};
    const isNewSession = !meta.sessions[sid];
    meta.sessions[sid] = day;
    const sidKeys = Object.keys(meta.sessions);
    if (sidKeys.length > 40) {
      for (const k of sidKeys.slice(0, sidKeys.length - 40)) delete meta.sessions[k];
    }
    const bucket: DayBucket = meta.daily[day] || (meta.daily[day] = { s: 0, v: 0, paths: {}, refs: {} });
    if (isNewSession) bucket.s += 1;
    bucket.v += 1;
    bucket.paths[path] = (bucket.paths[path] || 0) + 1;
    if (host) bucket.refs[host] = (bucket.refs[host] || 0) + 1;

    meta.paths_all = meta.paths_all || {};
    meta.paths_all[path] = (meta.paths_all[path] || 0) + 1;
    const top = (Object.entries(meta.paths_all) as Array<[string, number]>)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 40));
    meta.paths_all = Object.fromEntries(top);
    if (!meta.first_ref && host) meta.first_ref = host;

    const dayKeys = Object.keys(meta.daily).sort();
    if (dayKeys.length > 90) {
      for (const k of dayKeys.slice(0, dayKeys.length - 90)) delete meta.daily[k];
    }

    await fetch(`${base}?id=eq.${row.id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ last_seen: new Date().toISOString(), meta }),
    }).catch(() => {});

    return new NextResponse(null, { status: 204 });
  } catch {
    return new NextResponse(null, { status: 204 });
  }
}

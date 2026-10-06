import { NextRequest, NextResponse } from "next/server";

/**
 * GET /api/rollup — daily analytics rollup for the CEO digest loop.
 *
 * Triggered by Vercel Cron (authenticated via the auto-provisioned CRON_SECRET).
 * Computes aggregate stats for ?date=YYYY-MM-DD (default: yesterday,
 * America/Chicago; also accepts ?date=today) from the `visitors` table and
 * writes aggregate-only JSON to the public Supabase Storage bucket
 * `ceo-digests` at digests/<date>.json.
 *
 * The twice-daily agent cron reads that public JSON, appends a row to the
 * "Artispreneur Daily Analytics" Google Sheet, and posts the digest to chat.
 * No visitor ids or personal data ever leave the database.
 */

const SUPABASE_URL =
  process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const BUCKET = "ceo-digests";

function ctDate(d: Date | string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(d));
}

function ctStartOfDay(dateKey: string): Date {
  // midnight CT on dateKey -> UTC instant. CT offset: use a fixed -05:00 (CDT)
  // vs -06:00 (CST) depending on the date.
  const probe = new Date(`${dateKey}T12:00:00Z`);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    timeZoneName: "short",
  }).formatToParts(probe);
  const tzName = parts.find((p) => p.type === "timeZoneName")?.value || "";
  const offset = tzName.includes("CST") ? "-06:00" : "-05:00";
  return new Date(`${dateKey}T00:00:00${offset}`);
}

type DayBucket = { s: number; v: number; paths: Record<string, number>; refs: Record<string, number> };

export async function GET(req: NextRequest) {
  try {
    // Auth: Vercel Cron (auto-provisioned CRON_SECRET) or the CEO digest key.
    const auth = req.headers.get("authorization") || "";
    const digestKey = req.headers.get("x-digest-key") || "";
    const cronOk = !!process.env.CRON_SECRET && auth === `Bearer ${process.env.CRON_SECRET}`;
    const keyOk = !!process.env.DIGEST_KEY && digestKey === process.env.DIGEST_KEY;
    if (!cronOk && !keyOk) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
    if (!SUPABASE_URL || !SERVICE_KEY) {
      return NextResponse.json({ error: "supabase not configured" }, { status: 500 });
    }

    const param = req.nextUrl.searchParams.get("date");
    const target = param === "today" ? ctDate(new Date()) : param || ctDate(new Date(Date.now() - 86400000));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(target)) {
      return NextResponse.json({ error: "bad date" }, { status: 400 });
    }
    const start = ctStartOfDay(target);
    const end = new Date(start.getTime() + 86400000);

    const headers: Record<string, string> = {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "Content-Type": "application/json",
    };

    // Pull visitors active on/after the target day (paginated; table is small).
    let rows: Array<{ visitor_id: string; first_seen: string; last_seen: string; meta: any }> = [];
    let offset = 0;
    const limit = 2000;
    for (;;) {
      const url =
        `${SUPABASE_URL}/rest/v1/visitors?select=visitor_id,first_seen,last_seen,meta` +
        `&last_seen=gte.${encodeURIComponent(start.toISOString())}` +
        `&order=last_seen.asc&limit=${limit}&offset=${offset}`;
      const res = await fetch(url, { headers });
      if (!res.ok) {
        return NextResponse.json({ error: `supabase read failed: ${res.status}` }, { status: 502 });
      }
      const batch = (await res.json().catch(() => [])) as typeof rows;
      rows = rows.concat(batch);
      if (batch.length < limit) break;
      offset += limit;
      if (offset > 50000) break; // sanity cap
    }

    let newVisitors = 0;
    let returningVisitors = 0;
    let sessions = 0;
    let pageviews = 0;
    const paths: Record<string, number> = {};
    const refs: Record<string, number> = {};

    for (const r of rows) {
      if (r.visitor_id && r.visitor_id.startsWith("test-")) continue; // synthetic beacons
      const firstDay = ctDate(r.first_seen);
      const lastDay = ctDate(r.last_seen);
      if (firstDay === target) newVisitors += 1;
      if (lastDay === target && firstDay < target) returningVisitors += 1;
      const bucket = (r.meta?.daily?.[target] || null) as DayBucket | null;
      if (!bucket) continue;
      // only count bucket if the activity actually falls inside the target CT day
      sessions += bucket.s || 0;
      pageviews += bucket.v || 0;
      for (const [p, n] of Object.entries(bucket.paths || {})) paths[p] = (paths[p] || 0) + (n as number);
      for (const [h, n] of Object.entries(bucket.refs || {})) refs[h] = (refs[h] || 0) + (n as number);
    }

    const topPages = Object.entries(paths).sort((a, b) => b[1] - a[1]).slice(0, 10);
    const topRefs = Object.entries(refs).sort((a, b) => b[1] - a[1]).slice(0, 10);

    // Signups: profiles rows are auto-created by the on_auth_user_created
    // trigger the moment a user signs up, so counting created_at in the
    // target window = signups that day. count=exact + limit=1 keeps it cheap.
    let signups = 0;
    try {
      const suRes = await fetch(
        `${SUPABASE_URL}/rest/v1/profiles?select=user_id` +
          `&created_at=gte.${encodeURIComponent(start.toISOString())}` +
          `&created_at=lt.${encodeURIComponent(end.toISOString())}&limit=1`,
        { headers: { ...headers, Prefer: "count=exact" } },
      );
      const cr = suRes.headers.get("content-range") || "";
      const m = cr.split("/")[1];
      signups = m && /^\d+$/.test(m) ? parseInt(m, 10) : 0;
    } catch {
      signups = 0;
    }

    const digest = {
      date: target,
      generated_at: new Date().toISOString(),
      visitors: { new: newVisitors, returning: returningVisitors },
      sessions,
      pageviews,
      signups,
      top_pages: topPages.map(([path, views]) => ({ path, views })),
      top_referrers: topRefs.map(([host, views]) => ({ host, views })),
    };

    // Ensure the public bucket exists (idempotent).
    await fetch(`${SUPABASE_URL}/storage/v1/bucket`, {
      method: "POST",
      headers,
      body: JSON.stringify({ name: BUCKET, public: true }),
    }).catch(() => {});

    const put = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/digests/${target}.json`, {
      method: "PUT",
      headers: { ...headers, "x-upsert": "true", "Content-Type": "application/json" },
      body: JSON.stringify(digest),
    });
    if (!put.ok) {
      return NextResponse.json({ error: `storage write failed: ${put.status}` }, { status: 502 });
    }

    return NextResponse.json({ ok: true, ...digest });
  } catch (e) {
    return NextResponse.json({ error: String(e).slice(0, 200) }, { status: 500 });
  }
}

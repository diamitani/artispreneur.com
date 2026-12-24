import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { buildBookingDraft, BOOKING_JOB, readBookingInput } from "@/lib/artie/booking-follow-up";
import { isValidSiteSlug } from "@/lib/epk/publish";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "private, no-store" };
const response = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  NextResponse.json(body, { status, headers: { ...noStore, ...extra } });
const unavailable = () => response({ error: "The booking job is unavailable right now. Nothing was sent." }, 503);

export async function GET() {
  if (!isSupabaseConfigured()) return unavailable();
  const user = await getRequestUser();
  if (!user) return response({ error: "Sign in to open this job." }, 401);
  const db = createServiceClient({ fetchCache: "no-store" });
  const [kits, runs] = await Promise.all([
    db.from("epk_packages").select("id,slug:package->website->>slug")
      .eq("user_id", user.id).filter("package->website->>published", "eq", "true")
      .order("updated_at", { ascending: false }).limit(50),
    db.from("agent_runs").select("id,finished_at")
      .eq("user_id", user.id).filter("input->>kind", "eq", BOOKING_JOB).eq("status", "succeeded")
      .order("finished_at", { ascending: false }).limit(10),
  ]);
  if (kits.error || runs.error) return unavailable();
  return response({
    kits: (kits.data ?? []).flatMap((kit) => typeof kit.slug === "string" && isValidSiteSlug(kit.slug) ? [{ id: kit.id, slug: kit.slug }] : []),
    runs: (runs.data ?? []).map((run) => ({ id: run.id, at: run.finished_at })),
  });
}

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) return unavailable();
  const user = await getRequestUser();
  if (!user) return response({ error: "Sign in to draft a follow-up." }, 401);
  if (req.headers.get("sec-fetch-site") === "cross-site" || !/^application\/json(?:\s*;|$)/i.test(req.headers.get("content-type") ?? "")) {
    return response({ error: "Invalid request." }, 400);
  }
  const rate = await checkEndpointRateLimit(user.id, "services-run");
  if (!rate.allowed) return response({ error: "Too many drafts in a short time. Try again later." }, 429, { "Retry-After": String(rate.retryAfterSeconds) });
  // Bound actual bytes as well as the declared length. No oversized paste reaches JSON parsing.
  const reader = req.body?.getReader();
  if (!reader) return response({ error: "Missing draft details." }, 400);
  let raw = "";
  let bytes = 0;
  const decoder = new TextDecoder();
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 4096) {
        await reader.cancel();
        return response({ error: "Send only the selected booking details, not the full thread." }, 413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
  } catch { return response({ error: "Could not read the request." }, 400); }
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return response({ error: "Invalid request." }, 400); }
  const input = readBookingInput(body);
  if (!input) return response({ error: "Check the recipient and subject. Use a short booking detail without private identifiers or links." }, 422);
  const startedAt = new Date().toISOString();
  const db = createServiceClient({ fetchCache: "no-store" });
  const { data: kit, error } = await db.from("epk_packages").select("slug:package->website->>slug")
    .eq("id", input.epkId).eq("user_id", user.id)
    .filter("package->website->>published", "eq", "true").maybeSingle();
  if (error) return unavailable();
  if (typeof kit?.slug !== "string" || !isValidSiteSlug(kit.slug)) {
    return response({ error: "Choose one of your published press kits." }, 422);
  }
  // The same slug must resolve to one real, published site and exactly this user's kit.
  const destination = await db.from("epk_packages").select("id,user_id,html:package->website->>publishedHtml")
    .filter("package->website->>slug", "eq", kit.slug)
    .filter("package->website->>published", "eq", "true").limit(2);
  if (destination.error) return unavailable();
  const rows = destination.data ?? [];
  if (rows.length !== 1 || rows[0].id !== input.epkId || rows[0].user_id !== user.id || !rows[0].html) {
    return response({ error: "This press kit does not have a confirmed public page. Pick another or republish it and try again." }, 422);
  }
  const id = randomUUID();
  const draft = buildBookingDraft(input, kit.slug, id);
  if (!draft) return response({ error: "The draft could not pass its checks. Try a short booking detail, such as the event name." }, 422);
  const at = new Date().toISOString();
  // Persist only the run receipt, not the thread, recipient, subject, or draft text.
  const stored = await db.from("agent_runs").insert({ id, user_id: user.id, status: "succeeded",
    input: { kind: BOOKING_JOB, source: "artist_selected_thread_detail" },
    output: { state: draft.status, approval: "not_reviewed", send: "not_supported" },
    started_at: startedAt, finished_at: at });
  if (stored.error) return unavailable();
  return response({ draft, receipt: { id, at } }, 201);
}

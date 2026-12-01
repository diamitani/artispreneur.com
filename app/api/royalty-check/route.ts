import { NextRequest, NextResponse } from "next/server";
import { getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { selfCheck, validateCheckRequest } from "@/lib/royalty-check/check";
import { createCheck } from "@/lib/royalty-check/server";
import { sendRoyaltyCheckOperatorAlert, sendRoyaltyCheckReceivedEmail } from "@/lib/email/service";
import { MANUAL_REGISTRY_CHECKS, verifySongsLive } from "@/lib/spine/musicbrainz";

/** Songs verified live per request (MusicBrainz allows about 1 request/second). */
const LIVE_ISRC_MAX = 3;

/**
 * /api/royalty-check — free Royalty Health Check request. No account needed.
 *
 * POST { email, artistName, legalName?, country?, pro, publisher?, distributor?, mlc,
 *        soundexchange, splits, listeners, songs (one per line), source?, website (honeypot) }
 *   → { ok, selfCheck, stored, liveIsrc }
 *
 * liveIsrc: up to LIVE_ISRC_MAX supplied ISRCs are looked up live on the
 * public MusicBrainz database (no key). PRO, MLC and SoundExchange records
 * are not checked live; liveIsrc.manual lists where they are checked by hand.
 *
 * The self-check is returned even if storage is down, so the artist always gets an answer.
 * We never ask for passwords, tax numbers or bank details.
 */
export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (isSupabaseConfigured()) {
    const rate = await checkEndpointRateLimit(`ip:${ip}`, "royalty-check");
    if (!rate.allowed) {
      return NextResponse.json({ error: "Too many requests. Try again in a few minutes." }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } });
    }
  }

  const parsed = validateCheckRequest(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const results = selfCheck(parsed.value);

  // Bots fill the hidden field. Show them the same result, but store and send nothing.
  if (typeof body.website === "string" && body.website.trim()) {
    return NextResponse.json({ ok: true, selfCheck: results, stored: false });
  }

  const liveIsrc = await verifySongsLive(parsed.value.songs, { max: LIVE_ISRC_MAX, delayMs: 1000, timeoutMs: 4000 })
    .then((songs) => ({ source: "MusicBrainz (public, live)", songs, skipped: Math.max(0, parsed.value.songs.filter((s) => s.isrc).length - LIVE_ISRC_MAX), manual: MANUAL_REGISTRY_CHECKS }))
    .catch(() => null);

  const user = isSupabaseConfigured() ? await getRequestUser().catch(() => null) : null;
  const id = await createCheck(parsed.value, results, user?.id);

  if (id) {
    const atRisk = results.filter((r) => r.status === "at_risk").map((r) => r.title);
    await Promise.allSettled([
      sendRoyaltyCheckReceivedEmail(parsed.value.email, { artistName: parsed.value.artistName, songCount: parsed.value.songs.length, atRisk }),
      sendRoyaltyCheckOperatorAlert({
        artistName: parsed.value.artistName,
        email: parsed.value.email,
        songCount: parsed.value.songs.length,
        listeners: parsed.value.listeners,
      }),
    ]);
  }

  return NextResponse.json({ ok: true, selfCheck: results, stored: Boolean(id), liveIsrc });
}

import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import {
  STEPS,
  isStepId,
  isValidEmail,
  isValidJourneyId,
  journeyProgress,
  orderedSteps,
  type Path,
  type StepId,
} from "@/lib/official/journey";
import { getMilestones, getPublicEinCount, setMilestone, upsertJourney } from "@/lib/official/server";
import { writeEin } from "@/lib/ein/status";
import { sendOfficialProgressEmail } from "@/lib/email/service";

/**
 * /api/official — Get Official funnel. No account needed.
 *
 * GET  ?j=<journeyId>  → { steps, path, einCount }  (restore progress on another device; public count)
 * POST { journeyId, action, ... }
 *   action "start"     { path?, source? }            create/refresh the journey
 *   action "complete"  { step, partner? }            artist says they finished a step
 *   action "undo"      { step }                      un-tick a step
 *   action "email"     { email, steps?, path? }      save progress by email (+ one progress email)
 *   action "profile"   { path?, stateCode?, artistName? }
 *
 * Always answers 202 on valid input, even if storage is down, so the page never breaks.
 * We never accept or store an EIN, SSN or any tax number.
 */

function str(v: unknown, max = 120): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}
function asPath(v: unknown): Path | undefined {
  return v === "sole-prop" || v === "company" ? v : undefined;
}

export async function GET(req: NextRequest) {
  const j = req.nextUrl.searchParams.get("j");
  const einCount = await getPublicEinCount();
  if (!isValidJourneyId(j)) return NextResponse.json({ steps: [], path: null, einCount });
  const m = await getMilestones(j);
  return NextResponse.json({ steps: m?.steps ?? [], path: m?.path ?? null, einCount });
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }

  const journeyId = body.journeyId;
  if (!isValidJourneyId(journeyId)) return NextResponse.json({ error: "Missing journey id." }, { status: 400 });

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (isSupabaseConfigured()) {
    const rate = await checkEndpointRateLimit(`ip:${ip}`, "official");
    if (!rate.allowed) {
      return NextResponse.json({ error: "Too many requests. Try again in a minute." }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } });
    }
  }

  const action = str(body.action, 20);
  const user = isSupabaseConfigured() ? await getRequestUser().catch(() => null) : null;
  const base = { userId: user?.id, email: user?.email };

  switch (action) {
    case "start": {
      await upsertJourney(journeyId, { ...base, path: asPath(body.path), source: str(body.source, 40) || undefined });
      return NextResponse.json({ ok: true }, { status: 202 });
    }
    case "profile": {
      const stateCode = str(body.stateCode, 2).toUpperCase();
      await upsertJourney(journeyId, {
        ...base,
        path: asPath(body.path),
        stateCode: /^[A-Z]{2}$/.test(stateCode) ? stateCode : undefined,
        artistName: str(body.artistName, 120) || undefined,
      });
      return NextResponse.json({ ok: true }, { status: 202 });
    }
    case "complete":
    case "undo": {
      if (!isStepId(body.step)) return NextResponse.json({ error: "Unknown step." }, { status: 400 });
      await upsertJourney(journeyId, base);
      const stored = await setMilestone(journeyId, body.step, action === "complete", str(body.partner, 40) || undefined);
      // A signed-in artist's EIN tick also goes on their own record.
      if (body.step === "ein" && user && isSupabaseConfigured()) {
        await writeEin(createServiceClient(), user.id, action === "complete" ? "done" : "reset", "official");
      }
      return NextResponse.json({ ok: true, stored }, { status: 202 });
    }
    case "email": {
      const email = str(body.email, 200).toLowerCase();
      if (!isValidEmail(email)) return NextResponse.json({ error: "That email doesn't look right." }, { status: 400 });
      if (isSupabaseConfigured()) {
        const rate = await checkEndpointRateLimit(`ip:${ip}`, "official-email");
        if (!rate.allowed) return NextResponse.json({ error: "Too many tries. Wait a few minutes." }, { status: 429 });
      }
      const path = asPath(body.path) ?? "sole-prop";
      const stored = await upsertJourney(journeyId, { ...base, email, path });

      // Sync whatever the device already has, so ticks made before the email are counted too.
      const steps = Array.isArray(body.steps) ? (body.steps.filter(isStepId) as StepId[]) : [];
      await Promise.all(steps.map((s) => setMilestone(journeyId, s, true)));

      const done = new Set(steps);
      const progress = journeyProgress(path, done);
      const origin = process.env.NEXT_PUBLIC_SITE_URL || req.nextUrl.origin;
      await sendOfficialProgressEmail(email, {
        doneTitles: orderedSteps(path).filter((s) => done.has(s.id)).map((s) => s.title),
        nextTitle: progress.next ? STEPS[progress.next].title : null,
        resumeUrl: `${origin}/official?j=${encodeURIComponent(journeyId)}`,
      }).catch(() => undefined);

      return NextResponse.json({ ok: true, stored }, { status: 202 });
    }
    default:
      return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  }
}

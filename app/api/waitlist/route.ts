import { NextResponse } from "next/server";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { getHumanService } from "@/lib/human-services";
import { getSkill } from "@/lib/skills/catalog";
import { CONTACT_EMAIL } from "@/lib/contact";

/**
 * POST /api/waitlist — soft-launch leads (WL-6 skill request, WL-7 human help).
 *
 * Body: { kind: "skill_request" | "human_service", email?, name?, ... }
 * Persists to waitlist_leads when Supabase + migration 012 are present.
 * Always returns 202 on valid input so the UI works without secrets / table.
 */

type Kind = "skill_request" | "human_service";

function asString(v: unknown, max = 240): string {
  if (typeof v !== "string") return "";
  return v.trim().slice(0, max);
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }

  const kind = asString(body.kind, 40) as Kind;
  if (kind !== "skill_request" && kind !== "human_service") {
    return NextResponse.json(
      { error: "kind must be skill_request or human_service" },
      { status: 400 },
    );
  }

  const email = asString(body.email, 200);
  const name = asString(body.name, 120);
  const note = asString(body.note, 2000);
  const skillSlug = asString(body.skillSlug, 120);
  const skillName = asString(body.skillName, 200);
  const serviceId = asString(body.serviceId, 120);

  if (kind === "skill_request") {
    const label = skillName || skillSlug || asString(body.request, 200);
    if (!label && !note) {
      return NextResponse.json(
        { error: "Tell us which skill you want (skillName or note)." },
        { status: 400 },
      );
    }
    if (skillSlug && !getSkill(skillSlug) && !skillName) {
      // Unknown slug is OK for free-form requests; only warn when empty.
    }
  }

  if (kind === "human_service") {
    if (!serviceId || !getHumanService(serviceId)) {
      return NextResponse.json(
        { error: "Pick a valid human service type." },
        { status: 400 },
      );
    }
  }

  const payload: Record<string, unknown> = {
    note: note || undefined,
    skillSlug: skillSlug || undefined,
    skillName: skillName || asString(body.request, 200) || undefined,
    serviceId: serviceId || undefined,
    serviceName: serviceId ? getHumanService(serviceId)?.name : undefined,
    source: asString(body.source, 80) || "web",
  };

  let stored = false;
  let userId: string | null = null;

  if (isSupabaseConfigured()) {
    try {
      const user = await getRequestUser();
      userId = user?.id ?? null;
      const sb = createServiceClient();
      const { error } = await sb.from("waitlist_leads").insert({
        kind,
        email: email || user?.email || null,
        name: name || null,
        payload,
        user_id: userId,
      });
      stored = !error;
      if (error) {
        // Table missing until migration 012 — still accept the lead.
        console.info("[api/waitlist] insert skipped:", error.message);
      }
    } catch (err) {
      console.info("[api/waitlist] persist unavailable:", err);
    }
  }

  const mailtoSubject =
    kind === "skill_request"
      ? encodeURIComponent(`Skill request: ${payload.skillName ?? "new skill"}`)
      : encodeURIComponent(`Human help waitlist: ${payload.serviceName ?? serviceId}`);
  const mailtoBody = encodeURIComponent(
    [
      name ? `Name: ${name}` : null,
      email ? `Email: ${email}` : null,
      kind === "skill_request"
        ? `Skill: ${payload.skillName ?? skillSlug ?? "(custom)"}`
        : `Service: ${payload.serviceName ?? serviceId}`,
      note ? `Note: ${note}` : null,
    ]
      .filter(Boolean)
      .join("\n"),
  );

  return NextResponse.json(
    {
      ok: true,
      stored,
      kind,
      mailto: `mailto:${CONTACT_EMAIL}?subject=${mailtoSubject}&body=${mailtoBody}`,
      message: stored
        ? "You're on the list — we'll follow up by email."
        : "Request received. If you don't hear back, email us from the link we return.",
    },
    { status: 202 },
  );
}

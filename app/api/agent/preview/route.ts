import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateText } from "ai";
import { paidModel } from "@/lib/ai/provider";
import { getSkills } from "@/lib/skills/catalog";
import { checkEndpointRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const maxDuration = 20;

const PreviewSchema = z.object({
  prompt: z.string().trim().min(2).max(600),
  track: z.enum(["independent", "enterprise"]).optional().default("independent"),
  focus: z.string().max(60).optional().default("all"),
});

function matchRelevantSkills(prompt: string, track: "independent" | "enterprise") {
  const words = prompt
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2);
  const skills = getSkills();

  const scored = skills
    .map((s) => {
      const hay = `${s.slug} ${s.name} ${s.category} ${s.tagline} ${s.blurb}`.toLowerCase();
      let score = 0;
      for (const w of words) {
        if (hay.includes(w)) score += 2;
      }
      if (track === "enterprise" && (s.desk === "business" || s.slug.includes("split") || s.slug.includes("catalogue"))) {
        score += 1;
      }
      return { skill: s, score };
    })
    .sort((a, b) => b.score - a.score);

  const top = scored.filter((x) => x.score > 0).slice(0, 3).map((x) => x.skill);
  if (top.length > 0) return top;
  return skills.filter((s) =>
    ["create-an-epk", "create-split-sheet-agreement", "register-with-pro"].includes(s.slug),
  );
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "public-preview";
  const rate = await checkEndpointRateLimit(`preview:${ip}`, "chat").catch(() => ({
    allowed: true,
    retryAfterSeconds: 0,
  }));
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Preview rate limit reached. Sign in free for full Artie workspace access." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = PreviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a short goal or question." }, { status: 422 });
  }

  const { prompt, track, focus } = parsed.data;
  const matched = matchRelevantSkills(prompt, track);

  let summary = "";
  let modelUsed = "deterministic-pal";

  if (process.env.AI_GATEWAY_API_KEY) {
    try {
      const model = paidModel(process.env.AI_MODEL?.trim() || "openai/gpt-4o-mini");
      const skillSummary = matched.map((s) => `- ${s.name} (${s.slug}): ${s.tagline}`).join("\n");
      const { text } = await generateText({
        model,
        maxOutputTokens: 280,
        system: `You are Artie, the Artispreneur AI Music Operating Partner ("Art Means Business.").
Mode: ${track === "enterprise" ? "Enterprise / Label / Management Roster" : "Independent Artist / Producer / Songwriter"}.
Focus filter: ${focus}.
Matched music business skills available:
${skillSummary}

Give a sharp, practical 3-step action plan in plain English (under 90 words total, no em-dashes, no invented stream numbers, emails, or venue addresses). End with one concrete next step inside Artispreneur. Use artist-facing language only, not internal product or vendor names. Never claim a lookup, sync, filing or send happened in this preview. Multi-artist shared workspaces are still developing.`,
        prompt,
      });
      summary = text.trim();
      modelUsed = process.env.AI_MODEL?.trim() || "openai/gpt-4o-mini";
    } catch {
      summary = "";
    }
  }

  if (!summary) {
    summary =
      track === "enterprise"
        ? `For your roster request, consider ${matched.map((s) => s.name).join(", ")}. Step 1: Work from one artist account and its confirmed facts. Step 2: Prepare a draft with the relevant tool. Step 3: Review it before any sharing. Multi-artist shared access is still developing.`
        : `Artie matched ${matched.map((s) => s.name).join(", ")} for your goal. Step 1: Capture your artist record once so nothing is retyped. Step 2: Run your first skill to generate a press-ready deliverable. Step 3: Save it to your Artist Vault and sync your connected apps.`;
  }

  return NextResponse.json({
    ok: true,
    track,
    model: modelUsed,
    summary,
    skills: matched.map((s) => ({
      slug: s.slug,
      name: s.name,
      desk: s.desk,
      tagline: s.tagline,
      href: `/services/${s.slug}`,
      runHref: `/app/rostr?skill=${encodeURIComponent(s.slug)}`,
    })),
    recommendedApps: ["Gmail", "Google Drive", "Spotify", "Google Calendar"],
    nextHref: `/intake?goal=${encodeURIComponent(prompt.slice(0, 200))}`,
  });
}

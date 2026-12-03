import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generatePopPackage, type PopInput } from "@/lib/rostr/pop";
import { getRequestUser } from "@/lib/supabase/server";

export const maxDuration = 30;

const text = (max: number) => z.string().trim().min(1).max(max);

const PopRequestSchema = z.object({
  projectName: text(200),
  rawAsk: text(4000),
  owner: text(200).optional(),
  manager: text(200).optional(),
  primaryGoal: text(1000).optional(),
  targetAudience: text(1000).optional(),
  timelineWeeks: z.number().int().min(1).max(104).optional(),
  knownConstraints: z.array(text(500)).max(20).optional(),
});

/**
 * POST /api/rostr/pop — planning drafts from the artist's own project brief.
 *
 * Signed-in only. Every field comes from the request; anything the artist did
 * not supply falls back to the neutral wording in lib/rostr/pop.ts, never to
 * someone else's name, company or tech stack.
 */
export async function POST(req: NextRequest) {
  const user = await getRequestUser().catch(() => null);
  if (!user) return NextResponse.json({ error: "Sign in to prepare planning drafts." }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const parsed = PopRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "A project name and a description of the project are required.", details: parsed.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  try {
    const input: PopInput = parsed.data;
    const popPackage = generatePopPackage(input);
    return NextResponse.json({
      success: true,
      wholenessScore: popPackage.wholenessScore,
      projectId: popPackage.projectId,
      projectName: popPackage.projectName,
      artifacts: popPackage.artifacts,
      timestamp: popPackage.generatedAt,
    });
  } catch (err: unknown) {
    console.error("[api/rostr/pop] error:", err);
    return NextResponse.json({ error: "The planning drafts could not be prepared." }, { status: 500 });
  }
}

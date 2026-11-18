import { NextRequest, NextResponse } from "next/server";
import { generatePopPackage, type PopInput } from "@/lib/rostr/pop";
import { getRequestUser } from "@/lib/supabase/server";

export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const user = await getRequestUser().catch(() => null);
    const body = await req.json();

    const input: PopInput = {
      projectName: body.projectName || "Apex Autonomous Project",
      rawAsk: body.rawAsk || "Scale artist operational velocity using autonomous agent harnesses and verified contracts.",
      owner: body.owner || (user?.email ? user.email.split("@")[0] : "Patrick Diamitani"),
      manager: body.manager || "Diamitani Industries, Inc.",
      primaryGoal: body.primaryGoal || "100% verified execution package with zero placeholders",
      targetAudience: body.targetAudience || "Artists, Label Operators & Creative Entrepreneurs",
      timelineWeeks: body.timelineWeeks || 4,
      techStack: body.techStack || {
        production: [
          "Next.js App Router (TypeScript)",
          "Vercel AI SDK Core",
          "Supabase Postgres + RLS",
          "Diagrid Catalyst Durable Backend",
          "Middle-Out Action Compressor",
        ],
      },
    };

    const popPackage = generatePopPackage(input);

    return NextResponse.json({
      success: true,
      wholenessScore: popPackage.wholenessScore,
      projectId: popPackage.projectId,
      projectName: popPackage.projectName,
      artifacts: popPackage.artifacts,
      timestamp: popPackage.generatedAt,
    });
  } catch (err: any) {
    console.error("[api/rostr/pop] error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to generate POP 11-artifact package" },
      { status: 500 }
    );
  }
}

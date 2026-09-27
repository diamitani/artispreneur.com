import { NextRequest, NextResponse } from "next/server";
import { generateArtistAgentSetup, IntakeInput } from "@/lib/agent/soul-builder";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const input: IntakeInput = {
      artistName: body.artistName || "Independent Artist",
      genre: body.genre || "Hip-hop / R&B",
      city: body.city || "Chicago, IL",
      careerStage: body.careerStage || "Developing Artist",
      proRegistered: body.proRegistered || "Not sure",
      primaryGoal: body.primaryGoal || "Release single and build streaming audience",
      monthlyListeners: body.monthlyListeners,
      targetMonthlyIncome: body.targetMonthlyIncome,
      strengths: body.strengths,
      barriers: body.barriers,
    };

    const setup = await generateArtistAgentSetup(input);

    return NextResponse.json({
      success: true,
      setup,
    });
  } catch (error) {
    console.error("[AgentBuilder] Error generating setup:", error);
    return NextResponse.json(
      { success: false, error: "Failed to generate agent setup" },
      { status: 500 }
    );
  }
}

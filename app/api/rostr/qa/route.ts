import { NextResponse } from "next/server";
import { testingAgent } from "@/lib/rostr/testing-agent";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function GET() {
  return handleAudit();
}

export async function POST() {
  return handleAudit();
}

async function handleAudit() {
  try {
    const report = await testingAgent.runFullAudit();
    return NextResponse.json({
      success: true,
      report,
      author: "Patrick Diamitani · Diamitani Industries, Inc.",
    });
  } catch (err: any) {
    console.error("[api/rostr/qa] error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to execute backend QA testing agent" },
      { status: 500 }
    );
  }
}

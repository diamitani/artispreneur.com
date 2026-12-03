import { NextResponse } from "next/server";
import { testingAgent } from "@/lib/rostr/testing-agent";
import { requireAdmin } from "@/lib/admin";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function GET() {
  return handleAudit();
}

export async function POST() {
  return handleAudit();
}

// Internal self-test of the harness. Operators only: it is not artist data
// and must not be reachable anonymously.
async function handleAudit() {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;
  try {
    const report = await testingAgent.runFullAudit();
    return NextResponse.json({
      success: true,
      report,
      author: "Patrick Diamitani · Diamitani Industries, Inc.",
    });
  } catch (err: unknown) {
    console.error("[api/rostr/qa] error:", err);
    return NextResponse.json(
      { error: "The QA run failed; see server logs." },
      { status: 500 }
    );
  }
}

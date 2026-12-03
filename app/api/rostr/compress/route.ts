import { NextRequest, NextResponse } from "next/server";
import { actionCompressor, type ActionNode } from "@/lib/rostr/compressor";
import { requireAdmin } from "@/lib/admin";

export const maxDuration = 30;

// Internal benchmark of the action compressor over a fixed sample graph.
// Its outputs are synthetic, so it is operators-only and never artist-facing.
export async function POST(req: NextRequest) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;
  try {
    const body = await req.json().catch(() => ({}));

    // Default live test DAG demonstrating Middle-Out Action Compression
    const sampleNodes: ActionNode[] = [
      {
        id: "verify_plan",
        name: "Verify Paid AI Plan & Token Allowance",
        dependencies: [],
        estimatedDurationMs: 40,
        execute: async () => ({ plan: "ai-unlimited", dailyCap: 5000000, verified: true }),
      },
      {
        id: "check_byok_encryption",
        name: "Check AES-256-GCM Hardware Encryption",
        dependencies: [],
        estimatedDurationMs: 35,
        execute: async () => ({ byokEncrypted: true, cipherMode: "GCM" }),
      },
      {
        id: "query_venue_routing",
        name: "Fetch Verified Arena Availability (West Coast)",
        dependencies: ["verify_plan"],
        estimatedDurationMs: 120,
        execute: async () => ({
          venues: [
            { name: "The Greek Theatre", city: "Los Angeles, CA", capacity: 5900 },
            { name: "Red Rocks Amphitheatre", city: "Morrison, CO", capacity: 9525 },
            { name: "Bill Graham Civic Auditorium", city: "San Francisco, CA", capacity: 8500 },
          ],
        }),
      },
      {
        id: "calculate_publishing_splits",
        name: "Audit 100.00% Dual Pool Rights & Master Splits",
        dependencies: ["verify_plan"],
        estimatedDurationMs: 110,
        execute: async () => ({ compositionTotal: 100.00, soundRecordingTotal: 100.00 }),
      },
      {
        id: "synthesize_tour_contract",
        name: "Compile Execution Contract & POP Package",
        dependencies: ["query_venue_routing", "calculate_publishing_splits"],
        estimatedDurationMs: 85,
        execute: async (ctx: Record<string, unknown>) => ({
          contractCompiled: true,
          venuesCount: Array.isArray(ctx.venues) ? ctx.venues.length : 0,
          splitsReconciled: true,
        }),
      },
    ];

    const nodesToRun = Array.isArray(body.nodes) && body.nodes.length > 0 ? body.nodes : sampleNodes;
    const plan = actionCompressor.analyzeAndCompress(nodesToRun, {});
    const execution = await actionCompressor.executeCompressedWorkflow(nodesToRun);

    return NextResponse.json({
      success: true,
      compressionRatio: plan.compressionRatio,
      estimatedCompressedLatencyMs: plan.estimatedCompressedLatencyMs,
      totalOriginalSteps: plan.totalOriginalSteps,
      compressedWaves: plan.compressedWaves,
      actualElapsedMs: execution.elapsedMs,
      handedOffToDurable: execution.handedOffToDurable,
      completedSteps: execution.completedSteps,
      context: execution.context,
    });
  } catch (err: unknown) {
    console.error("[api/rostr/compress] error:", err);
    return NextResponse.json(
      { error: "The compressor benchmark failed; see server logs." },
      { status: 500 }
    );
  }
}

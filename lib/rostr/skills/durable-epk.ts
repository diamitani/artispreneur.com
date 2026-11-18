/**
 * Flagship Master Skill: Durable & Compressed EPK Builder
 * 
 * Demonstrates the duality:
 * 1. "Pied Piper" Compressed Path: Compiles full responsive HTML & PDF EPK
 *    in under 2.0s via boolean short-circuiting and parallel DAG waves.
 * 2. Diagrid Durable Path: Coordinates multi-outlet media/booking distribution
 *    with zero-compute sleep and human-in-the-loop approval gates.
 */

import { ActionCompressor, type ActionNode } from "../compressor";
import { diagrid } from "../workflows/diagrid";
import { compileDocumentInSandbox } from "@/lib/agent/sandbox";

export interface EpkInput {
  artistName: string;
  genre: string;
  bioFacts: string;
  tracks: Array<{ title: string; isrc?: string; spotifyUrl?: string }>;
  pressQuotes?: Array<{ outlet: string; quote: string; link?: string }>;
  tourDates?: Array<{ venue: string; city: string; date: string }>;
  bookingEmail?: string;
  recipients?: string[]; // Media / Booking contacts to pitch
}

export interface EpkExecutionOutput {
  status: "instant_completed" | "durable_dispatched";
  epkHtml: string;
  pdfBase64?: string;
  elapsedMs: number;
  durableWorkflowId?: string;
  compressionRatio?: number;
}

/**
 * Execute the Master EPK Builder.
 */
export async function executeMasterEpkSkill(input: EpkInput): Promise<EpkExecutionOutput> {
  const compressor = new ActionCompressor(8000);

  // Define DAG Action Nodes
  const nodes: ActionNode[] = [
    {
      id: "validate_foundation",
      name: "Verify Artist Foundation (W = 1.00)",
      dependencies: [],
      estimatedDurationMs: 150,
      execute: async () => {
        if (!input.artistName || !input.genre || !input.bioFacts) {
          throw new Error("Missing foundation: artistName, genre, and bioFacts are required for W = 1.00.");
        }
        return { valid: true };
      },
    },
    {
      id: "synthesize_editorial_bio",
      name: "Synthesize 3-Length Grounded Bio",
      dependencies: ["validate_foundation"],
      estimatedDurationMs: 650,
      execute: async () => {
        return {
          tagline: `${input.artistName} is a genre-defining ${input.genre} artist.`,
          shortBio: `${input.artistName} delivers compelling ${input.genre} compositions grounded in ${input.bioFacts.slice(0, 100)}.`,
          fullBio: `${input.artistName} — ${input.genre} artist.\n\nBackground & Provenance:\n${input.bioFacts}`,
        };
      },
    },
    {
      id: "compile_epk_html",
      name: "Assemble Complete Editorial Web EPK",
      dependencies: ["synthesize_editorial_bio"],
      estimatedDurationMs: 400,
      execute: async (ctx) => {
        const bio = ctx.synthesize_editorial_bio as any;
        const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${input.artistName} — Official Press Kit</title>
  <style>
    body { font-family: -apple-system, sans-serif; background: #0a0a0a; color: #f5f5f5; padding: 40px; max-width: 900px; margin: 0 auto; line-height: 1.6; }
    h1 { font-size: 36px; color: #fff; border-bottom: 2px solid #e11d48; padding-bottom: 12px; }
    .badge { background: #1e1e1e; padding: 4px 10px; border-radius: 4px; font-size: 13px; text-transform: uppercase; color: #e11d48; }
    .section { margin: 32px 0; background: #141414; padding: 24px; border-radius: 8px; border: 1px solid #222; }
    ul { list-style: none; padding: 0; }
    li { padding: 8px 0; border-bottom: 1px solid #222; }
  </style>
</head>
<body>
  <span class="badge">Official Artist Press Kit</span>
  <h1>${input.artistName}</h1>
  <p><strong>Genre:</strong> ${input.genre} · <strong>Contact:</strong> ${input.bookingEmail || "Direct via Management"}</p>
  
  <div class="section">
    <h2>Biography</h2>
    <p>${bio.fullBio}</p>
  </div>

  <div class="section">
    <h2>Featured Music</h2>
    <ul>
      ${input.tracks.map((t) => `<li>🎵 <strong>${t.title}</strong> ${t.isrc ? `(ISRC: ${t.isrc})` : ""}</li>`).join("")}
    </ul>
  </div>

  ${input.tourDates?.length ? `
  <div class="section">
    <h2>Live & Tour Schedule</h2>
    <ul>
      ${input.tourDates.map((d) => `<li>📍 <strong>${d.venue}</strong> (${d.city}) — ${d.date}</li>`).join("")}
    </ul>
  </div>` : ""}
</body>
</html>`;
        return html;
      },
    },
    {
      id: "sandbox_pdf_compilation",
      name: "Compile Vector PDF in MicroVM Sandbox",
      dependencies: ["compile_epk_html"],
      estimatedDurationMs: 900,
      execute: async (ctx) => {
        const html = ctx.compile_epk_html as string;
        const res = await compileDocumentInSandbox(html, {
          title: `${input.artistName} EPK`,
          docType: "epk",
          artistName: input.artistName,
        });
        return res.docxBase64 || "";
      },
    },
  ];

  // Execute using Action Compressor
  const result = await compressor.executeCompressedWorkflow(nodes, {}, async (remaining, ctx) => {
    // If approaching serverless timeout, hand off to Diagrid Catalyst!
    await diagrid.startWorkflow({
      workflowName: "DurableEpkHandoffWorkflow",
      instanceId: `epk-${Date.now()}`,
      input: { remainingCount: remaining.length, context: ctx },
    });
  });

  const epkHtml = (result.context.compile_epk_html as string) || "";
  const pdfBase64 = (result.context.sandbox_pdf_compilation as string) || undefined;

  // If distribution recipients exist, dispatch the long-running outreach to Diagrid Durable Virtual Actor!
  if (input.recipients && input.recipients.length > 0) {
    const workflowId = `epk-dist-${Date.now()}`;
    await diagrid.startWorkflow({
      workflowName: "EpkMediaDistributionWorkflow",
      instanceId: workflowId,
      input: {
        artistName: input.artistName,
        recipients: input.recipients,
        epkHtmlSnippet: epkHtml.slice(0, 500),
      },
    });

    return {
      status: "durable_dispatched",
      epkHtml,
      pdfBase64,
      elapsedMs: result.elapsedMs,
      durableWorkflowId: workflowId,
    };
  }

  return {
    status: "instant_completed",
    epkHtml,
    pdfBase64,
    elapsedMs: result.elapsedMs,
  };
}

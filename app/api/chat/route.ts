import { streamText, Message } from "ai";
import { createGateway } from "@ai-sdk/gateway";
import { compilePalManifest } from "@/lib/rostr/pal";
import { rostrTools } from "@/lib/rostr/tools";

export const runtime = "edge";

export async function POST(req: Request) {
  try {
    const { messages, projectId = "default-project" }: { messages: Message[]; projectId?: string } = await req.json();
    const lastUserMessage = messages.filter((m) => m.role === "user").pop()?.content || "";

    // 1. PAL Compilation
    const manifest = compilePalManifest({
      projectId,
      agentId: "rostr-core-agent",
      goal: lastUserMessage,
    });

    // 2. Gateway Connection
    const apiKey = process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_AI_GATEWAY_KEY;
    if (!apiKey) {
      // Stream honest labeled mock response when gateway is not configured
      const encoder = new TextEncoder();
      const customStream = new ReadableStream({
        start(controller) {
          controller.enqueue(
            encoder.encode(
              `data: {"type":"text-delta","textDelta":"[ROSTR Gateway Alert] AI_GATEWAY_API_KEY is not configured in .env.local. Set your key to unlock live AI streaming."}\n\n`
            )
          );
          controller.close();
        },
      });
      return new Response(customStream, {
        headers: { "Content-Type": "text/event-stream" },
      });
    }

    const gateway = createGateway({ apiKey });
    const model = gateway(manifest.model || "openai/gpt-4o");

    // 3. Vercel AI SDK Stream
    const result = await streamText({
      model,
      messages: [
        {
          role: "system",
          content: `You are an autonomous ROSTR Agent executing under One Must Act principles.
Goal: ${manifest.goal}
Completion Criteria: ${manifest.completionCriteria.join("; ")}
Never output placeholder text (W=1 standard). Deliver whole, verified results.`,
        },
        ...messages,
      ],
      tools: rostrTools,
      maxSteps: manifest.maxSteps,
    });

    return result.toDataStreamResponse();
  } catch (error) {
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

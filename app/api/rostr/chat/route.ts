import { NextRequest } from "next/server";
import { POST as runChat } from "@/app/api/chat/route";

export const maxDuration = 300;

/**
 * The console is another view of the same agent, not a second unmetered
 * gateway. Reuse authentication, entitlements, quota, tools and approvals.
 * Its existing client consumes plain text, so flatten only text deltas.
 */
export async function POST(req: NextRequest) {
  const response = await runChat(req);
  if (!response.ok || !response.body || !response.headers.get("content-type")?.includes("text/event-stream")) return response;
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let pending = "";
  const stream = response.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      pending += decoder.decode(chunk, { stream: true });
      const lines = pending.split("\n"); pending = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data: ") || line === "data: [DONE]") continue;
        try {
          const part = JSON.parse(line.slice(6));
          if (part.type === "text-delta" && typeof part.delta === "string") controller.enqueue(encoder.encode(part.delta));
          if (part.type === "error") controller.enqueue(encoder.encode(`\n${typeof part.errorText === "string" ? part.errorText : "The request failed. Try again."}`));
        } catch { /* Non-data transport lines do not become artist content. */ }
      }
    },
  }));
  return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", ...(response.headers.get("x-conversation-id") ? { "x-conversation-id": response.headers.get("x-conversation-id")! } : {}) } });
}

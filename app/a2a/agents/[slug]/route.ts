import { serveRpc } from "@/lib/a2a/route-helpers";

export const dynamic = "force-dynamic";
// SendMessage runs the harness synchronously (one model call, 60 s function cap).
export const maxDuration = 60;

/** A2A JSON-RPC endpoint for one agent. See lib/a2a/gateway.ts. */
export async function POST(req: Request, { params }: { params: { slug: string } }) {
  return serveRpc(req, params.slug);
}
export async function GET() {
  return new Response(null, { status: 405, headers: { Allow: "POST" } });
}

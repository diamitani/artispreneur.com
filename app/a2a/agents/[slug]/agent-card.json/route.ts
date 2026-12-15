import { serveCard } from "@/lib/a2a/route-helpers";

export const dynamic = "force-dynamic";

/** A2A Agent Card for one agent (public, no auth: it only describes the agent). */
export async function GET(req: Request, { params }: { params: { slug: string } }) {
  return serveCard(req, params.slug);
}

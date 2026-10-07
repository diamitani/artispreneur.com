import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { getFunnel } from "@/lib/official/server";

/**
 * GET /api/admin/official — Get Official funnel for the operator console:
 * how many artists started, saved an email, and finished each step (EIN, LLC, bank, PRO,
 * claim tracks), plus outbound clicks per partner for affiliate reporting.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;
  const funnel = await getFunnel();
  if (!funnel) return NextResponse.json({ funnel: null, note: "Storage not configured or migration 025 not applied yet." });
  return NextResponse.json({ funnel });
}

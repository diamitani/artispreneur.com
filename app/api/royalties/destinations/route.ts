import { NextResponse } from "next/server";
import { DESTINATIONS, apiSummary } from "@/lib/royalties/destinations";

/** Public: where to register/claim and what API access really exists. */
export async function GET() {
  return NextResponse.json({ destinations: DESTINATIONS.map((d) => ({ ...d, summary: apiSummary(d) })) });
}

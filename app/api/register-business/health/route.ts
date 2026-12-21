import { NextResponse } from "next/server";
import { adapterHealth } from "@/lib/register-business/automation";

/** Adapter health for admins: versions, gates, contract checks. No PII. */
export const dynamic = "force-dynamic";
export async function GET() {
  return NextResponse.json(adapterHealth(), { headers: { "cache-control": "no-store" } });
}

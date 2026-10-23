import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { runCoverageAudit } from "@/lib/spine/audit";
import { lookupMlcWork, mlcConfigFromEnv, mlcConfigured } from "@/lib/spine/mlc";
import { operatorResultToRegistration } from "@/lib/spine/model";
import { loadSpineWorks, saveFindings, saveRegistration } from "@/lib/spine/server";
import type { RegistryId } from "@/lib/spine/types";

/**
 * /api/spine/audit: run a coverage audit for the signed in artist.
 * Combines MLC API lookups (when configured) with operator entered
 * results supplied in the body. Persists cited findings when migration
 * 037 is applied. Nothing here files anything with any registry.
 */
export async function POST(req: Request) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Audit storage is not configured yet." }, { status: 503 });
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const pro = body.pro === "ascap" ? "ascap" : "bmi";
  const sb = createServiceClient();
  const works = await loadSpineWorks(sb, user.id);

  const operatorRegs = (Array.isArray(body.operatorResults) ? body.operatorResults : [])
    .map((r) => {
      const row = r as Record<string, unknown>;
      return operatorResultToRegistration({
        workKey: String(row.workKey ?? ""),
        registry: String(row.registry ?? "") as RegistryId,
        status: (String(row.status ?? "unknown") as "registered" | "missing" | "wrong" | "unknown"),
        source: String(row.source ?? ""),
        lookupDate: String(row.lookupDate ?? ""),
        url: typeof row.url === "string" ? row.url : undefined,
      });
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  const config = mlcConfigFromEnv(process.env);
  const mlcRegs = [];
  if (mlcConfigured(config)) {
    for (const w of works.slice(0, 50)) {
      const res = await lookupMlcWork(config, { workKey: w.workKey, title: w.title, iswc: w.iswc });
      if (res.state === "found" || res.state === "missing") mlcRegs.push(res.registration);
    }
  }

  const result = runCoverageAudit({
    works,
    pro,
    operatorRegistrations: operatorRegs,
    mlcRegistrations: mlcRegs,
  });
  const runId = randomUUID();
  for (const reg of [...operatorRegs, ...mlcRegs]) await saveRegistration(sb, user.id, reg);
  const stored = await saveFindings(sb, user.id, result.findings, runId, `audit:${runId}`);
  return NextResponse.json({
    runId,
    stored,
    mlcState: mlcConfigured(config) ? "configured" : "not_configured",
    mlcNote: mlcConfigured(config) ? null : "MLC lookup not configured. Enroll in The MLC Data Access Hub and set MLC_API_BASE_URL and MLC_API_KEY.",
    findings: result.findings,
    queue: result.queue,
    reportText: result.reportText,
  });
}

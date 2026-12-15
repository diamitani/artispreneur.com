/**
 * The real harness behind the A2A gateway: calls the app's own run routes
 * in-process (same handlers the app uses), forwarding the caller's Bearer
 * token so each route authenticates and entitles the artist itself.
 */
import { NextRequest } from "next/server";
import { POST as createRun } from "@/app/api/harness/runs/route";
import { POST as executeRun } from "@/app/api/harness/runs/[runId]/execute/route";
import { GET as getRun } from "@/app/api/harness/runs/[runId]/route";
import type { Harness, HarnessResult } from "./gateway";

async function wrap<T>(res: Response): Promise<HarnessResult<T>> {
  let body: unknown = {};
  try { body = await res.json(); } catch { /* non-JSON */ }
  return { status: res.status, body: body as T, retryAfter: res.headers.get("retry-after") };
}

export function appHarness(origin: string, authorization: string): Harness {
  const url = (path: string) => `${origin}/api/harness/runs${path}`;
  const headers = { authorization, "content-type": "application/json" };
  return {
    async create({ goal, skill }) {
      const req = new NextRequest(url(""), { method: "POST", headers, body: JSON.stringify({ goal, agent: "artispreneur-master", skill }) });
      return wrap(await createRun(req));
    },
    async execute(runId) {
      const req = new NextRequest(url(`/${runId}/execute`), { method: "POST", headers });
      return wrap(await executeRun(req, { params: { runId } }));
    },
    async get(runId) {
      const req = new NextRequest(url(`/${runId}`), { method: "GET", headers });
      return wrap(await getRun(req, { params: { runId } }));
    },
  };
}

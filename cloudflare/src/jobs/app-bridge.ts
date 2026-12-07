/**
 * Worker → Next app calls, HMAC-signed with audience "app":
 *   POST {appBaseUrl}/api/agent-jobs/tools     run one app-side tool
 *   POST {appBaseUrl}/api/agent-jobs/callback  report the finished job
 */
import { APP_CALLBACK_PATH, APP_TOOLS_PATH, type JobCallbackBody, type ToolBridgeRequest, type ToolBridgeResponse } from "../../../lib/agent/job-contract";
import { signRequest } from "../../../lib/agent/job-signing";
import { isRetryableStatus } from "./model";

export class AppBridgeError extends Error {
  constructor(message: string, readonly status: number, readonly retryable: boolean) {
    super(message);
    this.name = "AppBridgeError";
  }
}

/** Origins the runtime may call back. Empty list = any https origin (jobs are already signed by the app). */
export function parseAllowedOrigins(raw: string | undefined): string[] {
  return (raw ?? "").split(",").map((s) => s.trim().replace(/\/+$/, "")).filter(Boolean);
}

export function isAllowedAppOrigin(baseUrl: string, allowed: readonly string[]): boolean {
  let u: URL;
  try { u = new URL(baseUrl); } catch { return false; }
  const local = u.hostname === "localhost" || u.hostname === "127.0.0.1";
  if (u.protocol !== "https:" && !local) return false;
  return allowed.length === 0 || allowed.includes(u.origin);
}

async function signedPost(secret: string, baseUrl: string, path: string, payload: unknown, fetchImpl: typeof fetch): Promise<Response> {
  const url = new URL(path, baseUrl);
  const body = JSON.stringify(payload);
  const headers = await signRequest(secret, { audience: "app", method: "POST", path: `${url.pathname}${url.search}`, body });
  return fetchImpl(url.toString(), { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body });
}

/**
 * Run one tool in the app. 4xx answers become a tool error the model sees
 * (no retry); 5xx / network errors throw retryable so the workflow step retries.
 */
export async function callAppTool(
  opts: { secret: string; baseUrl: string; fetchImpl?: typeof fetch },
  req: ToolBridgeRequest,
): Promise<unknown> {
  const res = await signedPost(opts.secret, opts.baseUrl, APP_TOOLS_PATH, req, opts.fetchImpl ?? fetch);
  if (res.ok) {
    const data = (await res.json()) as ToolBridgeResponse;
    return data.output;
  }
  if (isRetryableStatus(res.status)) throw new AppBridgeError(`app tool bridge HTTP ${res.status}`, res.status, true);
  let error = `The app refused this tool call (HTTP ${res.status}).`;
  try {
    const data = (await res.json()) as { error?: unknown };
    if (typeof data.error === "string") error = data.error.slice(0, 300);
  } catch { /* not JSON */ }
  return { error };
}

export async function postCallback(
  opts: { secret: string; baseUrl: string; fetchImpl?: typeof fetch },
  body: JobCallbackBody,
): Promise<void> {
  const res = await signedPost(opts.secret, opts.baseUrl, APP_CALLBACK_PATH, body, opts.fetchImpl ?? fetch);
  if (!res.ok) throw new AppBridgeError(`app callback HTTP ${res.status}`, res.status, isRetryableStatus(res.status));
}

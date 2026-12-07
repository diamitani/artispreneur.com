/**
 * Status of the one agents runtime (server-only).
 *
 * Every agent runs on a single Cloudflare Worker (cloudflare/, "artispreneur-agents"):
 * the 58 ticketed draft agents and the durable background jobs. This file only
 * reports whether that Worker is configured and answering. It never starts work
 * and never reports a task as complete: an earlier version ran a local no-op
 * pipeline and returned "completed", which was a fake finished state.
 *
 * Long tasks start from Ask Artie (/api/chat → lib/agent/long-run.ts).
 */
import "server-only";
import { agentsRuntimeUrl } from "@/lib/agent/runtime-config";

export interface CloudflareAgentStatus {
  configured: boolean;
  endpointHost: string | null;
  /** "cloudflare_edge" only when the Worker answered and background jobs are configured on it. */
  mode: "cloudflare_edge" | "local_vercel_ai";
  workerHealthy: boolean;
}

export async function getCloudflareAgentStatus(): Promise<CloudflareAgentStatus> {
  const raw = agentsRuntimeUrl();
  let url: URL | null = null;
  try { url = raw ? new URL(raw) : null; } catch { url = null; }
  if (!url || url.protocol !== "https:") {
    return { configured: false, endpointHost: null, mode: "local_vercel_ai", workerHealthy: false };
  }
  const base = `${url.origin}${url.pathname}`.replace(/\/+$/, "");
  try {
    const res = await fetch(`${base}/healthz`, { signal: AbortSignal.timeout(4000), cache: "no-store" });
    const body = res.ok ? ((await res.json().catch(() => ({}))) as { jobs_configured?: unknown }) : {};
    const healthy = res.ok && body.jobs_configured === true;
    return { configured: true, endpointHost: url.hostname, mode: healthy ? "cloudflare_edge" : "local_vercel_ai", workerHealthy: healthy };
  } catch {
    return { configured: true, endpointHost: url.hostname, mode: "local_vercel_ai", workerHealthy: false };
  }
}

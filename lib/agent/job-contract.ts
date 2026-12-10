/**
 * The wire contract between the Next app and the Cloudflare agent runtime
 * (cloudflare/src/jobs). Pure types and constants: imported by both sides,
 * so neither can drift. JSON-serialisable only.
 *
 *   app → Worker   POST /jobs, GET /jobs/:id?user=, DELETE /jobs/:id?user=
 *                  (HMAC, audience "worker"; see job-signing.ts)
 *   Worker → app   POST /api/agent-jobs/tools     run one app-side tool
 *                  POST /api/agent-jobs/callback  job finished / failed
 *                  (HMAC, audience "app")
 */

export const APP_TOOLS_PATH = "/api/agent-jobs/tools";
export const APP_CALLBACK_PATH = "/api/agent-jobs/callback";

/** One tool the model may call during a job. `runs` says who executes it. */
export interface JobToolSpec {
  name: string;
  description: string;
  /** JSON Schema (object) for the tool input. */
  parameters: Record<string, unknown>;
  /** "worker": implemented inside the runtime; "app": bridged back to the Next app. */
  runs: "worker" | "app";
}

export interface JobTurn {
  role: "user" | "assistant";
  content: string;
}

/** Everything the runtime needs to run the agent loop without calling back for context. */
export interface JobRun {
  /** The full system prompt the chat would have used (shared prompt + agent soul + account context). */
  system: string;
  /** Recent conversation, text only, ending with the artist's request. */
  messages: JobTurn[];
  /** Gateway model id, e.g. "anthropic/claude-sonnet-4.5". */
  model: string;
  maxSteps: number;
  maxOutputTokens: number;
  tools: JobToolSpec[];
  /** Origin of the Next app for tool calls and the completion callback, e.g. "https://www.artispreneur.com". */
  appBaseUrl?: string;
}

/** Opaque to the runtime: echoed back on tool calls and the callback. */
export interface JobMeta {
  /** Artie only: the Worker must not create a job after this UNIX ms deadline. */
  enqueueBy?: number;
  title?: string;
  deskId?: string | null;
  conversationId?: string | null;
  skillSlug?: string | null;
  /** Team member id from lib/agents/specialists that owns the job (echoed back, never trusted for authz). */
  team?: string | null;
  /** How the app settles spend when the job ends. */
  billing?: {
    mode: "credits" | "tokens" | "none";
    reservationId?: string;
    reserved?: number;
    reservedTokens?: number;
    capAtReserve?: boolean;
  };
}

export interface JobFile {
  file_id: string;
  file_name: string;
  format?: string;
  download_url: string;
}

export interface JobUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface JobResult {
  text: string;
  files: JobFile[];
  steps: number;
  toolCalls: number;
  usage: JobUsage;
  /** AI Gateway generation ids, so the app can settle at the real cost. */
  generationIds: string[];
  model: string;
}

export interface ToolBridgeRequest {
  jobId: string;
  userId: string;
  toolName: string;
  toolCallId: string;
  input: unknown;
  meta: JobMeta;
}

export interface ToolBridgeResponse {
  ok: boolean;
  output: unknown;
}

export interface JobCallbackBody {
  jobId: string;
  userId: string;
  agentKind: string;
  state: "succeeded" | "failed";
  result?: JobResult;
  error?: string;
  meta: JobMeta;
}

/** Pull downloadable files out of a tool result (create_file, EPK PDF, compiled deliverables). */
export function filesFromToolOutput(output: unknown): JobFile[] {
  const found: JobFile[] = [];
  const visit = (v: unknown, depth: number) => {
    if (!v || typeof v !== "object" || depth > 3) return;
    if (Array.isArray(v)) { v.forEach((x) => visit(x, depth + 1)); return; }
    const o = v as Record<string, unknown>;
    if (typeof o.file_id === "string" && typeof o.download_url === "string" && o.download_url.startsWith("/api/files/")) {
      found.push({
        file_id: o.file_id,
        file_name: typeof o.file_name === "string" ? o.file_name : "file",
        ...(typeof o.format === "string" ? { format: o.format } : {}),
        download_url: o.download_url,
      });
      return;
    }
    for (const x of Object.values(o)) visit(x, depth + 1);
  };
  visit(output, 0);
  return found;
}

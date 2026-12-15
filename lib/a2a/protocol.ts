/**
 * A2A (Agent2Agent) protocol 1.0, JSON-RPC binding: the pure parts.
 * Spec: https://a2a-protocol.org/latest/specification/
 *
 * Nothing here touches the network, the database or a model. The gateway
 * (gateway.ts) wires these helpers to the app's existing run harness.
 * Safe to import anywhere, including tests.
 */

export const A2A_VERSION = "1.0";
export const A2A_MAX_BODY_BYTES = 32_768;
/** The harness takes the whole request as one goal and caps it here. */
export const A2A_MAX_TEXT_CHARS = 6000;

/** Spec error codes (section "Error Handling") plus the JSON-RPC standard ones. */
export const A2A_ERRORS = {
  ParseError: -32700,
  InvalidRequest: -32600,
  MethodNotFound: -32601,
  InvalidParams: -32602,
  InternalError: -32603,
  TaskNotFound: -32001,
  TaskNotCancelable: -32002,
  PushNotificationNotSupported: -32003,
  UnsupportedOperation: -32004,
  ContentTypeNotSupported: -32005,
  VersionNotSupported: -32009,
} as const;

export type A2ATaskState =
  | "TASK_STATE_SUBMITTED" | "TASK_STATE_WORKING" | "TASK_STATE_COMPLETED"
  | "TASK_STATE_FAILED" | "TASK_STATE_CANCELED" | "TASK_STATE_INPUT_REQUIRED"
  | "TASK_STATE_REJECTED" | "TASK_STATE_AUTH_REQUIRED";

export type A2APart = { text: string; mediaType?: string } | { data: unknown; mediaType?: string };
export interface A2AMessage {
  messageId: string;
  role: "ROLE_USER" | "ROLE_AGENT";
  parts: A2APart[];
  taskId?: string;
  contextId?: string;
  metadata?: Record<string, unknown>;
}
export interface A2AArtifact { artifactId: string; name: string; description?: string; parts: A2APart[] }
export interface A2ATask {
  id: string;
  contextId: string;
  status: { state: A2ATaskState; message?: A2AMessage; timestamp?: string };
  artifacts?: A2AArtifact[];
  metadata?: Record<string, unknown>;
}

export class A2AError extends Error {
  constructor(readonly code: number, message: string, readonly reason?: string, readonly metadata?: Record<string, string>) { super(message); }
}

export function rpcResult(id: unknown, result: unknown) {
  return { jsonrpc: "2.0" as const, id: id ?? null, result };
}

/** Error `data` is a list of typed objects (spec); ErrorInfo carries a machine reason. */
export function rpcError(id: unknown, err: A2AError) {
  return {
    jsonrpc: "2.0" as const,
    id: id ?? null,
    error: {
      code: err.code,
      message: err.message,
      ...(err.reason ? { data: [{ "@type": "type.googleapis.com/google.rpc.ErrorInfo", reason: err.reason, domain: "a2a-protocol.org", metadata: err.metadata ?? {} }] } : {}),
    },
  };
}

/** The spec says a missing/empty A2A-Version means 0.3, which this server does not speak. */
export function checkVersion(header: string | null): A2AError | null {
  const v = (header ?? "").trim();
  if (v === A2A_VERSION) return null;
  return new A2AError(A2A_ERRORS.VersionNotSupported, `This agent speaks A2A ${A2A_VERSION}. Send the header "A2A-Version: ${A2A_VERSION}".`, "VERSION_NOT_SUPPORTED", { requested: v || "(empty, read as 0.3)", supported: A2A_VERSION });
}

export function agentMessage(text: string, extra: { taskId?: string; contextId?: string; metadata?: Record<string, unknown> } = {}): A2AMessage {
  return { messageId: crypto.randomUUID(), role: "ROLE_AGENT", parts: [{ text }], ...extra };
}

export interface SendMessageInput { text: string; skill?: string; messageId: string; contextId?: string }

/**
 * Validate SendMessage params. Only text parts are accepted: this agent has no
 * file or structured-data input, and says so rather than ignoring parts.
 */
export function parseSendMessage(params: unknown): SendMessageInput {
  const bad = (m: string) => new A2AError(A2A_ERRORS.InvalidParams, m);
  const p = (params && typeof params === "object" ? params : null) as { message?: unknown } | null;
  const msg = (p?.message && typeof p.message === "object" ? p.message : null) as Record<string, unknown> | null;
  if (!msg) throw bad("params.message is required.");
  if (typeof msg.messageId !== "string" || !msg.messageId || msg.messageId.length > 200) throw bad("message.messageId is required.");
  if (msg.role !== "ROLE_USER") throw bad('message.role must be "ROLE_USER".');
  if (msg.taskId !== undefined) throw bad("Follow-up messages on an existing task are not supported: runs are single-pass. Send a new message without taskId.");
  if (!Array.isArray(msg.parts) || msg.parts.length === 0 || msg.parts.length > 20) throw bad("message.parts must be a non-empty list of text parts.");
  const texts: string[] = [];
  for (const part of msg.parts) {
    const t = (part && typeof part === "object" ? (part as Record<string, unknown>).text : undefined);
    if (typeof t !== "string") throw new A2AError(A2A_ERRORS.ContentTypeNotSupported, "Only text parts are supported (defaultInputModes: text/plain).", "CONTENT_TYPE_NOT_SUPPORTED");
    texts.push(t);
  }
  const text = texts.join("\n\n").trim();
  if (!text) throw bad("The message text is empty.");
  if (text.length > A2A_MAX_TEXT_CHARS) throw bad(`The message text is over ${A2A_MAX_TEXT_CHARS} characters.`);
  const meta = (msg.metadata && typeof msg.metadata === "object" ? msg.metadata : {}) as Record<string, unknown>;
  const skill = meta.skill === undefined ? undefined : typeof meta.skill === "string" && /^[a-z0-9-]{1,80}$/.test(meta.skill) ? meta.skill : (() => { throw bad("message.metadata.skill must be a skill id from the agent card."); })();
  return { text, skill, messageId: msg.messageId, ...(typeof msg.contextId === "string" ? { contextId: msg.contextId } : {}) };
}

/** What the harness stores for one run (the fields A2A needs). */
export interface HarnessRun {
  id: string;
  status: "queued" | "running" | "done" | "failed" | string;
  skillName?: string;
  tasks?: Array<{ output?: string; error?: string }>;
  receipt?: { complete?: boolean; unverified?: string[]; rejected?: string[]; checks?: unknown[] };
}

/**
 * Harness run -> A2A Task.
 * A finished run is COMPLETED, not INPUT_REQUIRED: there is no A2A step that
 * could ever resume it. The output is a draft; metadata says so, and that a
 * human has not reviewed it. A remote agent can never approve a draft.
 */
export function taskFromRun(run: HarnessRun, agent: string, now: Date = new Date()): A2ATask {
  const ts = now.toISOString();
  const base = { id: run.id, contextId: run.id };
  const metadata = { agent, skill: run.skillName ?? null, draftOnly: true, humanReview: "required", verifiedComplete: run.receipt?.complete === true };
  if (run.status === "queued") return { ...base, status: { state: "TASK_STATE_SUBMITTED", timestamp: ts }, metadata };
  if (run.status === "running") return { ...base, status: { state: "TASK_STATE_WORKING", timestamp: ts }, metadata };
  if (run.status === "failed") {
    return { ...base, status: { state: "TASK_STATE_FAILED", timestamp: ts, message: agentMessage("The run did not produce a draft. Nothing was sent, filed or published.", { taskId: run.id, contextId: run.id }) }, metadata };
  }
  const output = run.tasks?.[0]?.output ?? "";
  const receipt = { complete: run.receipt?.complete === true, unverified: run.receipt?.unverified ?? [], rejected: run.receipt?.rejected ?? [], checks: run.receipt?.checks ?? [] };
  const artifacts: A2AArtifact[] = [];
  if (output) artifacts.push({ artifactId: `${run.id}-draft`, name: "Draft for the artist to review", parts: [{ text: output, mediaType: "text/plain" }] });
  artifacts.push({ artifactId: `${run.id}-receipt`, name: "Verification receipt", description: "Automatic checks only. complete=false means a person has not reviewed the draft.", parts: [{ data: receipt, mediaType: "application/json" }] });
  return {
    ...base,
    status: { state: "TASK_STATE_COMPLETED", timestamp: ts, message: agentMessage("Draft ready. It is a draft only: the artist must review it before anything is used, sent, filed or published. Facts not supplied by the artist are marked for confirmation.", { taskId: run.id, contextId: run.id }) },
    artifacts,
    metadata,
  };
}

export interface CardSkill { id: string; name: string; description: string; tags: string[]; examples?: string[] }
export interface CardAgent { slug: string; name: string; skills: CardSkill[] }

/** Agent Card for one agent (spec section "Agent Card"). Every claim here is true of this server today. */
export function buildAgentCard(origin: string, agent: CardAgent) {
  return {
    name: `${agent.name} (Artispreneur)`,
    description: `${agent.name} on the Artispreneur team. It writes review drafts for a signed-in artist from facts the artist supplies. It never sends, files, signs, publishes or spends anything, and every output is a draft until the artist approves it.`,
    supportedInterfaces: [{ url: `${origin}/a2a/agents/${agent.slug}`, protocolBinding: "JSONRPC", protocolVersion: A2A_VERSION }],
    provider: { organization: "Artispreneur", url: origin },
    version: "1.0.0",
    documentationUrl: `${origin}/developers`,
    capabilities: { streaming: false, pushNotifications: false, extendedAgentCard: false },
    securitySchemes: {
      artistBearer: { httpAuthSecurityScheme: { scheme: "Bearer", bearerFormat: "JWT", description: "The artist's Artispreneur (Supabase Auth) access token. Calls act as that artist, use that artist's plan and previews, and see only that artist's tasks." } },
    },
    securityRequirements: [{ schemes: { artistBearer: { list: [] } } }],
    defaultInputModes: ["text/plain"],
    defaultOutputModes: ["text/plain", "application/json"],
    skills: agent.skills,
  };
}

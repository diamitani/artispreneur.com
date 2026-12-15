/**
 * A2A gateway: JSON-RPC 2.0 over HTTP for one agent. A thin adapter over the
 * app's run harness, so entitlement, previews, token budgets, verification
 * receipts and the Cloudflare agents Worker routing all behave exactly as they
 * do for the artist in the app. No second agent runtime.
 *
 * The harness is injected so tests can run this without a database.
 */
import {
  A2A_ERRORS, A2A_MAX_BODY_BYTES, A2AError, agentMessage, buildAgentCard, checkVersion, parseSendMessage,
  rpcError, rpcResult, taskFromRun, type CardAgent, type HarnessRun,
} from "./protocol";

export interface HarnessResult<T = Record<string, unknown>> { status: number; body: T; retryAfter?: string | null }
export interface Harness {
  create(input: { goal: string; skill: string }): Promise<HarnessResult<{ run_id?: string; execution?: string; error?: string; code?: string }>>;
  execute(runId: string): Promise<HarnessResult<{ error?: string; code?: string }>>;
  get(runId: string): Promise<HarnessResult<HarnessRun & { error?: string }>>;
}
export interface GatewayDeps {
  origin: string;
  agent: CardAgent;
  harness: Harness;
  /** The artist behind the Bearer token, or null. */
  authenticate(authorization: string | null): Promise<{ id: string } | null>;
}

const JSON_HEADERS = { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "A2A-Version": "1.0" };
const out = (body: unknown, status = 200, extra: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...extra } });

export function agentCardResponse(origin: string, agent: CardAgent): Response {
  return new Response(JSON.stringify(buildAgentCard(origin, agent)), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=300", "Access-Control-Allow-Origin": "*" } });
}

async function readBody(req: Request): Promise<unknown> {
  if (Number(req.headers.get("content-length")) > A2A_MAX_BODY_BYTES) throw new A2AError(A2A_ERRORS.InvalidRequest, "Request too large.");
  const text = await req.text();
  if (text.length > A2A_MAX_BODY_BYTES) throw new A2AError(A2A_ERRORS.InvalidRequest, "Request too large.");
  try { return JSON.parse(text); } catch { throw new A2AError(A2A_ERRORS.ParseError, "Body is not valid JSON."); }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function handleA2A(req: Request, deps: GatewayDeps): Promise<Response> {
  if (req.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } });
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return out(rpcError(null, new A2AError(A2A_ERRORS.ContentTypeNotSupported, "Content-Type must be application/json.", "CONTENT_TYPE_NOT_SUPPORTED")), 415);
  }
  const user = await deps.authenticate(req.headers.get("authorization")).catch(() => null);
  if (!user) {
    return out({ error: "authentication_required" }, 401, { "WWW-Authenticate": 'Bearer realm="artispreneur-a2a"' });
  }

  let id: unknown = null;
  try {
    const body = await readBody(req);
    const rpc = (body && typeof body === "object" && !Array.isArray(body) ? body : null) as { jsonrpc?: unknown; id?: unknown; method?: unknown; params?: unknown } | null;
    if (!rpc || rpc.jsonrpc !== "2.0" || typeof rpc.method !== "string") throw new A2AError(A2A_ERRORS.InvalidRequest, "Not a JSON-RPC 2.0 request.");
    id = typeof rpc.id === "string" || typeof rpc.id === "number" ? rpc.id : null;
    const versionError = checkVersion(req.headers.get("a2a-version"));
    if (versionError) throw versionError;
    return out(rpcResult(id, await dispatch(rpc.method, rpc.params, deps)));
  } catch (err) {
    if (err instanceof Response) return err;
    if (err instanceof A2AError) return out(rpcError(id, err));
    return out(rpcError(id, new A2AError(A2A_ERRORS.InternalError, "Internal error.")));
  }
}

async function dispatch(method: string, params: unknown, deps: GatewayDeps): Promise<unknown> {
  switch (method) {
    case "SendMessage": return sendMessage(params, deps);
    case "GetTask": return { task: await loadTask(params, deps) };
    case "CancelTask": {
      await loadTask(params, deps); // 404 for someone else's or an unknown task first
      throw new A2AError(A2A_ERRORS.TaskNotCancelable, "Runs are single-pass and cannot be canceled once started.", "TASK_NOT_CANCELABLE");
    }
    case "SendStreamingMessage":
    case "SubscribeToTask":
      throw new A2AError(A2A_ERRORS.UnsupportedOperation, "Streaming is not supported (capabilities.streaming is false). Use SendMessage, then GetTask.", "UNSUPPORTED_OPERATION");
    case "GetExtendedAgentCard":
      throw new A2AError(A2A_ERRORS.UnsupportedOperation, "No extended agent card is configured.", "UNSUPPORTED_OPERATION");
    case "CreateTaskPushNotificationConfig": case "GetTaskPushNotificationConfig":
    case "ListTaskPushNotificationConfigs": case "DeleteTaskPushNotificationConfig":
      throw new A2AError(A2A_ERRORS.PushNotificationNotSupported, "Push notifications are not supported.", "PUSH_NOTIFICATION_NOT_SUPPORTED");
    default:
      throw new A2AError(A2A_ERRORS.MethodNotFound, `Unknown method "${method.slice(0, 60)}".`);
  }
}

async function loadTask(params: unknown, deps: GatewayDeps) {
  const taskId = (params && typeof params === "object" ? (params as { id?: unknown }).id : undefined);
  if (typeof taskId !== "string" || !UUID.test(taskId)) throw new A2AError(A2A_ERRORS.InvalidParams, "params.id must be a task id.");
  const res = await deps.harness.get(taskId);
  if (res.status === 404 || res.status === 400) throw new A2AError(A2A_ERRORS.TaskNotFound, "No such task for this artist.", "TASK_NOT_FOUND");
  if (res.status !== 200) throw new A2AError(A2A_ERRORS.InternalError, "Task storage is unavailable.", "UNAVAILABLE");
  const run = res.body;
  const owned = deps.agent.skills.some((s) => s.id === run.skillName);
  if (!owned) throw new A2AError(A2A_ERRORS.TaskNotFound, "No such task for this agent.", "TASK_NOT_FOUND");
  return taskFromRun(run, deps.agent.slug);
}

async function sendMessage(params: unknown, deps: GatewayDeps) {
  const input = parseSendMessage(params);
  const skills = deps.agent.skills;
  const skill = input.skill ? skills.find((s) => s.id === input.skill) : skills.length === 1 ? skills[0] : undefined;
  if (input.skill && !skill) throw new A2AError(A2A_ERRORS.InvalidParams, `This agent has no skill "${input.skill}". Skills: ${skills.map((s) => s.id).join(", ")}.`);
  if (!skill) {
    // Not an error: the agent asks which skill, like a person would. No run, no cost.
    return { message: agentMessage(`Which skill should I use? Resend your message with metadata {"skill": "<id>"}. Skills: ${skills.map((s) => `${s.id} (${s.name})`).join("; ")}.`, { metadata: { reason: "skill_required", skills: skills.map((s) => s.id) } }) };
  }

  const created = await deps.harness.create({ goal: input.text, skill: skill.id });
  const refusal = refusalFor(created, skill.id);
  if (refusal) return refusal;
  const runId = created.body.run_id;
  if (!runId || created.body.execution !== "available") throw new A2AError(A2A_ERRORS.InternalError, "This skill cannot run right now.", "SKILL_UNAVAILABLE");

  const ran = await deps.harness.execute(runId);
  const ranRefusal = refusalFor(ran, skill.id);
  if (ranRefusal) return ranRefusal;
  // 200 means settled; anything else surfaces the run's real state through GetTask.
  const fresh = await deps.harness.get(runId);
  if (fresh.status !== 200) throw new A2AError(A2A_ERRORS.InternalError, "The run was created but could not be read back. Call GetTask later.", "UNAVAILABLE", { taskId: runId });
  return { task: taskFromRun(fresh.body, deps.agent.slug) };
}

/** Entitlement, rate and validation outcomes from the harness, in A2A terms. Null when the call was fine. */
function refusalFor(res: HarnessResult<{ error?: string; code?: string }>, skill: string) {
  if (res.status >= 200 && res.status < 300) return null;
  const code = typeof res.body?.error === "string" ? res.body.error : "";
  if (res.body?.code === "SHARED_MODEL_PRIVACY_HOLD") {
    // Shared AI is paused site-wide to protect artist data; only runs on the artist's own key go through.
    return { message: agentMessage("Shared AI is paused to protect artist data. The signed-in artist can add their own AI key in Artispreneur Settings, then send this again. Nothing was run.", { metadata: { reason: "own_key_required", skill, settingsUrl: "/app/settings" } }) };
  }
  if (res.status === 402) {
    // Not a failure of the protocol: the artist's plan does not include this run.
    return { message: agentMessage("The signed-in artist's plan does not include this skill (or the free previews are used up). Nothing was run or charged. The artist can upgrade at /pricing.", { metadata: { reason: "skill_not_entitled", skill, upgradeUrl: "/pricing" } }) };
  }
  if (res.status === 429) throw new A2AError(A2A_ERRORS.InternalError, "Rate limited. Retry later.", "RATE_LIMITED", { retryAfterSeconds: res.retryAfter ?? "60" });
  if (res.status === 400) throw new A2AError(A2A_ERRORS.InvalidParams, code === "sensitive_identifier_not_accepted" ? "Remove SSN/ITIN-style identifiers from the message; they are never accepted." : "The harness rejected the message.", code ? code.toUpperCase() : undefined);
  throw new A2AError(A2A_ERRORS.InternalError, "The run could not be completed.", code ? code.toUpperCase().slice(0, 64) : "UNAVAILABLE");
}

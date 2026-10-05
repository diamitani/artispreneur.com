/**
 * App actions: the rules for what the agent may do through an artist's
 * connected apps (Gmail, Drive, Calendar, Instagram, ...).
 *
 * Pure module (no server imports) so the chat tools, the approval API, the UI
 * and the tests share one source of truth.
 *
 * The core rule: an action that only READS runs right away. Anything that
 * could send, post, change or delete is a WRITE and waits for the artist to
 * approve it. When we can't tell, it's a write. Safe by default.
 */

export type ActionKind = "read" | "write";

/** Composio tool slugs look like GMAIL_SEND_EMAIL; toolkit slugs like gmail. */
const TOOL_SLUG_RE = /^[A-Z0-9][A-Z0-9_]{2,119}$/;
const TOOLKIT_SLUG_RE = /^[a-z0-9][a-z0-9_]{1,59}$/;

export function isValidToolSlug(slug: unknown): slug is string {
  return typeof slug === "string" && TOOL_SLUG_RE.test(slug);
}

export function isValidToolkitSlug(slug: unknown): slug is string {
  return typeof slug === "string" && TOOLKIT_SLUG_RE.test(slug);
}

/**
 * Verbs that only look at data. Matched against the words of the tool slug
 * after the toolkit prefix (GMAIL_FETCH_EMAILS -> FETCH, EMAILS).
 */
const READ_VERBS = new Set([
  "GET", "LIST", "FETCH", "SEARCH", "FIND", "READ", "RETRIEVE", "QUERY",
  "LOOKUP", "VIEW", "DESCRIBE", "COUNT", "CHECK", "EXPORT", "DOWNLOAD",
]);

/** Words that mean the action changes something, even next to a read verb. */
const WRITE_WORDS = new Set([
  "SEND", "REPLY", "FORWARD", "POST", "PUBLISH", "CREATE", "ADD", "INSERT",
  "UPDATE", "EDIT", "PATCH", "MODIFY", "SET", "MOVE", "COPY", "RENAME",
  "DELETE", "REMOVE", "TRASH", "ARCHIVE", "UPLOAD", "SHARE", "INVITE",
  "SCHEDULE", "CANCEL", "APPROVE", "SUBMIT", "PAY", "CHARGE", "REFUND",
  "TRANSFER", "FOLLOW", "UNFOLLOW", "LIKE", "COMMENT", "MARK", "LABEL",
  "SUBSCRIBE", "UNSUBSCRIBE", "BLOCK", "ENABLE", "DISABLE", "EXECUTE", "RUN",
  "TRIGGER", "DRAFT", "COMPOSE", "SAVE", "IMPORT", "SYNC", "ASSIGN", "CLOSE",
  "OPEN", "START", "STOP", "RESTORE", "REVOKE", "GRANT", "WRITE", "APPEND",
  "REPLACE", "UPSERT", "MERGE", "TAG", "UNTAG", "PIN", "UNPIN", "STAR",
]);

/**
 * Decide whether an action is a read or a write.
 *
 * - A tag of `readOnlyHint` (MCP-style annotation) marks a read, unless the
 *   tool is also tagged destructive.
 * - Otherwise the slug must start with a read verb and contain no write word.
 * - Anything else is a write.
 */
export function classifyAction(tool: { slug: string; toolkitSlug?: string | null; tags?: readonly string[] | null }): ActionKind {
  const tags = (tool.tags ?? []).map((t) => String(t).toLowerCase());
  if (tags.includes("destructivehint")) return "write";
  if (tags.includes("readonlyhint")) return "read";

  const words = actionWords(tool.slug, tool.toolkitSlug);
  if (words.length === 0) return "write";
  if (!READ_VERBS.has(words[0])) return "write";
  if (words.some((w) => WRITE_WORDS.has(w))) return "write";
  return "read";
}

/** GMAIL_SEND_EMAIL + "gmail" -> ["SEND", "EMAIL"]. */
export function actionWords(slug: string, toolkitSlug?: string | null): string[] {
  const words = String(slug).toUpperCase().split("_").filter(Boolean);
  const prefix = (toolkitSlug ?? "").toUpperCase().split("_").filter(Boolean);
  if (prefix.length > 0 && prefix.every((p, i) => words[i] === p)) {
    return words.slice(prefix.length);
  }
  // Unknown toolkit: drop the first word (the app name) when the slug has more than one.
  return words.length > 1 ? words.slice(1) : words;
}

/** "GMAIL_SEND_EMAIL" -> "Send email" (fallback label when Composio gives no name). */
export function humanizeSlug(slug: string, toolkitSlug?: string | null): string {
  const words = actionWords(slug, toolkitSlug).map((w) => w.toLowerCase());
  if (words.length === 0) return slug;
  const text = words.join(" ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/* ------------------------------------------------------------------ */
/* Pending actions (the approval queue)                                 */
/* ------------------------------------------------------------------ */

export const ACTION_STATUSES = ["pending", "running", "done", "failed", "cancelled", "expired"] as const;
export type ActionStatus = (typeof ACTION_STATUSES)[number];

/** A pending action the artist hasn't answered within a day is stale. */
export const ACTION_TTL_MS = 24 * 60 * 60 * 1000;

export type Decision = "approve" | "cancel";

/**
 * What a decision does to an action. Only a fresh pending action can be
 * approved or cancelled; everything else is final.
 */
export function nextStatus(
  current: { status: ActionStatus; createdAt: string },
  decision: Decision,
  now = new Date(),
): { ok: true; status: "running" | "cancelled" } | { ok: false; reason: "not_pending" | "expired" } {
  if (current.status !== "pending") return { ok: false, reason: "not_pending" };
  const created = Date.parse(current.createdAt);
  if (!Number.isFinite(created) || now.getTime() - created > ACTION_TTL_MS) {
    return { ok: false, reason: "expired" };
  }
  return { ok: true, status: decision === "approve" ? "running" : "cancelled" };
}

/* ------------------------------------------------------------------ */
/* Previews: what the artist sees before approving                      */
/* ------------------------------------------------------------------ */

export interface ArgPreview {
  key: string;
  value: string;
}

const PREVIEW_VALUE_MAX = 600;
const PREVIEW_MAX_KEYS = 30;

/**
 * Readable key/value lines for the approval card. Long values are cut, and if
 * an action has more fields than fit, the card says so: the artist must never
 * approve something with inputs they can't see exist.
 */
export function previewArgs(args: Record<string, unknown> | null | undefined): ArgPreview[] {
  if (!args || typeof args !== "object") return [];
  const entries = Object.entries(args).filter(([, v]) => v !== undefined && v !== null && v !== "");
  const lines = entries.slice(0, PREVIEW_MAX_KEYS).map(([key, v]) => {
    const raw = typeof v === "string" ? v : JSON.stringify(v);
    const value = raw.length > PREVIEW_VALUE_MAX ? `${raw.slice(0, PREVIEW_VALUE_MAX).trimEnd()}…` : raw;
    return { key: key.replace(/_/g, " "), value };
  });
  const hidden = entries.length - lines.length;
  if (hidden > 0) lines.push({ key: "more", value: `${hidden} more field${hidden === 1 ? "" : "s"} not shown. Ask your team to list them before approving.` });
  return lines;
}

/** Cap a tool result so a huge inbox dump can't flood the model or the DB. */
export function compactResult(data: unknown, max = 6000): unknown {
  let text: string;
  try {
    text = typeof data === "string" ? data : JSON.stringify(data);
  } catch {
    return "[unreadable result]";
  }
  if (text === undefined) return null;
  if (text.length <= max) return typeof data === "string" ? data : JSON.parse(text);
  return { truncated: true, preview: text.slice(0, max) };
}

/**
 * Trim a JSON-schema input definition down to what the model needs to fill
 * it: field names, types, short descriptions and which fields are required.
 */
export function compactInputSchema(schema: unknown, maxFields = 20): {
  fields: Array<{ name: string; type: string; required: boolean; description?: string }>;
} {
  const s = (schema ?? {}) as { properties?: Record<string, Record<string, unknown>>; required?: unknown };
  const required = new Set(Array.isArray(s.required) ? s.required.map(String) : []);
  const props = s.properties && typeof s.properties === "object" ? s.properties : {};
  const fields = Object.entries(props)
    .sort(([a], [b]) => Number(required.has(b)) - Number(required.has(a)))
    .slice(0, maxFields)
    .map(([name, def]) => {
      const type = Array.isArray(def?.type) ? def.type.join("|") : String(def?.type ?? "any");
      const desc = typeof def?.description === "string" ? def.description.slice(0, 160) : undefined;
      return { name, type, required: required.has(name), ...(desc ? { description: desc } : {}) };
    });
  return { fields };
}

/** The follow-up date to set after a pitch goes out: 7 days later, YYYY-MM-DD. */
export function followUpDate(from = new Date(), days = 7): string {
  const d = new Date(from.getTime() + days * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

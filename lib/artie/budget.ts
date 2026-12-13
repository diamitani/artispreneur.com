/**
 * Wall-clock budget for POST /api/artie/run.
 *
 * The route sets maxDuration to 60s, and Vercel Hobby kills the isolate at
 * that cap without letting the handler answer. The draft chain used to call
 * each model with the SDK's default of two retries and no abort, so a few
 * slow free models ran into the kill. This budget leaves time to return a
 * finished draft, a 202 checkpoint the client continues once, or a clean
 * error the chat adapter can hand to /api/chat.
 */
export const ARTIE_MAX_DURATION_SECONDS = 60;
export const ARTIE_RUN_BUDGET_MS = 45_000;
export const ARTIE_MODEL_ATTEMPT_MS = 12_000;
/** Below this, another model call cannot finish and still leave time to respond. */
export const ARTIE_MIN_ATTEMPT_MS = 4_000;

export type ArtieProvider = "byok" | "house" | "gateway";
const PROVIDERS: readonly ArtieProvider[] = ["byok", "house", "gateway"];

/** Milliseconds this attempt may run, or null when the deadline is too close. */
export function modelAttemptMs(deadline: number, now = Date.now()): number | null {
  const left = deadline - now;
  if (left < ARTIE_MIN_ATTEMPT_MS) return null;
  return Math.min(ARTIE_MODEL_ATTEMPT_MS, left);
}

/** The draft did not finish, and untried models remain. The client retries once. */
export class ArtieContinue extends Error {
  readonly skipModels: string[];
  readonly skipProviders: ArtieProvider[];
  constructor(skipModels: readonly string[], skipProviders: readonly ArtieProvider[]) {
    super("artie_continue");
    this.name = "ArtieContinue";
    this.skipModels = [...skipModels];
    this.skipProviders = [...skipProviders];
  }
}

function cleanModels(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((m): m is string => typeof m === "string" && m.length > 0 && m.length <= 160).slice(0, 8);
}

function cleanProviders(value: unknown): ArtieProvider[] {
  if (!Array.isArray(value)) return [];
  return value.filter((p): p is ArtieProvider => typeof p === "string" && (PROVIDERS as readonly string[]).includes(p));
}

/** Resume fields from a continuation POST. Ignored unless the client also names the skill. */
export function readArtieResume(body: Record<string, unknown>): { skipModels: string[]; skipProviders: ArtieProvider[] } {
  return { skipModels: cleanModels(body.skipModels), skipProviders: cleanProviders(body.skipProviders) };
}

/** Parse a 202 checkpoint. Anything else means the chat adapter should not retry this path. */
export function artieCheckpointFrom(
  status: number,
  body: unknown,
): { skill: string; skipModels: string[]; skipProviders: ArtieProvider[] } | null {
  if (status !== 202 || !body || typeof body !== "object") return null;
  const record = body as Record<string, unknown>;
  if (record.continue !== true) return null;
  if (typeof record.skill !== "string" || !/^[a-z0-9-]{1,80}$/.test(record.skill)) return null;
  return {
    skill: record.skill,
    skipModels: cleanModels(record.skipModels),
    skipProviders: cleanProviders(record.skipProviders),
  };
}

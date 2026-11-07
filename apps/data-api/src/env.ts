/** Bindings and settings the Worker receives from wrangler.jsonc + secrets.
 * Plain-English: `env` is the Worker's "settings drawer". Vars are in
 * wrangler.jsonc; secrets are added with `npx wrangler secret put NAME`. */
export interface Env {
  // Durable Object namespaces (see wrangler.jsonc → durable_objects).
  SkillRunAgent: DurableObjectNamespace;
  RateLimiter: DurableObjectNamespace;
  /** Persistent Studio agents: one per (artist, agent). */
  StudioAgent: DurableObjectNamespace;
  /** Static files for the Agent Studio app (web/ → public/). */
  ASSETS?: Fetcher;
  /** Dynamic Workers loader (Workers Paid). When present, agents get a
   * sandboxed JavaScript runner (`exec`) on top of their files. */
  LOADER?: WorkerLoader;

  // vars
  SUPABASE_URL: string;
  ANON_DAILY_LIMIT: string;
  MODEL_PRIMARY: string;
  MODEL_FALLBACK: string;
  JUDGE_MODEL: string;
  ALLOWED_ORIGINS: string;
  /** Model every Studio agent turn uses (through the Vercel AI Gateway). */
  STUDIO_MODEL: string;
  /** "true" only in local development: enables /studio-api/dev-session. */
  STUDIO_DEV_MODE?: string;

  // secrets (may be missing — every feature that needs one refuses without it)
  SUPABASE_ANON_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  AI_GATEWAY_API_KEY?: string;
  RUNS_INTERNAL_TOKEN?: string;
  /** Shared with artispreneur.com, which signs Studio sign-in tokens. */
  STUDIO_SESSION_SECRET?: string;
}

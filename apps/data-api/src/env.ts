/** Bindings and settings the Worker receives from wrangler.jsonc + secrets.
 * Plain-English: `env` is the Worker's "settings drawer". Vars are in
 * wrangler.jsonc; secrets are added with `npx wrangler secret put NAME`. */
export interface Env {
  // Durable Object namespaces (see wrangler.jsonc → durable_objects).
  SkillRunAgent: DurableObjectNamespace;
  RateLimiter: DurableObjectNamespace;

  // vars
  SUPABASE_URL: string;
  ANON_DAILY_LIMIT: string;
  MODEL_PRIMARY: string;
  MODEL_FALLBACK: string;
  JUDGE_MODEL: string;
  ALLOWED_ORIGINS: string;

  // secrets (may be missing — every feature that needs one refuses without it)
  SUPABASE_ANON_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  AI_GATEWAY_API_KEY?: string;
  RUNS_INTERNAL_TOKEN?: string;
}

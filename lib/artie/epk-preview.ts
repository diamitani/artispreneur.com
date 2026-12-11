/** Default off. Hosted preview must point every Supabase client at the separately verified project. */
export function epkSkillPreviewEnabled(env: Readonly<Record<string, string | undefined>> = process.env) {
  if (env.ARTIE_EPK_SKILL_PREVIEW !== "true" || env.VERCEL_ENV === "production") return false;
  const isolated = env.ARTIE_EPK_ISOLATED_SUPABASE_URL?.replace(/\/$/, "");
  if (!isolated || !env.NEXT_PUBLIC_SUPABASE_URL) return false;
  const project = env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, "");
  const server = (env.SUPABASE_URL ?? project).replace(/\/$/, "");
  if (isolated !== project || project !== server) return false;
  if (env.VERCEL_ENV === "preview") {
    return env.VERCEL_GIT_COMMIT_REF === "integration/artie-team-preview" && /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(isolated);
  }
  return env.NODE_ENV !== "production" && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(isolated);
}

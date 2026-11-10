import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { loginHrefFor, ORIGINAL_PATH_HEADER } from "@/lib/auth/safe-next";
import { createServerAuthClient, createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { AppShell } from "@/components/shell/AppShell";
import { ArtieNudges } from "@/components/nudges/ArtieNudges";
import { asTier, tierDisplayName } from "@/lib/tiers";
import { getFlagshipSkills, getLabSkills } from "@/lib/skills/flagship";
import { skillRunHref } from "@/lib/skills/run";

/**
 * App Shell for the (app) route group (IA v4 — dashboard first).
 *
 * Auth-gated: no session, no workspace. Anonymous visitors bounce to /login.
 * Every signed-in surface shares one shell: six sections (Overview, Database,
 * CMS, Parse Sandbox, Agents & MCP, Settings & Billing), defined in
 * lib/ia.ts, plus the Ask Artie drawer.
 */
export default async function AppGroupLayout({ children }: { children: React.ReactNode }) {
  const supabase = createServerAuthClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  // Keep the artist's intent: /app/epk, /app/vault/contracts/new?template=...
  // etc. come back after sign-in. The middleware forwards the original path;
  // loginHrefFor() rejects anything that is not a same-site path.
  if (!user) redirect(loginHrefFor(headers().get(ORIGINAL_PATH_HEADER)));

  let planLabel = tierDisplayName("free");
  if (isSupabaseConfigured()) {
    try {
      const { data } = await createServiceClient().from("profiles").select("tier").eq("user_id", user.id).maybeSingle();
      planLabel = tierDisplayName(asTier(data?.tier));
    } catch {
      /* fail closed: show Free */
    }
  }

  const skills = [...getFlagshipSkills(), ...getLabSkills()].map((s) => ({
    slug: s.slug,
    name: s.name,
    tagline: s.tagline,
    runHref: skillRunHref(s.slug),
  }));

  return (
    <AppShell email={user.email ?? undefined} planLabel={planLabel} skills={skills}>
      {children}
    {/* Proactive Artie tips (time-on-page / page-view based) */}
      <ArtieNudges />
    </AppShell>
  );
}

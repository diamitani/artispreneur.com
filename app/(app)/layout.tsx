import { redirect } from "next/navigation";
import { createServerAuthClient, createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { AppShell } from "@/components/shell/AppShell";
import { ArtieNudges } from "@/components/nudges/ArtieNudges";
import { asTier, tierDisplayName } from "@/lib/tiers";
import { getFlagshipSkills, getLabSkills } from "@/lib/skills/flagship";
import { skillRunHref } from "@/lib/skills/run";

/**
 * App Shell v2 for the (app) route group (IA v2 — Artist Record model).
 *
 * Auth-gated: no session, no workspace. Anonymous visitors bounce to /login.
 * Every signed-in surface shares one shell: five sections (Home, Record,
 * The Artist Vault, The Artist Shop, Agents) + Settings, defined in lib/ia.ts.
 */
export default async function AppGroupLayout({ children }: { children: React.ReactNode }) {
  const supabase = createServerAuthClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/app/home");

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
      <AgentNudges />
    </AppShell>
  );
}

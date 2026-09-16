import { redirect } from "next/navigation";
import { createServerAuthClient } from "@/lib/supabase/server";
import { ConsoleShell } from "@/components/console/ConsoleShell";

/**
 * Agent console shell for the (app) route group.
 *
 * Auth-gated: no session, no console. Anonymous visitors bounce to /login.
 * Every authenticated surface — chat, projects, services, overview, catalog,
 * settings, My learning, the course player — shares this one shell, one
 * warm-editorial theme, and one collapsible sidebar. No divergent themes.
 */
export default async function AppGroupLayout({ children }: { children: React.ReactNode }) {
  const supabase = createServerAuthClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/app");

  return <ConsoleShell email={user.email ?? undefined}>{children}</ConsoleShell>;
}

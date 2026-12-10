import { ArtiePremiumEpkForm } from "@/components/agent/ArtiePremiumEpkForm";
import { epkSkillPreviewEnabled } from "@/lib/artie/epk-preview";
import { ArtistSpecialistGrid } from "@/components/agent/ArtistSpecialistGrid";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChatCircleDots, Lightning } from "@phosphor-icons/react/dist/ssr";
import { createServerAuthClient, createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { ensureDefaultDesks } from "@/lib/desks/server";
import { DESKS, DESK_KINDS, agentDisplayName, deskDefinition, type DeskKind } from "@/lib/desks/config";
import { skillsForDesk } from "@/lib/skills/catalog";
import { getSection } from "@/lib/ia";
import { Badge, Notice, PageHeader, SubNav } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Agents",
  description: "Seven artist-development roles for catalog, business setup, EPKs, outreach, finances, rights and daily planning.",
};

export const dynamic = "force-dynamic";

interface DeskRow {
  id: string;
  kind: string;
  base_kind: string;
  name: string;
  tagline: string | null;
}

interface ActivityRow {
  id: string;
  teamName: string;
  skillName: string;
  status: string;
  at: string;
  fileId: string | null;
}

/** The artist's latest Artie runs, with the team member who executed each. */
async function loadTeamActivity(): Promise<ActivityRow[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const {
      data: { user },
    } = await createServerAuthClient().auth.getUser();
    if (!user) return [];
    const sb = createServiceClient();
    const { data: runs } = await sb
      .from("agent_runs")
      .select("id, status, skill_id, output, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(8);
    const rows = (runs ?? []) as { id: string; status: string | null; skill_id: string | null; output: Record<string, unknown> | null; created_at: string | null }[];
    if (rows.length === 0) return [];
    const skillIds = Array.from(new Set(rows.map((r) => r.skill_id).filter((v): v is string => !!v)));
    const skillNames = new Map<string, string>();
    if (skillIds.length > 0) {
      const { data: skills } = await sb.from("agent_skills").select("id, name").in("id", skillIds);
      for (const s of (skills ?? []) as { id: string; name: string | null }[]) skillNames.set(s.id, s.name ?? "Skill");
    }
    return rows.map((r) => {
      const out = (r.output ?? {}) as { team?: { name?: string }; file_id?: string };
      return {
        id: r.id,
        teamName: out.team?.name ?? "Artie",
        skillName: (r.skill_id && skillNames.get(r.skill_id)) || "Skill",
        status: r.status ?? "unknown",
        at: r.created_at ?? "",
        fileId: typeof out.file_id === "string" ? out.file_id : null,
      };
    });
  } catch {
    return [];
  }
}

async function loadDesks(): Promise<{ desks: DeskRow[]; error: string | null }> {
  if (!isSupabaseConfigured()) return { desks: [], error: "Your AI agent team isn’t configured in this environment." };
  try {
    const {
      data: { user },
    } = await createServerAuthClient().auth.getUser();
    if (!user) return { desks: [], error: null };
    const sb = createServiceClient();
    await ensureDefaultDesks(sb, user.id);
    const { data, error } = await sb
      .from("desks")
      .select("id,kind,base_kind,name,tagline")
      .eq("user_id", user.id)
      .order("position", { ascending: true });
    if (error) return { desks: [], error: "Your AI agent team couldn’t be loaded right now." };
    return { desks: (data ?? []) as DeskRow[], error: null };
  } catch {
    return { desks: [], error: "Your AI agent team couldn’t be loaded right now." };
  }
}

export default async function AgentsPage() {
  const { desks, error } = await loadDesks();
  const activity = await loadTeamActivity();
  const section = getSection("agents");
  // Fall back to the built-in definitions so the page always explains the team.
  const rows =
    desks.length > 0
      ? desks
      : DESK_KINDS.map((k) => ({ id: "", kind: k, base_kind: k, name: DESKS[k].name, tagline: DESKS[k].tagline }));

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow="Agents"
        title="Your label team, on demand"
        description="Artie runs your business from your record. Each team is a specialist that knows its side of the industry."
        actions={<ButtonLink href="/app/desks" variant="secondary">Manage your team</ButtonLink>}
      />


      {/* Artie */}
      <section className="ap-stage overflow-hidden rounded-[20px] p-6 text-white sm:p-10">
        <div className="grid gap-8 md:grid-cols-[1.3fr_1fr] md:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold">Main agent</p>
            <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Meet Artie.</h2>
            <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-[#e9e4da]">
              Ask for anything — a pitch, a rollout plan, a contract check. Artie reads your record, picks the right skill,
              drafts first and saves the result to your Library.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <ButtonLink href="/app" variant="gold">
                <ChatCircleDots className="h-4 w-4" weight="fill" /> Ask Artie
              </ButtonLink>
              <ButtonLink href="/app/rostr" variant="secondary" className="border-gold/40 text-gold hover:border-gold">
                <Lightning className="h-4 w-4" weight="fill" /> Your artist tools
              </ButtonLink>
              <ButtonLink href="/app/shop" variant="secondary" className="border-transparent">
                Browse skills
              </ButtonLink>
            </div>
          </div>
          <ul className="space-y-2 text-sm">
            {["“Build my booking EPK for Chicago venues.”", "“Draft a split sheet for my new single.”", "“Plan a 6-week rollout for my EP.”"].map((p) => (
              <li key={p} className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[rgba(255,255,255,0.06)] px-4 py-3 text-[#f3efe6]">
                {p}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {error && <Notice tone="warn">{error}</Notice>}

      {activity.length > 0 && (
        <section aria-labelledby="activity-title">
          <h2 id="activity-title" className="mb-4 font-display text-xl font-bold text-ink">Recent team activity</h2>
          <ul className="space-y-2">
            {activity.map((a) => (
              <li key={a.id} className="ap-card flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm">
                <span className="font-semibold text-ink">{a.teamName}</span>
                <span className="text-ink-soft">{a.skillName}</span>
                <Badge>{a.status}</Badge>
                {a.at && (
                  <span className="text-ink-soft">
                    {new Date(a.at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                  </span>
                )}
                {a.fileId && (
                  <Link href={`/api/files/${a.fileId}`} className="ml-auto inline-flex items-center gap-1 font-semibold text-brand">
                    Open file <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {epkSkillPreviewEnabled() && <ArtiePremiumEpkForm />}
      <ArtistSpecialistGrid />
      <details className="rounded-xl border border-line p-5"><summary className="cursor-pointer font-semibold text-ink">Your existing team chats and saved work</summary>
      <section aria-labelledby="teams-title" className="mt-5">
        <h2 id="teams-title" className="mb-4 font-display text-xl font-bold text-ink">Team chats</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((d) => {
            const def = deskDefinition(d.base_kind);
            const skillCount = skillsForDesk(d.base_kind as DeskKind).length;
            const href = d.id ? `/app/desks/${d.id}` : "/app/desks";
            return (
              <li key={`${d.kind}-${d.id}`}>
                <Link href={href} className="ap-card ap-card-interactive flex h-full flex-col p-5">
                  <div className="flex items-center justify-between">
                    <span
                      className="grid h-11 w-11 place-items-center rounded-xl font-display text-lg font-bold text-white"
                      style={{ background: def.accent }}
                      aria-hidden="true"
                    >
                      {d.name.charAt(0)}
                    </span>
                    {skillCount > 0 && (
                      <Badge>
                        <Lightning className="h-3 w-3" weight="fill" /> {skillCount} {skillCount === 1 ? "tool" : "tools"}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-4 font-display text-lg font-bold text-ink">{agentDisplayName(d.name, d.kind)}</p>
                  <p className="mt-1 text-sm text-ink-soft">{d.tagline || def.tagline}</p>
                  <ul className="mt-4 space-y-1 text-[13px] text-ink-soft">
                    {def.starters.slice(0, 2).map((s) => (
                      <li key={s.title} className="truncate">· {s.title}</li>
                    ))}
                  </ul>
                  <span className="mt-auto inline-flex items-center gap-1 pt-5 text-sm font-semibold text-brand">
                    Open team <ArrowRight className="h-4 w-4" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
      </details>
    </div>
  );
}

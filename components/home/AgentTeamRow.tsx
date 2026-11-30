import Link from "next/link";
import { ArrowRight, Lightning } from "@phosphor-icons/react/dist/ssr";
import type { HomeAgent } from "@/lib/home-agents";

/**
 * "Your AI team" — one compact card per agent, opening straight into that
 * agent's chat. Horizontal scroll on small screens.
 */
export function AgentTeamRow({ agents }: { agents: HomeAgent[] }) {
  if (agents.length === 0) return null;
  return (
    <section aria-labelledby="home-team-title">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 id="home-team-title" className="font-display text-xl font-bold text-ink">
          Your AI team
        </h2>
        <Link href="/app/agents" className="text-sm font-semibold text-brand hover:underline">
          All agents
        </Link>
      </div>
      <ul className="flex gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 sm:overflow-visible lg:grid-cols-4">
        {agents.map((a) => (
          <li key={a.id} className="min-w-[180px] sm:min-w-0">
            <Link
              href={`/app/desks/${a.id}`}
              className="ap-card ap-card-interactive flex h-full flex-col p-4"
            >
              <div className="flex items-center justify-between">
                <span
                  className="grid h-9 w-9 place-items-center rounded-lg font-display text-base font-bold text-white"
                  style={{ background: a.accent }}
                  aria-hidden="true"
                >
                  {a.name.charAt(0)}
                </span>
                {a.skillCount > 0 && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-faint">
                    <Lightning className="h-3 w-3" weight="fill" aria-hidden="true" />
                    {a.skillCount}
                  </span>
                )}
              </div>
              <p className="mt-3 font-semibold text-ink">{a.name}</p>
              <p className="mt-0.5 line-clamp-2 text-xs text-ink-soft">{a.tagline}</p>
              <span className="mt-auto inline-flex items-center gap-1 pt-3 text-xs font-semibold text-brand">
                Open chat <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

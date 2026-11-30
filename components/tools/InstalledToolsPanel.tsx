import Link from "next/link";
import { ArrowRight, Plus } from "@phosphor-icons/react/dist/ssr";
import { Panel } from "@/components/console/kit";
import { SkillIconTile } from "@/components/skills/SkillIcon";
import type { InstalledSkill } from "@/lib/skills/installations";
import { RemoveToolButton } from "./RemoveToolButton";

function lastRunLabel(lastUsedAt: string | null, now: Date): string {
  if (!lastUsedAt) return "Not run yet";
  const days = Math.floor((now.getTime() - new Date(lastUsedAt).getTime()) / 86_400_000);
  if (days <= 0) return "Run today";
  if (days === 1) return "Run yesterday";
  if (days < 30) return `Run ${days} days ago`;
  return `Last run ${new Date(lastUsedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
}

/**
 * The member's armed tools on Home: every installed Artist Shop tool, one
 * tap from running it on its desk. Renders only when at least one tool is
 * installed — an empty panel would be decoration, not function.
 */
export function InstalledToolsPanel({ installs }: { installs: InstalledSkill[] }) {
  if (installs.length === 0) return null;
  const now = new Date();
  return (
    <Panel
      title="Your playbooks"
      action={
        <Link href="/app/shop" className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
          <Plus className="h-3.5 w-3.5" weight="bold" aria-hidden /> Add playbooks
        </Link>
      }
    >
      <ul className="divide-y divide-line/60">
        {installs.map(({ skill, lastUsedAt }) => (
          <li key={skill.slug} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
            <SkillIconTile icon={skill.icon} category={skill.category} />
            <div className="min-w-0 flex-1">
              <Link href={`/services/${skill.slug}`} className="block truncate text-sm font-semibold text-ink hover:text-brand">
                {skill.name}
              </Link>
              <p className="text-xs text-ink-faint">{lastRunLabel(lastUsedAt, now)}</p>
            </div>
            <RemoveToolButton slug={skill.slug} name={skill.name} />
            <Link
              href={`/app/desks/go?skill=${skill.slug}`}
              className="inline-flex shrink-0 items-center gap-1 rounded-ap bg-ink px-3.5 py-1.5 text-xs font-semibold text-bg transition hover:bg-brand"
            >
              Run <ArrowRight className="h-3 w-3" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

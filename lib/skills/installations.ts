/**
 * Workspace tool installations — the pure, client-safe half.
 *
 * "Installing" a tool is arming the member's workspace with it: the tool
 * stays one tap away on Home, and running it opens its desk with the
 * starter queued and the game plan on top. Rows come from
 * tool_installations (migration 037); this module joins them with the
 * catalog and drops anything the catalog no longer ships, so an
 * uninstall-by-removal never renders a dead tile.
 */
import { getSkill, type Skill } from "./catalog";

export interface InstallationRow {
  skill_slug: string;
  installed_at: string;
  last_used_at: string | null;
}

export interface InstalledSkill {
  skill: Skill;
  installedAt: string;
  lastUsedAt: string | null;
}

/** A slug can be installed only while it resolves to a real, runnable skill. */
export function isInstallable(slug: string): boolean {
  return Boolean(slug) && getSkill(slug) !== undefined;
}

/**
 * Join installation rows with the catalog, newest install first. Unknown or
 * since-removed slugs are dropped silently rather than rendered broken.
 */
export function joinInstallations(rows: InstallationRow[]): InstalledSkill[] {
  const out: InstalledSkill[] = [];
  for (const row of rows) {
    const skill = getSkill(row.skill_slug);
    if (!skill) continue;
    out.push({ skill, installedAt: row.installed_at, lastUsedAt: row.last_used_at });
  }
  return out.sort((a, b) => b.installedAt.localeCompare(a.installedAt));
}

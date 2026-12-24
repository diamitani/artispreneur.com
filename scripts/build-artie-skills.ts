/**
 * Give Artie every artist-facing skill the agents Worker can run.
 *
 * Artie plans from the `agent_skills` table (lib/artie/path.ts). Production
 * had two rows (artist-bio, release-plan), while the Worker (cloudflare/, the
 * one agent runtime) runs dozens of artist-facing "playbook" skills. This
 * script writes one seed migration with a row per playbook skill on the
 * Worker's artist-facing ("vertical") agents. Each row's spec.worker names the
 * Worker agent and skill that run it (lib/agents/cf-agents-worker.ts
 * artieWorkerRoute), and spec.instructions is the same playbook, used when
 * Artie drafts in the app instead.
 *
 * Skipped: "needs-tools" skills (they need a tool that is not built), the
 * label-team agents (staff roles, not the artist's team), the agents and
 * skills listed in SKIPPED_AGENTS / SKIPPED_SKILLS below, and skills Artie
 * already has under another slug (artist bio, release plan).
 *
 *   tsx scripts/build-artie-skills.ts           write the migration
 *   tsx scripts/build-artie-skills.ts --check   exit 1 if the committed file is stale
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { AGENTS } from "../cloudflare/src/registry.generated";

const ROOT = join(__dirname, "..");
export const ARTIE_SKILLS_MIGRATION = join(ROOT, "supabase", "migrations", "067_artie_worker_skills.sql");
const PLUGIN_SKILLS = join(ROOT, "claude-plugins", "plugins", "artispreneur", "skills");

/** Worker skill ids Artie already offers under its original slugs (migration 056). */
export const ALREADY_IN_ARTIE: Readonly<Record<string, string>> = {
  "create-an-artist-bio": "artist-bio",
  "release-plan": "release-plan",
};

/** Worker agents whose skills are not artist tasks on their own. */
export const SKIPPED_AGENTS: Readonly<Record<string, string>> = {
  // Its 15 skills are the stages of one EPK build (format inputs, compile
  // data, pick a frame, render...). Artists use the EPK builder for that.
  "epk-builder": "internal stages of the EPK builder pipeline",
  // Runs Artispreneur's own HubSpot marketing for the owner, not for artists.
  "hubspot-marketing-manager": "owner-facing marketing operations",
};

/** Individual skills left out, with the reason. */
export const SKIPPED_SKILLS: Readonly<Record<string, string>> = {
  "content-calendar": "same job as create-content-calendar; one row keeps the planner from splitting",
};

const MAX_INSTRUCTIONS = 6000;
const MAX_DESCRIPTION = 300;

export interface ArtieSeedRow {
  slug: string;
  name: string;
  description: string;
  spec: {
    keywords: string[];
    format: "docx";
    instructions: string;
    worker: { agent: string; skill: string };
  };
}

function oneLine(s: string): string {
  return s.replace(/\\"/g, '"').replace(/\s+/g, " ").trim();
}

function pluginDescription(skillId: string): string | null {
  const plugin = join(PLUGIN_SKILLS, skillId, "SKILL.md");
  if (!existsSync(plugin)) return null;
  const m = readFileSync(plugin, "utf8").match(/^description:\s*"?(.+?)"?\s*$/m);
  return m ? oneLine(m[1]) : null;
}

/** "LLC Formation for independent musicians..." gives "LLC Formation"; else the Worker's name. */
function displayName(skillId: string, workerName: string): string {
  const m = pluginDescription(skillId)?.match(/^(.{3,60}?) for independent musicians/);
  return m ? m[1] : workerName;
}

/** The plugin's one-line description (the same text Claude and ChatGPT see), else the playbook's purpose. */
function describe(skillId: string, body: string, deliverable: string, name: string): string {
  const plugin = pluginDescription(skillId);
  if (plugin) {
    // Drop the generic draft-first sentence; Artie's plan says that itself.
    const text = plugin.replace(/\s*Works draft-first.*$/, "");
    if (text) return text.slice(0, MAX_DESCRIPTION);
  }
  const purpose = body.match(/##\s*Purpose\s*\n+([^\n#]+)/);
  if (purpose) return oneLine(purpose[1]).slice(0, MAX_DESCRIPTION);
  return oneLine(`${name}: ${deliverable.replace(/`/g, "")}`).slice(0, MAX_DESCRIPTION);
}

function instructionsFor(name: string, body: string): string {
  const head =
    `You are Artie, the Artispreneur agent, running the "${name}" skill. ` +
    "Use only facts the artist supplied or saved; mark anything missing [CONFIRM]. " +
    "Never invent streams, shows, press, contacts, prices or legal terms. " +
    "This is a draft for the artist to review: nothing is sent, filed, published, signed or paid.\n\n";
  return (head + body.trim()).slice(0, MAX_INSTRUCTIONS);
}

/** One row per artist-facing playbook skill on the Worker, first owner wins, sorted by slug. */
export function artieSeedRows(): ArtieSeedRow[] {
  const rows = new Map<string, ArtieSeedRow>();
  for (const agent of AGENTS) {
    if (agent.population !== "vertical" || SKIPPED_AGENTS[agent.id]) continue;
    for (const skill of agent.skills) {
      if (skill.maturity !== "playbook" || ALREADY_IN_ARTIE[skill.id] || SKIPPED_SKILLS[skill.id] || rows.has(skill.id)) continue;
      const name = displayName(skill.id, skill.name);
      rows.set(skill.id, {
        slug: skill.id,
        name,
        description: describe(skill.id, skill.body, skill.deliverable, skill.name),
        spec: {
          // No keywords: the keyword fallback once shipped a Release plan for
          // a playlist request. These route by the classifier only.
          keywords: [],
          format: "docx",
          instructions: instructionsFor(name, skill.body),
          worker: { agent: agent.id, skill: skill.id },
        },
      });
    }
  }
  return Array.from(rows.values()).sort((a, b) => a.slug.localeCompare(b.slug));
}

const sql = (s: string) => `'${s.replace(/'/g, "''")}'`;

export function renderMigration(rows: ArtieSeedRow[]): string {
  const values = rows.map((r) =>
    `  (${sql(r.slug)}, ${sql(r.name)}, ${sql(r.description)}, '1.0.0', ${sql(JSON.stringify(r.spec))}::jsonb, true)`,
  );
  return [
    "-- 067_artie_worker_skills.sql",
    "-- GENERATED by scripts/build-artie-skills.ts from cloudflare/agents/ - do not edit by hand.",
    "-- Rerun: npx tsx scripts/build-artie-skills.ts",
    "--",
    `-- Gives Artie (agent_skills) the ${rows.length} artist-facing playbook skills the agents`,
    "-- Worker runs. spec.worker names the Worker agent + skill; spec.instructions is the",
    "-- same playbook for in-app drafts. Rows are data, never executable code.",
    "-- Idempotent: an existing slug is left exactly as it is (edits made in the",
    "-- database are kept). Applied to production by Patrick.",
    "",
    "insert into public.agent_skills (slug, name, description, version, spec, enabled)",
    "values",
    values.join(",\n"),
    "on conflict (slug) do nothing;",
    "",
  ].join("\n");
}

if (require.main === module) {
  const out = renderMigration(artieSeedRows());
  if (process.argv.includes("--check")) {
    const current = existsSync(ARTIE_SKILLS_MIGRATION) ? readFileSync(ARTIE_SKILLS_MIGRATION, "utf8") : "";
    if (current !== out) {
      console.error("067_artie_worker_skills.sql is stale: run npx tsx scripts/build-artie-skills.ts");
      process.exit(1);
    }
    console.log("067_artie_worker_skills.sql is fresh");
  } else {
    writeFileSync(ARTIE_SKILLS_MIGRATION, out);
    console.log(`wrote ${ARTIE_SKILLS_MIGRATION} (${artieSeedRows().length} skills)`);
  }
}

/**
 * Give Artie every artist-facing skill the agents Worker can run.
 *
 * Artie plans from the `agent_skills` table (lib/artie/path.ts). Production
 * had two rows (artist-bio, release-plan), while the Worker (cloudflare/, the
 * one agent runtime) runs dozens of artist-facing "playbook" skills. This
 * script writes one seed migration with a row per playbook skill on the
 * Worker's artist-facing ("vertical") agents. Each row's spec.worker names the
 * Worker agent and skill that run it (lib/agents/cf-agents-worker.ts
 * artieWorkerRoute). The playbook text is NOT copied into the database: it is
 * written to lib/artie/worker-playbooks.generated.ts, which Artie reads when
 * it drafts in the app, so cloudflare/agents stays the one source.
 *
 * Skipped: "needs-tools" skills (they need a tool that is not built), the
 * label-team agents (staff roles, not the artist's team), the agents and
 * skills listed in SKIPPED_AGENTS / SKIPPED_SKILLS below, and skills Artie
 * already has under another slug (artist bio, release plan).
 *
 *   tsx scripts/build-artie-skills.ts           write the migration and the playbook file
 *   tsx scripts/build-artie-skills.ts --check   exit 1 if either committed file is stale
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { AGENTS } from "../cloudflare/src/registry.generated";

const ROOT = join(__dirname, "..");
export const ARTIE_SKILLS_MIGRATION = join(ROOT, "supabase", "migrations", "067_artie_worker_skills.sql");
export const ARTIE_TOOL_SKILLS_MIGRATION = join(ROOT, "supabase", "migrations", "068_artie_tool_skills.sql");
export const ARTIE_PLAYBOOKS_FILE = join(ROOT, "lib", "artie", "worker-playbooks.generated.ts");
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

/**
 * Skills that are "needs-tools" on the Worker (it has no tools for draft
 * runs) but that Artie can run in the app: it calls the named read-only tool
 * first and drafts from the results (lib/artie/tools.ts). Seeded by 068,
 * without spec.worker, so they always draft in the app.
 */
export const TOOL_SKILLS: Readonly<Record<string, { agent: string; tools: string[] }>> = {
  "directory-search": { agent: "booking-manager", tools: ["search_directory"] },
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
    /** Seeded by 067: the Worker agent + skill that run it. */
    worker?: { agent: string; skill: string };
    /** Seeded by 068: read-only app tools Artie runs before drafting (lib/artie/tools.ts). */
    tools?: string[];
  };
  /** In-app drafting instructions; goes to lib/artie/worker-playbooks.generated.ts, not the database. */
  instructions: string;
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
          worker: { agent: agent.id, skill: skill.id },
        },
        instructions: instructionsFor(name, skill.body),
      });
    }
  }
  return Array.from(rows.values()).sort((a, b) => a.slug.localeCompare(b.slug));
}

/** One row per TOOL_SKILLS entry, built from that Worker agent's playbook. */
export function artieToolSkillRows(): ArtieSeedRow[] {
  return Object.entries(TOOL_SKILLS).map(([skillId, { agent: agentId, tools }]) => {
    const agent = AGENTS.find((a) => a.id === agentId);
    const skill = agent?.skills.find((s) => s.id === skillId);
    if (!agent || !skill) throw new Error(`TOOL_SKILLS: ${agentId}/${skillId} is not in cloudflare/agents`);
    const name = displayName(skill.id, skill.name);
    return {
      slug: skill.id,
      name,
      description: describe(skill.id, skill.body, skill.deliverable, skill.name),
      spec: { keywords: [], format: "docx" as const, tools },
      instructions: instructionsFor(name, skill.body),
    };
  }).sort((a, b) => a.slug.localeCompare(b.slug));
}

const sql = (s: string) => `'${s.replace(/'/g, "''")}'`;

export function renderMigration(rows: ArtieSeedRow[]): string {
  const values = rows.map((r) =>
    `  (${sql(r.slug)}, ${sql(r.name)}, ${sql(r.description)}, '1.0.0', ${sql(JSON.stringify(r.spec))}::jsonb, true)`,
  );
  return [
    "-- 067_artie_worker_skills.sql",
    "-- GENERATED by scripts/build-artie-skills.ts from cloudflare/agents/ - do not edit by hand.",
    "-- Rerun: npm run artie:skills:build",
    "--",
    `-- Gives Artie (agent_skills) the ${rows.length} artist-facing playbook skills the agents`,
    "-- Worker runs. spec.worker names the Worker agent + skill. The playbook text lives in",
    "-- lib/artie/worker-playbooks.generated.ts (used for in-app drafts), not in the database.",
    "-- Idempotent: an existing slug is left exactly as it is (edits made in the",
    "-- database are kept).",
    "",
    "insert into public.agent_skills (slug, name, description, version, spec, enabled)",
    "values",
    values.join(",\n"),
    "on conflict (slug) do nothing;",
    "",
  ].join("\n");
}

export function renderToolMigration(rows: ArtieSeedRow[]): string {
  const values = rows.map((r) =>
    `  (${sql(r.slug)}, ${sql(r.name)}, ${sql(r.description)}, '1.0.0', ${sql(JSON.stringify(r.spec))}::jsonb, true)`,
  );
  return [
    "-- 068_artie_tool_skills.sql",
    "-- GENERATED by scripts/build-artie-skills.ts (TOOL_SKILLS) - do not edit by hand.",
    "-- Rerun: npm run artie:skills:build",
    "--",
    `-- Gives Artie ${rows.length} skill(s) that need data before drafting. spec.tools names the`,
    "-- read-only tool Artie runs first, in the app, with the artist's own entitlements",
    "-- (lib/artie/tools.ts); the draft is built from those results. No spec.worker: the",
    "-- Worker has no tools for draft runs, so these always draft in the app.",
    "-- Idempotent: an existing slug is left exactly as it is.",
    "",
    "insert into public.agent_skills (slug, name, description, version, spec, enabled)",
    "values",
    values.join(",\n"),
    "on conflict (slug) do nothing;",
    "",
  ].join("\n");
}

export function renderPlaybooks(rows: ArtieSeedRow[]): string {
  const entries = rows.map((r) => `  ${JSON.stringify(r.slug)}: ${JSON.stringify(r.instructions)},`);
  return [
    "// GENERATED by scripts/build-artie-skills.ts from cloudflare/agents/ - do not edit by hand.",
    "// Rerun: npm run artie:skills:build",
    "//",
    "// In-app drafting instructions for the Artie skills seeded by migrations 067-068,",
    "// keyed by skill slug. lib/artie/path.ts uses them when a skill's own",
    "// spec.instructions is empty and the run drafts in the app, not on the Worker.",
    "",
    "export const ARTIE_WORKER_PLAYBOOKS: Readonly<Record<string, string>> = {",
    ...entries,
    "};",
    "",
  ].join("\n");
}

if (require.main === module) {
  const rows = artieSeedRows();
  const toolRows = artieToolSkillRows();
  const outputs: Array<[string, string]> = [
    [ARTIE_SKILLS_MIGRATION, renderMigration(rows)],
    [ARTIE_TOOL_SKILLS_MIGRATION, renderToolMigration(toolRows)],
    [ARTIE_PLAYBOOKS_FILE, renderPlaybooks([...rows, ...toolRows].sort((a, b) => a.slug.localeCompare(b.slug)))],
  ];
  if (process.argv.includes("--check")) {
    const stale = outputs.filter(([file, out]) => !existsSync(file) || readFileSync(file, "utf8") !== out);
    if (stale.length) {
      console.error(`stale: ${stale.map(([f]) => f).join(", ")}; run npm run artie:skills:build`);
      process.exit(1);
    }
    console.log("Artie skill migration and playbooks are fresh");
  } else {
    for (const [file, out] of outputs) writeFileSync(file, out);
    console.log(`wrote ${outputs.length} files (${rows.length} Worker skills, ${toolRows.length} tool skills)`);
  }
}

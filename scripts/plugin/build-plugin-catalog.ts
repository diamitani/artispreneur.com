/**
 * Builds plugins/artispreneur/catalog.json: the machine-readable list of every
 * skill the Complete Toolkit plugin ships (48 artist skills, the 42-role Label
 * Team, the label-team router and 4 helpers).
 *
 *   npx tsx scripts/plugin/build-plugin-catalog.ts           write the file
 *   npx tsx scripts/plugin/build-plugin-catalog.ts --check   exit 1 if it is stale
 *
 * Reads only the SKILL.md files on disk; no network, no repo imports.
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const PLUGIN = join(import.meta.dirname, "..", "..", "plugins", "artispreneur");
const OUT = join(PLUGIN, "catalog.json");
const HELPERS = new Set(["get-started", "plan-release", "check-release-readiness", "draft-epk"]);

export type CatalogKind = "artist-skill" | "label-role" | "label-router" | "helper";
export interface CatalogItem {
  slug: string;
  name: string;
  kind: CatalogKind;
  group: string | null;
  desk: string | null;
  description: string;
  path: string;
  references: number;
}

function frontmatter(text: string, file: string): Record<string, string> {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (!m) throw new Error(`${file}: no frontmatter`);
  const out: Record<string, string> = {};
  for (const line of m[1].split("\n")) {
    const kv = /^\s*([a-z_]+):\s*(.*)$/.exec(line);
    if (!kv) continue;
    const raw = kv[2].trim();
    out[kv[1]] = raw.startsWith('"') ? (JSON.parse(raw) as string) : raw;
  }
  return out;
}

export function buildCatalog(): { version: string; counts: Record<string, number>; items: CatalogItem[] } {
  const skillsDir = join(PLUGIN, "skills");
  const items: CatalogItem[] = [];
  for (const slug of readdirSync(skillsDir).sort()) {
    const dir = join(skillsDir, slug);
    if (!statSync(dir).isDirectory()) continue;
    const file = join(dir, "SKILL.md");
    if (!existsSync(file)) throw new Error(`skills/${slug}: missing SKILL.md`);
    const fm = frontmatter(readFileSync(file, "utf8"), file);
    const refsDir = join(dir, "references");
    const kind: CatalogKind = slug === "label-team" ? "label-router" : slug.startsWith("label-") ? "label-role" : HELPERS.has(slug) ? "helper" : "artist-skill";
    items.push({
      slug,
      name: fm.display_name ?? slug,
      kind,
      group: fm.group ?? null,
      desk: fm.desk ?? null,
      description: fm.description,
      path: `skills/${slug}/SKILL.md`,
      references: existsSync(refsDir) ? readdirSync(refsDir).length : 0,
    });
  }
  const manifest = JSON.parse(readFileSync(join(PLUGIN, ".claude-plugin", "plugin.json"), "utf8")) as { version: string };
  const count = (k: CatalogKind) => items.filter((i) => i.kind === k).length;
  return {
    version: manifest.version,
    counts: { total: items.length, artistSkills: count("artist-skill"), labelRoles: count("label-role"), labelRouter: count("label-router"), helpers: count("helper") },
    items,
  };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop() ?? "")) {
  const next = JSON.stringify(buildCatalog(), null, 2) + "\n";
  if (process.argv.includes("--check")) {
    const current = existsSync(OUT) ? readFileSync(OUT, "utf8") : "";
    if (current !== next) {
      console.error("plugins/artispreneur/catalog.json is stale. Run: npx tsx scripts/plugin/build-plugin-catalog.ts");
      process.exit(1);
    }
    console.log("plugin catalog fresh");
  } else {
    writeFileSync(OUT, next);
    console.log(`wrote ${OUT}`);
  }
}

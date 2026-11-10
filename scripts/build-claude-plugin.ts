/**
 * Generate the Claude plugin bundle from the Artispreneur catalog.
 *
 *   tsx scripts/build-claude-plugin.ts           write plugins/artispreneur/, plugins/artispreneur-<name>/ and .claude-plugin/marketplace.json
 *   tsx scripts/build-claude-plugin.ts --check   exit 1 if the committed files are stale or have extras
 *
 * See lib/export/claude-plugin.ts for the format notes.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { ICON_SOURCE, ICON_TARGETS, buildClaudePlugin, buildIndividualClaudePlugins } from "../lib/export/claude-plugin";

const ROOT = join(__dirname, "..");
const expected: Record<string, string> = { ...buildClaudePlugin(), ...buildIndividualClaudePlugins() };
const icon = readFileSync(join(ROOT, ICON_SOURCE), "utf8");
for (const target of ICON_TARGETS()) expected[target] = icon;

function listFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full) : [relative(ROOT, full).split("\\").join("/")];
  });
}

// Every generated plugin lives in plugins/; anything else there is stale.
const onDisk = listFiles(join(ROOT, "plugins"));

if (process.argv.includes("--check")) {
  const problems: string[] = [];
  for (const [path, content] of Object.entries(expected)) {
    const full = join(ROOT, path);
    if (!existsSync(full)) problems.push(`missing ${path}`);
    else if (readFileSync(full, "utf8") !== content) problems.push(`stale ${path}`);
  }
  for (const path of onDisk) if (!(path in expected)) problems.push(`unexpected ${path}`);
  if (problems.length) {
    console.error(`Claude plugin is out of date (${problems.length}):\n  ${problems.slice(0, 20).join("\n  ")}\nRun: npx tsx scripts/build-claude-plugin.ts`);
    process.exit(1);
  }
  console.log(`Claude plugin up to date (${Object.keys(expected).length} files).`);
} else {
  for (const path of onDisk) if (!(path in expected)) rmSync(join(ROOT, path));
  // Drop folders of plugins that no longer exist.
  for (const name of existsSync(join(ROOT, "plugins")) ? readdirSync(join(ROOT, "plugins")) : []) {
    if (!Object.keys(expected).some((p) => p.startsWith(`plugins/${name}/`))) rmSync(join(ROOT, "plugins", name), { recursive: true, force: true });
  }
  for (const [path, content] of Object.entries(expected)) {
    const full = join(ROOT, path);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
  }
  console.log(`Wrote ${Object.keys(expected).length} files to plugins/ and .claude-plugin/marketplace.json`);
}

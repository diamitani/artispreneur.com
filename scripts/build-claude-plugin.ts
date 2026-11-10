/**
 * Generate the Claude plugin bundle from the Artispreneur catalog.
 *
 *   tsx scripts/build-claude-plugin.ts           write plugins/artispreneur/ and .claude-plugin/marketplace.json
 *   tsx scripts/build-claude-plugin.ts --check   exit 1 if the committed files are stale or have extras
 *
 * See lib/export/claude-plugin.ts for the format notes.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { CLAUDE_PLUGIN_DIR, ICON_SOURCE, ICON_TARGET, buildClaudePlugin } from "../lib/export/claude-plugin";

const ROOT = join(__dirname, "..");
const expected = buildClaudePlugin();
expected[ICON_TARGET] = readFileSync(join(ROOT, ICON_SOURCE), "utf8");

function listFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full) : [relative(ROOT, full).split("\\").join("/")];
  });
}

const onDisk = listFiles(join(ROOT, CLAUDE_PLUGIN_DIR));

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
  for (const [path, content] of Object.entries(expected)) {
    const full = join(ROOT, path);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
  }
  console.log(`Wrote ${Object.keys(expected).length} files to ${CLAUDE_PLUGIN_DIR}/ and .claude-plugin/marketplace.json`);
}

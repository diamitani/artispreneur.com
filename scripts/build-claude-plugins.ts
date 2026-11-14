/**
 * Writes the Claude plugin bundle, per-skill and per-desk plugins, and the
 * marketplace catalogs from the canonical skill and desk sources.
 *   npm run claude-plugins:build            regenerate claude-plugins/ and .claude-plugin/
 *   tsx scripts/build-claude-plugins.ts --check   exit 1 if committed files drift
 *   tsx scripts/build-claude-plugins.ts --out <dir>  also write a standalone public-repo copy
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { buildClaudePluginFiles, PLUGINS_DIR } from "@/lib/integrations/claude-plugins";

const args = process.argv.slice(2);
const check = args.includes("--check");
const outIdx = args.indexOf("--out");
const out = outIdx >= 0 ? args[outIdx + 1] : undefined;
const files = buildClaudePluginFiles();

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const onDisk = new Set([...walk(PLUGINS_DIR), ".claude-plugin/marketplace.json"].filter((p) => existsSync(p)));
if (check) {
  const problems: string[] = [];
  for (const [path, body] of Array.from(files)) {
    if (!existsSync(path)) problems.push(`missing ${path}`);
    else if (readFileSync(path, "utf8") !== body) problems.push(`stale ${path}`);
    onDisk.delete(path);
  }
  for (const extra of Array.from(onDisk)) problems.push(`unexpected ${extra}`);
  if (problems.length) {
    console.error(`Claude plugins are out of date (${problems.length}). Run npm run claude-plugins:build.\n${problems.slice(0, 20).join("\n")}`);
    process.exit(1);
  }
  console.log(`Claude plugins up to date: ${files.size} files.`);
  process.exit(0);
}

rmSync(PLUGINS_DIR, { recursive: true, force: true });
for (const [path, body] of Array.from(files)) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, body);
}
console.log(`Wrote ${files.size} files under ${PLUGINS_DIR}/ and .claude-plugin/.`);

if (out) {
  // Standalone layout for a public mirror repo: claude-plugins/ becomes the root.
  rmSync(out, { recursive: true, force: true });
  for (const [path, body] of Array.from(files)) {
    if (!path.startsWith(`${PLUGINS_DIR}/`)) continue;
    const dest = join(out, relative(PLUGINS_DIR, path));
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, body);
  }
  console.log(`Wrote standalone marketplace to ${out}.`);
}

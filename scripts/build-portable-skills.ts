/**
 * Bundles the portable skills in .claude/skills/* (omaskill, epk-builder, …)
 * into lib/export/portable-skills.json so the download pack can include them
 * without reading the filesystem at runtime (serverless-safe).
 *   npm run export:build
 */
import { readdirSync, readFileSync, existsSync, writeFileSync } from "node:fs";

const root = ".claude/skills";
const out: { slug: string; markdown: string }[] = [];
for (const slug of readdirSync(root).sort()) {
  const file = `${root}/${slug}/SKILL.md`;
  if (existsSync(file)) out.push({ slug, markdown: readFileSync(file, "utf8") });
}
writeFileSync("lib/export/portable-skills.json", JSON.stringify(out, null, 1) + "\n");
console.log(`Bundled ${out.length} portable skills: ${out.map((s) => s.slug).join(", ")}`);

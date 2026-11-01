/**
 * Create a new agent from cloudflare/agent-template/.
 *
 *   npm run agent:new -- <slug> "<Display Name>"
 *
 * The new agent starts with one `template` skill, so it is valid but honestly
 * not runnable until you write a real playbook.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { STATE_NAMESPACES } from "../src/core/state-schema";
import { AGENTS_DIR, CF_ROOT, SLUG_RE } from "./lib/pkg";

export function createAgent(slug: string, name: string, outRoot = AGENTS_DIR): string {
  if (!SLUG_RE.test(slug)) throw new Error("slug must be kebab-case (letters, digits, dashes)");
  const dest = join(outRoot, slug);
  if (existsSync(dest)) throw new Error(`${dest} already exists`);
  const src = join(CF_ROOT, "agent-template");
  const copy = (from: string, to: string) => {
    mkdirSync(to, { recursive: true });
    for (const n of readdirSync(from)) {
      if (from === src && n === "README.md") continue; // template docs are not part of an agent
      const f = join(from, n);
      if (statSync(f).isDirectory()) copy(f, join(to, n));
      else writeFileSync(join(to, n), readFileSync(f, "utf8").replaceAll("__SLUG__", slug).replaceAll("__NAME__", name));
    }
  };
  copy(src, dest);
  writeFileSync(join(dest, "state-index", "index.json"), JSON.stringify({
    schema: "artispreneur.state-index/v1", agent: slug, store: "durable-object-sqlite", instance_key: "agent:artist_id",
    note: "One Durable Object per (agent, artist). Only the runtime writes these namespaces; agents never write state directly.",
    namespaces: STATE_NAMESPACES,
  }, null, 2) + "\n");
  return dest;
}

if (process.argv[1]?.endsWith("new-agent.ts")) {
  const [slug, name] = process.argv.slice(2);
  if (!slug || !name) { console.error('usage: npm run agent:new -- <slug> "<Display Name>"'); process.exit(1); }
  console.log(`✓ created ${createAgent(slug, name)}\n  Next: fill in covenant.md, write the skill playbook, then npm run agents:build && npm run verify`);
}

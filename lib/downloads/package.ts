/**
 * Builds the zip for a download SKU (server-only). Agent and bundle sources
 * are read from the repo at request time; next.config.mjs traces those
 * folders into the download route's serverless bundle.
 */
import "server-only";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { strToU8, zipSync } from "fflate";
import { getSkill, skillMarkdown } from "@/lib/skills/catalog";
import { DOWNLOADS, type DownloadItem } from "./catalog";

const SKIP_DIRS = new Set(["node_modules", ".git", ".next", "dist", "coverage"]);
const MAX_FILE_BYTES = 1_000_000;
const SITE = "https://www.artispreneur.com";

/** Real secrets never ship: skip .env files except the *.example templates. */
export function shouldPack(name: string, size: number): boolean {
  if (size > MAX_FILE_BYTES) return false;
  if (/^\.env/.test(name) && !/\.example$/.test(name)) return false;
  return !/\.(pem|key|p12)$/i.test(name);
}

function addFolder(files: Record<string, Uint8Array>, root: string, source: string, into: string) {
  const base = join(root, source);
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      const st = statSync(full);
      if (st.isDirectory()) {
        if (!SKIP_DIRS.has(name)) walk(full);
      } else if (shouldPack(name, st.size)) {
        files[`${into}/${relative(base, full)}`] = readFileSync(full);
      }
    }
  };
  walk(base);
}

const ARTIE = "cloudflare/agents/artie";

/** One specialist as a standalone package: its role as covenant.md, its checklists and its skills. */
function addSpecialist(files: Record<string, Uint8Array>, root: string, slug: string, into: string) {
  const base = join(root, ARTIE);
  const role = readFileSync(join(base, "sub-agents", `${slug}.md`), "utf8");
  files[`${into}/covenant.md`] = strToU8(role);
  for (const f of readdirSync(join(base, "sub-agents"))) {
    if (f.startsWith(`${slug}--`)) files[`${into}/sub-agents/${f.slice(slug.length + 2)}`] = readFileSync(join(base, "sub-agents", f));
  }
  const owner = new RegExp(`^specialist: ${slug}$`, "m");
  for (const id of readdirSync(join(base, "skills"))) {
    if (owner.test(readFileSync(join(base, "skills", id, "SKILL.md"), "utf8"))) {
      addFolder(files, root, `${ARTIE}/skills/${id}`, `${into}/skills/${id}`);
    }
  }
  if (slug === "epk-builder") addFolder(files, root, `${ARTIE}/knowledge-base/templates`, `${into}/templates`);
}

export function installGuide(item: DownloadItem): string {
  return `# Install ${item.name}

Thanks for buying from Artispreneur. This folder works in any AI tool that takes
instructions, skills or agents. Pick yours:

## Claude Code
Copy the \`skills/\` folders into \`~/.claude/skills/\` (or your project's \`.claude/skills/\`).
For agents, also copy \`covenant.md\` (the agent's instructions) into your project and reference them from \`CLAUDE.md\`.

## Claude (claude.ai) and Claude Cowork
Settings → Capabilities → Skills → Upload, and choose a skill folder zipped on its own.

## ChatGPT (Custom GPT or Project)
Paste \`covenant.md\` (or a skill's \`SKILL.md\`) into Instructions and upload the rest as Knowledge.

## Cursor, Codex, Windsurf and other coding agents
Copy \`covenant.md\` to your repo root as \`AGENTS.md\` and the skills into your rules or skills folder.

## Grok and other chat tools
Paste \`covenant.md\` or \`SKILL.md\` into the custom instructions or project instructions.

## Live tools (optional): connect the Artispreneur MCP server
Add \`${SITE}/mcp\` as a remote MCP connector in Claude, ChatGPT, Grok, Cursor or any MCP client
to give these agents the live directory, release checks and your Artispreneur workspace.

## Or run it fully managed
${SITE}/app : the same agents with your catalog, contracts and contacts, no setup.
`;
}

export function licenseText(item: DownloadItem, email: string, purchasedAt: string): string {
  return `Artispreneur download license

Product: ${item.name} (${item.sku})
Licensed to: ${email}
Purchased: ${purchasedAt}

You may use, modify and run this for your own music business or your clients'
work. You may not resell, republish or redistribute it, alone or as part of a
product. Copyright (c) Artispreneur Inc. All rights reserved.
`;
}

function addSkill(files: Record<string, Uint8Array>, root: string, slug: string, into: string) {
  const skill = getSkill(slug);
  if (skill) files[`${into}/skills/${slug}/SKILL.md`] = strToU8(skillMarkdown(skill));
  try { addFolder(files, root, `agents/skills/${slug}`, `${into}/skills/${slug}/reference`); } catch { /* catalog-only skill */ }
}

export function buildDownloadZip(item: DownloadItem, buyerEmail: string, purchasedAt: string, root = process.cwd()): Uint8Array {
  const top = `artispreneur-${item.sku.replace(":", "-")}`;
  const files: Record<string, Uint8Array> = {
    [`${top}/INSTALL.md`]: strToU8(installGuide(item)),
    [`${top}/LICENSE.txt`]: strToU8(licenseText(item, buyerEmail, purchasedAt)),
    [`${top}/mcp.json`]: strToU8(JSON.stringify({ mcpServers: { artispreneur: { type: "http", url: `${SITE}/mcp` } } }, null, 2)),
  };
  if (item.kind === "skill" && item.skill) {
    addSkill(files, root, item.skill, top);
    files[`${top}/.claude-plugin/plugin.json`] = strToU8(JSON.stringify({
      name: `artispreneur-${item.skill}`, version: "1.0.0", description: item.blurb,
      author: { name: "Artispreneur" }, homepage: `${SITE}/services/${item.skill}`,
    }, null, 2));
  }
  if (item.kind === "bundle") {
    for (const d of DOWNLOADS) if (d.kind === "skill" && d.skill) addSkill(files, root, d.skill, top);
  }
  for (const slug of item.specialists ?? []) {
    addSpecialist(files, root, slug, item.kind === "bundle" ? `${top}/agents/${slug}` : top);
  }
  return zipSync(files, { level: 6 });
}

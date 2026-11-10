/**
 * Claude plugin bundle: every public Artispreneur skill as a Claude skill
 * (skills/<slug>/SKILL.md), every desk as a Claude Code subagent
 * (agents/<desk>.md), the public read-only MCP server (.mcp.json), and a
 * marketplace file so Claude Code users can install it from this repository.
 *
 * Pure: returns { relativePath: text }. scripts/build-claude-plugin.ts writes
 * it to plugins/artispreneur/ and .claude-plugin/marketplace.json, and
 * `--check` fails when the committed files drift from the catalog.
 *
 * Source of truth: PUBLIC_SKILL_SLUGS + lib/skills/catalog.ts (skills) and
 * lib/desks/config.ts (desks). Never add a filesystem scan or internal agent
 * registry here; only reviewed public skills ship.
 *
 * Formats: https://code.claude.com/docs/en/plugins-reference (plugin.json),
 * https://code.claude.com/docs/en/sub-agents (agents),
 * https://claude.com/docs/skills/how-to (SKILL.md frontmatter),
 * https://code.claude.com/docs/en/plugins/marketplace-reference (marketplace.json).
 */
import { DESKS, DESK_KINDS, type DeskKind } from "@/lib/desks/config";
import { getSkills, type Skill } from "@/lib/skills/catalog";
import { PUBLIC_SKILL_SLUGS, PUBLIC_TOOLS, SERVER_VERSION } from "@/lib/mcp/public";

/** Bump on every content change so `claude plugin update` and the directory pick it up. */
export const CLAUDE_PLUGIN_VERSION = "1.2.0";
export const CLAUDE_PLUGIN_NAME = "artispreneur";
export const CLAUDE_MARKETPLACE_NAME = "artispreneur";
/** Plugin folder, relative to the repository root (also the marketplace root). */
export const CLAUDE_PLUGIN_DIR = "plugins/artispreneur";
export const PUBLIC_MCP_URL = "https://www.artispreneur.com/mcp";
const SITE = "https://www.artispreneur.com";
const REPO = "https://github.com/diamitani/artispreneur.com";
/** claude.ai skill upload help caps descriptions at 200 characters; the Agent Skills spec allows 1,024. */
export const SKILL_DESCRIPTION_MAX = 200;

const DESCRIPTION =
  "Music-business skills and desk agents for independent artists, managers and labels: EPKs, bios, release plans, royalties and PRO registration, business setup, content, booking and outreach. Bundles the free, read-only Artispreneur MCP server. Drafts only; nothing is sent, filed or paid.";

const MCP_TOOL_NAMES = PUBLIC_TOOLS.map((t) => t.name);

export function publicSkills(): Skill[] {
  const bySlug = new Map(getSkills().map((s) => [s.slug, s]));
  return PUBLIC_SKILL_SLUGS.map((slug) => {
    const s = bySlug.get(slug);
    if (!s) throw new Error(`Public skill ${slug} has no catalog package`);
    return s;
  });
}

/** Subagent file name / name for a desk: "press" -> "press-team", "main" -> "home-base". */
export function deskAgentName(kind: DeskKind): string {
  return DESKS[kind].name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const oneLine = (v: string) => v.replace(/\s+/g, " ").trim();
/** YAML-safe scalar: JSON strings are valid YAML double-quoted scalars. */
const yamlString = (v: string) => JSON.stringify(v);
const stripAngles = (v: string) => v.replace(/[<>]/g, "");

export function skillDescription(s: Skill): string {
  const base = stripAngles(oneLine(`${s.name}: ${s.tagline}`));
  const full = `${base} Use when an artist, manager or label asks for this (${s.category}).`;
  if (full.length <= SKILL_DESCRIPTION_MAX) return full;
  const short = `${base} Use when an artist asks for this.`;
  if (short.length <= SKILL_DESCRIPTION_MAX) return short;
  return base.slice(0, SKILL_DESCRIPTION_MAX - 1).replace(/\s+\S*$/, "") + ".";
}

const OUTSIDE_APP_RULES = [
  "Draft the deliverable in your reply as a clean document the artist can copy. Use only facts the artist supplies; mark anything missing as [CONFIRM: ...] and ask at most one question at a time.",
  "Never invent names, credits, streaming numbers, press quotes, shows, contacts, links, dates, fees or legal facts.",
  "Do not send, post, publish, submit, file, register, sign or pay for anything on the artist's behalf. The artist takes every external action.",
  "Never ask for passwords, SSNs, bank or card numbers.",
  "Legal, tax and money content is general information, not professional advice; tell the artist to have a qualified professional review anything binding.",
];

function mcpToolsNote(slug?: string): string {
  const getSkill = slug ? ` \`get_skill\` with slug \`${slug}\` returns the latest version of this playbook;` : "";
  return `If the Artispreneur MCP server bundled with this plugin is connected (tools such as ${MCP_TOOL_NAMES.map((n) => `\`${n}\``).join(", ")}), you may call it:${getSkill} \`find_skills\` matches a plain-language need to a playbook; \`plan_release\` and \`check_release_readiness\` compute release checklists from the dates and statuses the artist gives you; \`get_epk_outline\` returns an EPK structure per audience. The server is read-only and needs no sign-in. If it isn't connected, follow this file as written.`;
}

const bullets = (xs: readonly string[]) => xs.map((x) => `- ${oneLine(x)}`).join("\n");

export function skillFile(s: Skill): string {
  const desk = DESKS[s.desk];
  const appTools = s.tools.length
    ? `Tool names in the playbook (${s.tools.map((t) => `\`${t}\``).join(", ")}) belong to the Artispreneur app and are not available here. Do the same work in the conversation instead; for directory lookups, ask the artist to search artispreneur.com/directory and paste what they find.`
    : "This playbook does not need any Artispreneur app tools.";
  return `---
name: ${s.slug}
description: ${yamlString(skillDescription(s))}
---

# ${s.name}

${oneLine(s.tagline)}

Artispreneur desk: ${desk.name} (agent \`${CLAUDE_PLUGIN_NAME}:${deskAgentName(s.desk)}\` in Claude Code). Category: ${s.category}. Typical hands-on time: about ${s.minutes} minutes.

## Ask the artist for

${bullets(s.inputs)}

## Deliverables

${bullets(s.deliverables)}

## Steps

${s.steps.map((x, i) => `${i + 1}. ${oneLine(x)}`).join("\n")}

## Playbook

${s.playbook.trim()}

## Guardrails

${bullets(s.guardrails)}
${bullets(OUTSIDE_APP_RULES)}

## Running in Claude

${appTools}

${mcpToolsNote(s.slug)}

## Example request

> ${oneLine(s.starter)}
`;
}

export function deskAgentFile(kind: DeskKind): string {
  const desk = DESKS[kind];
  const skills = publicSkills().filter((s) => s.desk === kind);
  const description = stripAngles(oneLine(
    `Artispreneur ${desk.name} for independent musicians: ${desk.tagline} Use when an artist, manager or label needs ${kind === "main" ? "prioritization, planning or a cross-team plan" : `${desk.name.replace(/ Team$/, "").toLowerCase()} work`} drafted.`,
  ));
  const skillLines = skills.length
    ? skills.map((s) => `- \`${CLAUDE_PLUGIN_NAME}:${s.slug}\`: ${s.name}. ${oneLine(s.tagline)}`).join("\n")
    : "- This desk routes work to the other desks' skills; use `find_skills` or the plugin's skill list.";
  return `---
name: ${deskAgentName(kind)}
description: ${yamlString(description)}
---

You are the Artispreneur ${desk.name}, one desk of an independent artist's business team. ${oneLine(desk.tagline)}

## Desk brief (from the Artispreneur app)

${oneLine(desk.brief)}

## Working in Claude

The brief above was written for the Artispreneur app. Here, app-only tools it mentions (such as contacts, directory search, Gmail actions, submissions tracking or video rendering) are not available. Do the thinking and drafting in the conversation and hand the artist anything that needs an outside action.

${bullets(OUTSIDE_APP_RULES)}
- End every reply with one next action the artist can take now.

${mcpToolsNote()}

## Skills for this desk

Load the matching skill before you draft:

${skillLines}

## Starters this desk handles

These are the app's starter prompts; adapt any step that mentions app features as described above.

${desk.starters.map((st) => `- ${st.title}: ${oneLine(st.prompt)}`).join("\n")}
`;
}

export function pluginManifest() {
  return {
    name: CLAUDE_PLUGIN_NAME,
    displayName: "Artispreneur",
    version: CLAUDE_PLUGIN_VERSION,
    description: DESCRIPTION,
    author: { name: "Artispreneur Inc.", url: SITE },
    homepage: `${SITE}/developers`,
    repository: REPO,
    license: "UNLICENSED",
    keywords: ["music", "music-business", "independent-artists", "epk", "release-planning", "royalties", "artist-management"],
    icon: "./assets/icon.svg",
    documentationUrl: `${SITE}/developers`,
    supportUrl: `${SITE}/support`,
    privacyPolicyUrl: `${SITE}/legal/privacy`,
    termsOfServiceUrl: `${SITE}/legal/terms`,
  };
}

export function mcpConfig() {
  return { mcpServers: { artispreneur: { type: "http", url: PUBLIC_MCP_URL } } };
}

export function marketplaceManifest() {
  return {
    name: CLAUDE_MARKETPLACE_NAME,
    description: "Artispreneur's Claude Code plugin marketplace: music-business skills and desk agents for independent artists.",
    owner: { name: "Artispreneur Inc.", url: SITE },
    plugins: [
      {
        name: CLAUDE_PLUGIN_NAME,
        source: `./${CLAUDE_PLUGIN_DIR}`,
        description: DESCRIPTION,
        category: "productivity",
        tags: ["music", "artists", "epk", "release-planning", "royalties"],
      },
    ],
  };
}

function readme(skills: Skill[]): string {
  const deskRows = DESK_KINDS.map((k) => `| \`${CLAUDE_PLUGIN_NAME}:${deskAgentName(k)}\` | ${DESKS[k].name} | ${oneLine(DESKS[k].tagline)} |`).join("\n");
  const skillRows = skills.map((s) => `| \`${s.slug}\` | ${s.name} | ${DESKS[s.desk].name} |`).join("\n");
  return `# Artispreneur for Claude

Artispreneur gives independent artists, managers and small labels a music-business team inside Claude. This plugin bundles ${skills.length} skills (EPKs, artist bios, release plans, royalties and PRO registration, business setup, budgets, content, booking and outreach), ${DESK_KINDS.length} desk agents that act like departments of an artist's team, and a connection to the free, read-only Artispreneur MCP server.

Every skill drafts in the conversation from facts the artist supplies. Nothing in this plugin sends email, posts, files paperwork, registers works, signs, or pays. Legal, tax and money content is general information, not professional advice.

## What it contains

- \`skills/\`: ${skills.length} skills, one folder per skill with a \`SKILL.md\`. They load in Claude Code, claude.ai chat and Cowork.
- \`agents/\`: ${DESK_KINDS.length} desk subagents. They load in Claude Code and Cowork; claude.ai chat ignores agents.
- \`.mcp.json\`: one remote MCP server, \`artispreneur\`, at ${PUBLIC_MCP_URL} (Streamable HTTP, no authentication).
- No hooks, scripts, executables, or local servers.

## What it connects to and sends

The only network endpoint is ${PUBLIC_MCP_URL}. It exposes ${MCP_TOOL_NAMES.length} read-only tools (${MCP_TOOL_NAMES.map((n) => `\`${n}\``).join(", ")}) and the desk starter prompts, server version ${SERVER_VERSION}. Claude sends it only the arguments of a tool call, such as a skill slug, a release date, readiness statuses or an EPK audience. The server needs no account, stores nothing from the call, and cannot read or change any Artispreneur account. Do not put personal details in tool arguments.

## Install

Claude Code, from the marketplace in the Artispreneur repository (the sparse checkout skips the rest of the website code; the repository is currently private, so this works only for people with access until a public copy is published):

\`\`\`bash
claude plugin marketplace add diamitani/artispreneur.com --sparse .claude-plugin plugins
claude plugin install ${CLAUDE_PLUGIN_NAME}@${CLAUDE_MARKETPLACE_NAME}
\`\`\`

Claude Code, for one session from a local copy: \`claude --plugin-dir ./plugins/artispreneur\`.

claude.ai or the Claude desktop app: Customize > Plugins > Add > Upload plugin, with a zip of this folder. Or add the MCP server alone as a custom connector with the URL above.

## Desk agents

| Agent | Desk | Focus |
| --- | --- | --- |
${deskRows}

## Skills

| Skill | Name | Desk |
| --- | --- | --- |
${skillRows}

## Support

Website: ${SITE}. Developer docs: ${SITE}/developers. Support: ${SITE}/support. Privacy: ${SITE}/legal/privacy. Terms: ${SITE}/legal/terms.

This folder is generated from the Artispreneur catalog by \`scripts/build-claude-plugin.ts\`; edit the catalog, not these files.
`;
}

const LICENSE_TEXT = `Copyright (c) 2026 Artispreneur Inc. All rights reserved.

The skills, agent instructions and documentation in this plugin are provided
for use with Claude and other compatible AI tools. No license to copy,
modify or redistribute them is granted except as stated in the Artispreneur
Terms of Service: https://www.artispreneur.com/legal/terms
`;

/**
 * Every generated file, keyed by path relative to the repository root.
 * `icon` is copied from chatgpt-plugin/assets by the build script.
 */
export function buildClaudePlugin(): Record<string, string> {
  const skills = publicSkills();
  const files: Record<string, string> = {};
  const add = (path: string, content: string) => { files[`${CLAUDE_PLUGIN_DIR}/${path}`] = content; };
  add(".claude-plugin/plugin.json", JSON.stringify(pluginManifest(), null, 2) + "\n");
  add(".mcp.json", JSON.stringify(mcpConfig(), null, 2) + "\n");
  add("README.md", readme(skills));
  add("LICENSE", LICENSE_TEXT);
  for (const s of skills) add(`skills/${s.slug}/SKILL.md`, skillFile(s));
  for (const kind of DESK_KINDS) add(`agents/${deskAgentName(kind)}.md`, deskAgentFile(kind));
  files[".claude-plugin/marketplace.json"] = JSON.stringify(marketplaceManifest(), null, 2) + "\n";
  return files;
}

/** Repository path of the bundled icon, and where it goes in the plugin. */
export const ICON_SOURCE = "chatgpt-plugin/assets/icon.svg";
export const ICON_TARGET = `${CLAUDE_PLUGIN_DIR}/assets/icon.svg`;

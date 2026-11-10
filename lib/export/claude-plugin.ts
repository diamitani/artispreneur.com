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

/**
 * Catalog taglines that promise app-only results (rendering, saving to the
 * workspace, creating teams, the live directory). Listings must match what the
 * skill does inside Claude (Anthropic Software Directory Policy 2B).
 */
const PLUGIN_TAGLINES: Record<string, string> = {
  "create-lyric-video": "Plan a kinetic lyric video: timed lyric lines, format, style and a scene list ready for an editor to render.",
  "upload-track-to-catalogue": "One complete catalog record per track: metadata, credits, splits, rights and registration status.",
  "artist-profile": "One complete artist record (identity, genre, stage, city, links) with a career-stage assessment and gaps.",
  "knowledge-ingestion": "Turn pasted bios, contracts and past EPKs into confirmed, structured facts and a list of conflicts.",
  "build-an-agent": "Design a project sub-agent: mission, scope, skills, guardrails and starter prompts.",
  "directory-search": "Plan a high-fit list of blogs, playlists, radio, podcasts, press and venues, and organize contacts you supply.",
};
const DESK_TAGLINES: Partial<Record<DeskKind, string>> = {
  outreach: "Pitch emails for bookings, press and partnerships, plus submission kits and follow-up plans.",
};
export const skillTagline = (s: Skill) => PLUGIN_TAGLINES[s.slug] ?? s.tagline;
export const deskTagline = (k: DeskKind) => DESK_TAGLINES[k] ?? DESKS[k].tagline;
/** YAML-safe scalar: JSON strings are valid YAML double-quoted scalars. */
const yamlString = (v: string) => JSON.stringify(v);
const stripAngles = (v: string) => v.replace(/[<>]/g, "");

export function skillDescription(s: Skill): string {
  const base = stripAngles(oneLine(`${s.name}: ${skillTagline(s)}`));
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

export function skillFile(s: Skill, agentRef = (k: DeskKind) => `agent \`${CLAUDE_PLUGIN_NAME}:${deskAgentName(k)}\` in Claude Code`): string {
  const desk = DESKS[s.desk];
  const appTools = s.tools.length
    ? `Tool names in the playbook (${s.tools.map((t) => `\`${t}\``).join(", ")}) belong to the Artispreneur app and are not available here. Do the same work in the conversation instead; for directory lookups, ask the artist to search artispreneur.com/directory and paste what they find.`
    : "This playbook does not need any Artispreneur app tools.";
  return `---
name: ${s.slug}
description: ${yamlString(skillDescription(s))}
---

# ${s.name}

${oneLine(skillTagline(s))}

Artispreneur desk: ${desk.name} (${agentRef(s.desk)}). Category: ${s.category}. Typical hands-on time: about ${s.minutes} minutes.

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

export function deskAgentFile(kind: DeskKind, skillRef = (slug: string) => `\`${CLAUDE_PLUGIN_NAME}:${slug}\``, loadLine = "Load the matching skill before you draft:"): string {
  const desk = DESKS[kind];
  const skills = publicSkills().filter((s) => s.desk === kind);
  const description = stripAngles(oneLine(
    `Artispreneur ${desk.name} for independent musicians: ${deskTagline(kind)} Use when an artist, manager or label needs ${kind === "main" ? "prioritization, planning or a cross-team plan" : `${desk.name.replace(/ Team$/, "").toLowerCase()} work`} drafted.`,
  ));
  const skillLines = skills.length
    ? skills.map((s) => `- ${skillRef(s.slug)}: ${s.name}. ${oneLine(skillTagline(s))}`).join("\n")
    : "- This desk routes work to the other desks' skills; use `find_skills` or the plugin's skill list.";
  return `---
name: ${deskAgentName(kind)}
description: ${yamlString(description)}
---

You are the Artispreneur ${desk.name}, one desk of an independent artist's business team. ${oneLine(deskTagline(kind))}

## Desk brief (from the Artispreneur app)

${oneLine(desk.brief)}

## Working in Claude

The brief above was written for the Artispreneur app. Here, app-only tools it mentions (such as contacts, directory search, Gmail actions, submissions tracking or video rendering) are not available. Do the thinking and drafting in the conversation and hand the artist anything that needs an outside action.

${bullets(OUTSIDE_APP_RULES)}
- End every reply with one next action the artist can take now.

${mcpToolsNote()}

## Skills for this desk

${loadLine}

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
      ...individualPluginSpecs().map((p) => ({
        name: p.name,
        source: `./${p.dir}`,
        displayName: p.displayName,
        description: p.description,
        category: p.category,
        tags: p.tags,
        keywords: p.keywords,
      })),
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

/* ------------------------------------------------------------------------ *
 * Individual plugins: one per public skill and one per desk, so each is a  *
 * separate, searchable listing. Same content as the bundle, self-contained. *
 * ------------------------------------------------------------------------ */

export const INDIVIDUAL_PREFIX = `${CLAUDE_PLUGIN_NAME}-`;
export const skillPluginName = (slug: string) => `${INDIVIDUAL_PREFIX}${slug}`;
export const deskPluginName = (kind: DeskKind) => `${INDIVIDUAL_PREFIX}${deskAgentName(kind)}`;
export const deskSkillName = (kind: DeskKind) => `${deskAgentName(kind)}-desk`;

/** Search terms people type, per skill. Discovery metadata only. */
const SKILL_KEYWORDS: Record<string, string[]> = {
  "create-an-epk": ["epk", "electronic-press-kit", "press-kit", "one-sheet"],
  "create-an-artist-bio": ["artist-bio", "musician-biography", "press-bio"],
  "create-brand-logo": ["logo", "wordmark", "brand-identity"],
  "write-brand-guidelines": ["brand-guidelines", "brand-book", "style-guide"],
  "create-split-sheet-agreement": ["split-sheet", "songwriter-splits", "co-writing"],
  "license-music": ["sync-licensing", "music-licensing", "sync-brief"],
  "get-ein": ["ein", "irs", "tax-id"],
  "create-llc": ["llc", "business-formation", "music-llc"],
  "create-c-corp": ["c-corp", "incorporation"],
  "open-business-bank-account": ["business-bank-account", "banking"],
  "manage-business-expenses": ["expenses", "bookkeeping", "receipts"],
  "file-business-taxes": ["taxes", "tax-filing", "schedule-c", "1099"],
  "track-royalties-on-dsps": ["royalties", "streaming-royalties", "royalty-tracking"],
  "write-a-business-plan": ["business-plan", "music-business-plan"],
  "register-with-pro": ["pro", "ascap", "bmi", "sesac", "performing-rights"],
  "register-tracks-with-pro": ["song-registration", "ascap", "bmi", "the-mlc", "publishing"],
  "claim-tracks-with-pro": ["unclaimed-royalties", "black-box-royalties", "the-mlc", "soundexchange"],
  "set-up-dsp": ["spotify-for-artists", "apple-music-for-artists", "dsp"],
  "release-music-with-dsp": ["release-plan", "rollout", "music-distribution", "spotify-pitch"],
  "extract-metadata-from-track": ["metadata", "isrc", "credits"],
  "transcribe-lyrics": ["lyrics", "lyric-sheet"],
  "upload-track-to-catalogue": ["catalog", "isrc", "upc"],
  "create-content-calendar": ["content-calendar", "social-media-plan"],
  "generate-social-media-content": ["social-media-posts", "captions", "instagram", "tiktok"],
  "create-lyric-video": ["lyric-video", "music-video", "visualizer"],
  "write-music-video-treatment": ["video-treatment", "video-concept", "shot-list"],
  "upload-music-video-to-youtube": ["youtube", "official-artist-channel", "video-seo"],
  "analyze-social-media-engagement": ["engagement-audit", "social-analytics"],
  "create-merch-designs": ["merch", "merchandise", "t-shirt-design"],
  "set-up-merch-drop-shipping": ["print-on-demand", "merch-fulfillment"],
  "add-music-to-collaborative-playlist": ["playlist-pitching", "playlists", "spotify-playlists"],
  "artist-profile": ["artist-profile", "career-stage"],
  "artist-goals": ["goal-setting", "career-goals"],
  "weekly-win-plan": ["weekly-plan", "priorities"],
  "brand-positioning": ["brand-positioning", "artist-brand", "niche"],
  "pr-campaign": ["pr-campaign", "music-pr", "press-release"],
  "media-outreach": ["media-pitching", "music-blogs", "journalists"],
  "playlist-outreach": ["playlist-curators", "playlist-pitch"],
  "booking-outreach": ["booking", "gigs", "venues", "promoters", "tour"],
  "directory-search": ["industry-contacts", "blogs", "radio", "podcasts", "venues"],
  "distribution-readiness": ["distribution", "release-checklist", "distributor"],
  "royalty-readiness": ["royalties", "publishing-admin", "soundexchange"],
  "budget-planning": ["budget", "runway", "tour-budget", "release-budget"],
  "contract-intake": ["music-contract", "record-deal", "contract-review"],
  "legal-business-checklist": ["legal-checklist", "copyright", "trademark"],
  "knowledge-ingestion": ["documents", "facts", "knowledge-base"],
  "build-an-agent": ["ai-agent", "subagent", "agent-design"],
  "build-a-skill": ["skill-md", "agent-skill", "workflow"],
};
const BASE_TAGS = ["music", "music-business", "independent-artists"];
const kebab = (v: string) => v.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const uniq = (xs: string[]) => xs.filter((x, i) => xs.indexOf(x) === i);

export interface IndividualPluginSpec {
  kind: "skill" | "desk";
  name: string;
  dir: string;
  displayName: string;
  description: string;
  category: string;
  tags: string[];
  keywords: string[];
  slug: string;
}

export function individualPluginSpecs(): IndividualPluginSpec[] {
  const skills = publicSkills();
  const skillSpecs = skills.map<IndividualPluginSpec>((s) => ({
    kind: "skill",
    slug: s.slug,
    name: skillPluginName(s.slug),
    dir: `plugins/${skillPluginName(s.slug)}`,
    displayName: `Artispreneur ${s.name}`,
    description: `${skillDescription(s)} One Artispreneur skill; drafts only, nothing is sent, filed or paid.`,
    category: kebab(s.category),
    tags: uniq([...BASE_TAGS, "skill", kebab(s.category), deskAgentName(s.desk), ...(SKILL_KEYWORDS[s.slug] ?? [])]),
    keywords: uniq([...(SKILL_KEYWORDS[s.slug] ?? []), kebab(s.name), kebab(s.category), ...BASE_TAGS, "artispreneur"]),
  }));
  const deskSpecs = DESK_KINDS.map<IndividualPluginSpec>((k) => {
    const deskSkills = skills.filter((s) => s.desk === k);
    return {
      kind: "desk",
      slug: deskAgentName(k),
      name: deskPluginName(k),
      dir: `plugins/${deskPluginName(k)}`,
      displayName: `Artispreneur ${DESKS[k].name}`,
      description: stripAngles(oneLine(`Artispreneur ${DESKS[k].name} desk agent for independent musicians: ${deskTagline(k)} Includes the desk as a Claude subagent and as a skill for claude.ai chat. Drafts only; nothing is sent, filed or paid.`)),
      category: "agents",
      tags: uniq([...BASE_TAGS, "agent", "desk", deskAgentName(k), ...deskSkills.map((s) => kebab(s.category))]),
      keywords: uniq([deskAgentName(k), "music-agent", ...deskSkills.map((s) => kebab(s.name)), ...BASE_TAGS, "artispreneur"]),
    };
  });
  return [...skillSpecs, ...deskSpecs];
}

function individualManifest(p: IndividualPluginSpec) {
  return {
    ...pluginManifest(),
    name: p.name,
    displayName: p.displayName,
    description: p.description,
    keywords: p.keywords,
  };
}

function individualReadme(p: IndividualPluginSpec): string {
  const contents = p.kind === "skill"
    ? `- \`skills/${p.slug}/SKILL.md\`: one skill, run as \`/${p.name}:${p.slug}\` or loaded when the conversation matches its description. Loads in Claude Code, claude.ai chat and Cowork.`
    : `- \`agents/${p.slug}.md\`: the desk as a subagent (Claude Code and Cowork; claude.ai chat ignores agents).\n- \`skills/${p.slug}-desk/SKILL.md\`: the same desk as a skill, so it also works in claude.ai chat.`;
  return `# ${p.displayName}

${p.description}

Published by Artispreneur Inc. This is one listing from the Artispreneur collection; the \`${CLAUDE_PLUGIN_NAME}\` plugin bundles every skill and desk. Legal, tax and money content is general information, not professional advice.

## What it contains

${contents}
- \`.mcp.json\`: one remote MCP server, \`artispreneur\`, at ${PUBLIC_MCP_URL} (Streamable HTTP, no authentication).
- No hooks, scripts, executables, or local servers.

## What it connects to and sends

The only network endpoint is ${PUBLIC_MCP_URL}, with ${MCP_TOOL_NAMES.length} read-only tools, server version ${SERVER_VERSION}. Claude sends it only the arguments of a tool call, such as a skill slug, a release date or an EPK audience. The server needs no account, stores nothing from the call, and cannot read or change any Artispreneur account. The skill works without it.

## Install

\`\`\`bash
claude plugin marketplace add diamitani/artispreneur.com --sparse .claude-plugin plugins
claude plugin install ${p.name}@${CLAUDE_MARKETPLACE_NAME}
\`\`\`

The repository is currently private, so this works only for people with access until a public copy is published. On claude.ai: Customize > Plugins > Add > Upload plugin, with a zip of this folder.

## Support

Website: ${SITE}. Support: ${SITE}/support. Privacy: ${SITE}/legal/privacy. Terms: ${SITE}/legal/terms.

Generated by \`scripts/build-claude-plugin.ts\` from the Artispreneur catalog; edit the catalog, not these files.
`;
}

/** Desk as a skill, for claude.ai chat, which ignores agents. */
export function deskSkillFile(kind: DeskKind, skillRef?: (slug: string) => string, loadLine?: string): string {
  const agent = deskAgentFile(kind, skillRef, loadLine);
  return agent.replace(/^---\nname: [^\n]+\n/, `---\nname: ${deskSkillName(kind)}\n`);
}

/** Every individual plugin file, keyed by repository path. Icons are added by the build script. */
export function buildIndividualClaudePlugins(): Record<string, string> {
  const files: Record<string, string> = {};
  const bySlug = new Map(publicSkills().map((s) => [s.slug, s]));
  const deskRef = (k: DeskKind) => `desk plugin \`${deskPluginName(k)}\`, agent \`${deskPluginName(k)}:${deskAgentName(k)}\``;
  const standaloneSkill = (slug: string) => `plugin \`${skillPluginName(slug)}\` (or \`get_skill\` with slug \`${slug}\`)`;
  const loadLine = "Use the matching skill if its plugin is installed, or fetch its playbook with the MCP tool `get_skill`, before you draft:";
  for (const p of individualPluginSpecs()) {
    const add = (path: string, content: string) => { files[`${p.dir}/${path}`] = content; };
    add(".claude-plugin/plugin.json", JSON.stringify(individualManifest(p), null, 2) + "\n");
    add(".mcp.json", JSON.stringify(mcpConfig(), null, 2) + "\n");
    add("README.md", individualReadme(p));
    add("LICENSE", LICENSE_TEXT);
    if (p.kind === "skill") add(`skills/${p.slug}/SKILL.md`, skillFile(bySlug.get(p.slug)!, deskRef));
    else {
      const kind = DESK_KINDS.find((k) => deskAgentName(k) === p.slug)!;
      add(`agents/${p.slug}.md`, deskAgentFile(kind, standaloneSkill, loadLine));
      add(`skills/${deskSkillName(kind)}/SKILL.md`, deskSkillFile(kind, standaloneSkill, loadLine));
    }
  }
  return files;
}

export const ICON_TARGETS = () => [ICON_TARGET, ...individualPluginSpecs().map((p) => `${p.dir}/assets/icon.svg`)];

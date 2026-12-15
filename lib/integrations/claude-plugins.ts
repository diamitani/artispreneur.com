/**
 * Claude plugin packaging for every public Artispreneur skill and desk.
 *
 * Pure generator: returns the file tree (relative path -> UTF-8 text) for
 *   - one bundle plugin, `artispreneur` (all public skills, all desks as agents
 *     and as chat-compatible desk skills, plus the public MCP server),
 *   - one individual plugin per public skill (`artispreneur-<skill-slug>`),
 *   - one individual plugin per desk (`artispreneur-<desk>`),
 *   - marketplace.json catalogs listing all of them.
 *
 * Content comes only from the canonical sources the public MCP already serves:
 * lib/skills/catalog.ts (filtered by PUBLIC_SKILL_SLUGS), lib/desks/config.ts
 * and lib/mcp/public.ts. Never hand-edit the generated files; run
 *   npm run claude-plugins:build
 * and commit the result. tests/claude-plugins.test.ts fails when they drift.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DESKS, DESK_KINDS, type DeskKind } from "@/lib/desks/config";
import { getSkills, type Skill, type SkillTool } from "@/lib/skills/catalog";
import { DRAFT_NOTE, PUBLIC_SKILL_SLUGS, PUBLIC_TOOLS, SERVER_VERSION } from "@/lib/mcp/public";

/** Bump on every content change that should reach installed users. */
export const CLAUDE_PLUGIN_VERSION = "1.1.1";
export const MARKETPLACE_NAME = "artispreneur";
export const BUNDLE_NAME = "artispreneur";
export const PLUGIN_PREFIX = "artispreneur-";
/** Repo-relative folder that holds every generated plugin. */
export const PLUGINS_DIR = "claude-plugins";
export const MCP_URL = "https://www.artispreneur.com/mcp";
export const SITE = "https://www.artispreneur.com";
export const REPOSITORY = "https://github.com/diamitani/artispreneur-claude-plugins";
/** Matches the repo: no open-source license has been granted. */
export const LICENSE = "UNLICENSED";
/** Public marketplace mirror. The application source repository stays private. */
export const MARKETPLACE_SOURCE = "diamitani/artispreneur-claude-plugins";

const AUTHOR = { name: "Artispreneur Inc.", email: "pat@artispreneur.com", url: SITE };
const LISTING = {
  documentationUrl: `${SITE}/developers`,
  supportUrl: `${SITE}/support`,
  privacyPolicyUrl: `${SITE}/legal/privacy`,
  termsOfServiceUrl: `${SITE}/legal/terms`,
};
const MCP_SERVER_KEY = "artispreneur";
const MCP_JSON = { mcpServers: { [MCP_SERVER_KEY]: { type: "http", url: MCP_URL } } };
const BASE_KEYWORDS = ["music business", "independent artists", "musicians", "artist manager", "artispreneur"];

/** Folder/agent slug for each desk. */
export const DESK_SLUGS: Record<DeskKind, string> = {
  main: "home-base",
  business: "business-team",
  press: "press-team",
  release: "release-team",
  booking: "booking-team",
  content: "content-team",
  outreach: "outreach-team",
};

/**
 * Catalog taglines that describe app-only results (rendering, saving to the
 * workspace, creating teams). Plugin descriptions must match what the skill
 * does inside Claude, so these get an accurate plugin-side line instead.
 */
const PLUGIN_TAGLINES: Record<string, string> = {
  "create-lyric-video": "Plan a kinetic lyric video: timed lyric lines, format, style and a scene list ready for an editor or the Artispreneur app to render.",
  "upload-track-to-catalogue": "Build one complete catalog record per track: metadata, credits, splits, rights and registration status.",
  "artist-profile": "Build one complete artist record (identity, genre, stage, city, links) with a career-stage assessment and a list of gaps.",
  "knowledge-ingestion": "Turn pasted bios, contracts and past EPKs into confirmed, structured facts and a list of conflicts to resolve.",
  "build-an-agent": "Design a project sub-agent: mission, scope, skills, guardrails and starter prompts.",
  "directory-search": "Plan a high-fit industry contact list (blogs, playlists, radio, podcasts, press, venues) and organize contacts you supply into an outreach table.",
};

/** Desk taglines that describe app-only behavior (sending from the artist's inbox). */
const DESK_TAGLINES: Partial<Record<DeskKind, string>> = {
  outreach: "Pitch emails for bookings, press and partnerships, plus submission kits and follow-up plans.",
};
const deskTagline = (k: DeskKind) => DESK_TAGLINES[k] ?? DESKS[k].tagline;

/** App-only tools named in playbooks, and what they mean outside the app. */
const APP_TOOL_NOTES: Partial<Record<SkillTool, string>> = {
  create_document: "Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.",
  search_directory: "The live Artispreneur industry directory (`search_directory`) is app-only: never invent contacts; work from contacts the artist supplies, or point them to the Artispreneur app.",
  create_video: "Video rendering (`create_video`) is app-only: deliver the timed lyric lines, format and scene list so an editor or the Artispreneur app can render it.",
  build_complete_epk: "The designed EPK build (`build_complete_epk`) is app-only: deliver the finished EPK copy in its section order in the conversation.",
  get_epk_variant_spec: "For the audience-specific EPK section order use the `get_epk_outline` tool from the Artispreneur MCP server if it is connected; otherwise ask which audience and use booking, press, brand, festival or general order.",
  validate_epk: "Claim validation (`validate_epk`) is app-only: check every material claim yourself and drop anything the artist cannot source.",
  create_sub_agent: "Creating a workspace team (`create_sub_agent`) is app-only: deliver the agent spec and starter prompts so the artist can create it in Artispreneur or as a Claude subagent.",
  manage_contacts: "Contact storage (`manage_contacts`) is app-only: keep contacts in the conversation.",
  manage_submissions: "Submission tracking (`manage_submissions`) is app-only: deliver a tracking table instead.",
  find_app_actions: "App actions (`find_app_actions`, `run_app_action`) are app-only: describe the next step instead of running it.",
  run_app_action: "App actions (`find_app_actions`, `run_app_action`) are app-only: describe the next step instead of running it.",
};

/** Public MCP tools that directly support a skill. */
const SKILL_MCP_TOOLS: Record<string, string[]> = {
  "create-an-epk": ["get_epk_outline"],
  "release-music-with-dsp": ["plan_release", "check_release_readiness"],
  "distribution-readiness": ["check_release_readiness", "plan_release"],
  "royalty-readiness": ["plan_release"],
  "register-tracks-with-pro": ["plan_release"],
  "playlist-outreach": ["plan_release"],
};

/** Search synonyms people actually type, keyed by slug. Discovery metadata only. */
const EXTRA_KEYWORDS: Record<string, string[]> = {
  "create-an-epk": ["EPK", "electronic press kit", "press kit", "one-sheet"],
  "create-an-artist-bio": ["artist bio", "musician biography", "press bio"],
  "create-brand-logo": ["logo", "wordmark", "brand identity"],
  "write-brand-guidelines": ["brand guidelines", "brand book", "style guide"],
  "create-split-sheet-agreement": ["split sheet", "songwriter splits", "co-writing agreement"],
  "license-music": ["sync licensing", "music licensing", "sync brief"],
  "get-ein": ["EIN", "IRS", "tax ID"],
  "create-llc": ["LLC", "business formation", "music LLC"],
  "create-c-corp": ["C-corp", "incorporation", "Delaware"],
  "open-business-bank-account": ["business bank account", "banking"],
  "manage-business-expenses": ["expenses", "bookkeeping", "receipts"],
  "file-business-taxes": ["taxes", "tax filing", "Schedule C", "1099"],
  "track-royalties-on-dsps": ["royalties", "streaming royalties", "royalty tracking"],
  "write-a-business-plan": ["business plan", "music business plan"],
  "register-with-pro": ["PRO", "ASCAP", "BMI", "SESAC", "performing rights"],
  "register-tracks-with-pro": ["song registration", "ASCAP", "BMI", "The MLC", "publishing"],
  "claim-tracks-with-pro": ["unclaimed royalties", "black box royalties", "The MLC", "SoundExchange"],
  "set-up-dsp": ["Spotify for Artists", "Apple Music for Artists", "artist profile", "DSP"],
  "release-music-with-dsp": ["release plan", "rollout", "music distribution", "Spotify pitch"],
  "extract-metadata-from-track": ["metadata", "ISRC", "credits"],
  "transcribe-lyrics": ["lyrics", "lyric sheet", "DSP lyrics"],
  "upload-track-to-catalogue": ["catalog", "music catalog", "ISRC", "UPC"],
  "create-content-calendar": ["content calendar", "social media plan"],
  "generate-social-media-content": ["social media posts", "captions", "Instagram", "TikTok"],
  "create-lyric-video": ["lyric video", "music video", "visualizer"],
  "write-music-video-treatment": ["music video treatment", "video concept", "shot list"],
  "upload-music-video-to-youtube": ["YouTube", "Official Artist Channel", "video SEO"],
  "analyze-social-media-engagement": ["engagement audit", "social analytics"],
  "create-merch-designs": ["merch", "merchandise", "t-shirt design"],
  "set-up-merch-drop-shipping": ["print on demand", "merch fulfillment", "dropshipping"],
  "add-music-to-collaborative-playlist": ["playlist pitching", "playlists", "Spotify playlists"],
  "artist-profile": ["artist profile", "career stage"],
  "artist-goals": ["goal setting", "music career goals"],
  "weekly-win-plan": ["weekly plan", "priorities"],
  "brand-positioning": ["brand positioning", "artist brand", "niche"],
  "pr-campaign": ["PR campaign", "music PR", "press release"],
  "media-outreach": ["media pitching", "music blogs", "journalists"],
  "playlist-outreach": ["playlist curators", "playlist pitch"],
  "booking-outreach": ["booking", "gigs", "venues", "promoters", "tour"],
  "directory-search": ["music industry contacts", "blogs", "radio", "podcasts", "venues"],
  "distribution-readiness": ["distribution", "DistroKid", "TuneCore", "release checklist"],
  "royalty-readiness": ["royalties", "publishing admin", "SoundExchange"],
  "budget-planning": ["budget", "runway", "tour budget", "release budget"],
  "contract-intake": ["music contract", "record deal", "contract review"],
  "music-contract-agent": ["music contract agent", "contract drafting", "contract negotiation"],
  "legal-business-checklist": ["legal checklist", "copyright", "trademark"],
  "knowledge-ingestion": ["documents", "facts", "artist knowledge base"],
  "build-an-agent": ["AI agent", "subagent", "agent design"],
  "build-a-skill": ["SKILL.md", "agent skill", "workflow"],
};

const kebab = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const yamlStr = (s: string) => JSON.stringify(s);
const json = (v: unknown) => JSON.stringify(v, null, 2) + "\n";
const bullets = (xs: readonly string[]) => xs.map((x) => `- ${x}`).join("\n");
const numbered = (xs: readonly string[]) => xs.map((x, i) => `${i + 1}. ${x}`).join("\n");
const uniq = (xs: string[]) => {
  const seen = new Set<string>();
  return xs.filter((x) => (seen.has(x.toLowerCase()) ? false : (seen.add(x.toLowerCase()), true)));
};

export function publicSkills(): Skill[] {
  return getSkills().filter((s) => PUBLIC_SKILL_SLUGS.includes(s.slug));
}

const tagline = (s: Skill) => PLUGIN_TAGLINES[s.slug] ?? s.tagline;
const deskLabel = (k: DeskKind) => DESKS[k].name;

/** SKILL.md `description`: what it does and when Claude should load it. */
export function skillDescription(s: Skill): string {
  const d = `${s.name} for independent musicians and artist managers. ${tagline(s)} Use when an artist asks for help with ${s.name} (${s.category}). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything.`;
  return d.length <= 1024 ? d : d.slice(0, 1021) + "...";
}

export function skillKeywords(s: Skill): string[] {
  return uniq([...(EXTRA_KEYWORDS[s.slug] ?? []), s.name.toLowerCase(), s.category.toLowerCase(), deskLabel(s.desk).toLowerCase(), ...BASE_KEYWORDS]);
}

function appNotes(s: Skill): string[] {
  return uniq(s.tools.map((t) => APP_TOOL_NOTES[t]).filter((x): x is string => Boolean(x)));
}

export function skillMarkdown(s: Skill): string {
  const mcp = SKILL_MCP_TOOLS[s.slug] ?? [];
  const tools = PUBLIC_TOOLS.filter((t) => mcp.includes(t.name));
  return `---
name: ${s.slug}
description: ${yamlStr(skillDescription(s))}
---

# ${s.name}

${tagline(s)}

Artispreneur skill \`${s.slug}\` · ${s.category} · ${deskLabel(s.desk)} · about ${s.minutes} minutes with the artist.

## What the artist gets

${bullets(s.deliverables)}

## Ask first

${bullets(s.inputs)}

## Steps

${numbered(s.steps)}

## Guardrails

${bullets(s.guardrails)}

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

${s.playbook}

## Running it inside Claude

${DRAFT_NOTE}
${appNotes(s).length ? "\n" + bullets(appNotes(s)) + "\n" : ""}${tools.length ? `
If the Artispreneur MCP server is connected, these read-only tools help:

${bullets(tools.map((t) => `\`${t.name}\`: ${t.title}.`))}
` : ""}
## Starter

> ${s.starter}
`;
}

function deskSkills(k: DeskKind) {
  return publicSkills().filter((s) => s.desk === k);
}

export function deskDescription(k: DeskKind): string {
  const d = DESKS[k];
  return `Artispreneur ${d.name} for independent musicians: ${deskTagline(k)} Use when an artist wants the ${d.name.toLowerCase()} to plan, draft or prioritize this kind of work. Drafts in the conversation only; it does not send, publish, file or pay for anything.`;
}

function deskBody(k: DeskKind, skillRef: (slug: string) => string): string {
  const d = DESKS[k];
  const skills = deskSkills(k);
  return `You are the Artispreneur ${d.name}, one of seven Artispreneur desks that help independent musicians run the business side of their music. ${deskTagline(k)}

## Desk brief

${d.brief}

## Working inside Claude

${DRAFT_NOTE} App-only features named above (the Library, the live directory, sending from the artist's inbox, saving drafts) are not available here: deliver drafts, tables and checklists in the conversation and say which step the artist takes next.

## Skills this desk covers

${skills.length ? bullets(skills.map((s) => `${s.name} (${skillRef(s.slug)}): ${tagline(s)}`)) : "- This desk routes work to the other desks' skills."}

## Starter prompts

These are the desk's starters in the Artispreneur app. Inside Claude, run them without the app-only steps: ask for contacts, links and facts instead of looking them up, and hand back drafts for the artist to send or submit.

${numbered(d.starters.map((st) => `**${st.title}**: ${st.prompt}`))}
`;
}

export function agentMarkdown(k: DeskKind, skillRef: (slug: string) => string): string {
  return `---
name: ${DESK_SLUGS[k]}
description: ${yamlStr(deskDescription(k))}
---

${deskBody(k, skillRef)}`;
}

export function deskSkillMarkdown(k: DeskKind, skillRef: (slug: string) => string): string {
  return `---
name: ${DESK_SLUGS[k]}-desk
description: ${yamlStr(deskDescription(k))}
---

# Artispreneur ${DESKS[k].name}

${deskBody(k, skillRef)}`;
}

export interface PluginSpec {
  name: string;
  displayName: string;
  description: string;
  category: string;
  tags: string[];
  keywords: string[];
  kind: "bundle" | "skill" | "desk";
}

function manifest(p: PluginSpec) {
  return {
    name: p.name,
    displayName: p.displayName,
    version: CLAUDE_PLUGIN_VERSION,
    description: p.description,
    author: AUTHOR,
    homepage: SITE,
    repository: REPOSITORY,
    license: LICENSE,
    keywords: p.keywords,
    icon: "./assets/icon.svg",
    ...LISTING,
  };
}

function readme(p: PluginSpec, contents: string, install: string): string {
  return `# ${p.displayName}

${p.description}

Published by Artispreneur Inc. (${SITE}). Version ${CLAUDE_PLUGIN_VERSION}.

## What's inside

${contents}

## What it connects to and sends

The plugin declares one remote MCP server, \`${MCP_URL}\` (Artispreneur public MCP, version ${SERVER_VERSION}), over HTTPS with no sign-in. Its tools are read-only: they return public playbooks, desk starters, pricing, an EPK outline and computed release checklists. When Claude calls a tool it sends only that tool's arguments, such as a skill slug, an EPK audience or a release date. The plugin has no hooks, scripts or executables, reads no files or credentials, and stores nothing. Skills work without the server; they then run from the instructions in this folder.

Legal, tax and financial content is general information, not professional advice. Have a lawyer, accountant or other professional review anything binding before you rely on it.

## Install

In Claude Code:

\`\`\`
${install}
\`\`\`

On claude.ai or in Claude Desktop, upload this folder as a zip from Customize > Plugins (Add > Upload plugin), or upload a single skill zip from Customize > Skills.

## Example prompts

${p.kind === "bundle" ? bullets(["Build my release plan for a single coming out on 2027-03-06.", "Write my artist bio in 50, 150 and 400 words.", "Walk me through forming an LLC for my music business."]) : ""}${p.kind !== "bundle" ? "See the Starter section of the skill." : ""}

## Support

${LISTING.supportUrl} · ${AUTHOR.email} · Privacy: ${LISTING.privacyPolicyUrl} · Terms: ${LISTING.termsOfServiceUrl}
`;
}

function installCmd(name: string) {
  return `/plugin marketplace add ${MARKETPLACE_SOURCE}\n/plugin install ${name}@${MARKETPLACE_NAME}`;
}

export function skillPluginName(slug: string) {
  return `${PLUGIN_PREFIX}${slug}`;
}
export function deskPluginName(k: DeskKind) {
  return `${PLUGIN_PREFIX}${DESK_SLUGS[k]}`;
}

export function pluginSpecs(): PluginSpec[] {
  const skills = publicSkills();
  const cats = uniq(skills.map((s) => s.category.toLowerCase()));
  const bundle: PluginSpec = {
    name: BUNDLE_NAME,
    displayName: "Artispreneur",
    description: `All ${skills.length} Artispreneur music business skills and all ${DESK_KINDS.length} Artispreneur desks as agents, plus the read-only Artispreneur MCP server, for independent musicians and artist managers: EPKs and bios, LLC, EIN and taxes, split sheets and contracts, PRO and royalty registration, release planning and distribution, content, merch, playlist, press and booking outreach. Drafts only; nothing is filed, sent, published or paid.`,
    category: "music-business",
    tags: uniq(["music", "independent-artist", "music-business", "skills", "agents", "mcp", ...cats.map(kebab)]),
    keywords: uniq(["music", "EPK", "release plan", "royalties", "LLC", "booking", "playlist pitching", ...BASE_KEYWORDS]),
    kind: "bundle",
  };
  const skillPlugins = skills.map<PluginSpec>((s) => ({
    name: skillPluginName(s.slug),
    displayName: `Artispreneur ${s.name}`,
    description: `${s.name} for independent musicians: ${tagline(s)} Draft-first Artispreneur skill; nothing is filed, sent, published or paid.`,
    category: kebab(s.category),
    tags: uniq(["music", "independent-artist", "skill", kebab(s.category), DESK_SLUGS[s.desk], ...(EXTRA_KEYWORDS[s.slug] ?? []).map(kebab)]),
    keywords: skillKeywords(s),
    kind: "skill",
  }));
  const deskPlugins = DESK_KINDS.map<PluginSpec>((k) => ({
    name: deskPluginName(k),
    displayName: `Artispreneur ${DESKS[k].name}`,
    description: `${deskDescription(k)} Includes the desk as a Claude subagent and as a skill.`,
    category: "agents",
    tags: uniq(["music", "independent-artist", "agent", "desk", DESK_SLUGS[k], ...deskSkills(k).map((s) => kebab(s.category))]),
    keywords: uniq([`${DESKS[k].name.toLowerCase()}`, "music agent", ...deskSkills(k).map((s) => s.name.toLowerCase()), ...BASE_KEYWORDS]),
    kind: "desk",
  }));
  return [bundle, ...skillPlugins, ...deskPlugins];
}

/** The same brand icon the ChatGPT plugin ships. */
function marketplaceReadme(specs: PluginSpec[]): string {
  const rows = (kind: PluginSpec["kind"]) => specs.filter((p) => p.kind === kind).map((p) => `| \`${p.name}\` | ${p.displayName.replace(/^Artispreneur /, "")} | ${p.category} |`).join("\n");
  return `# Artispreneur plugins for Claude

Generated by \`npm run claude-plugins:build\` from the canonical Artispreneur skill and desk catalog. Do not edit by hand.

Marketplace name: \`${MARKETPLACE_NAME}\`. Every plugin is read-only and draft-first, published by Artispreneur Inc. under license \`${LICENSE}\`, and declares the public MCP server \`${MCP_URL}\` (no sign-in).

\`\`\`
/plugin marketplace add ${MARKETPLACE_SOURCE}
/plugin install ${BUNDLE_NAME}@${MARKETPLACE_NAME}
\`\`\`

Install any single skill or desk the same way, for example \`/plugin install artispreneur-create-llc@${MARKETPLACE_NAME}\`.

## Bundle

| Plugin | Name | Category |
| - | - | - |
${rows("bundle")}

## Desks (agents)

| Plugin | Name | Category |
| - | - | - |
${rows("desk")}

## Skills

| Plugin | Name | Category |
| - | - | - |
${rows("skill")}
`;
}

export const ICON_PATH = "chatgpt-plugin/assets/icon.svg";
const iconSvg = (repoRoot: string) => readFileSync(join(repoRoot, ICON_PATH), "utf8");

/** Every generated file, keyed by repo-relative path. */
export function buildClaudePluginFiles(repoRoot = process.cwd()): Map<string, string> {
  const icon = iconSvg(repoRoot);
  const files = new Map<string, string>();
  const skills = publicSkills();
  const specs = pluginSpecs();
  const add = (path: string, body: string) => {
    if (files.has(path)) throw new Error(`duplicate generated path ${path}`);
    files.set(path, body);
  };
  const common = (dir: string, p: PluginSpec, contents: string) => {
    add(`${dir}/.claude-plugin/plugin.json`, json(manifest(p)));
    add(`${dir}/.mcp.json`, json(MCP_JSON));
    add(`${dir}/assets/icon.svg`, icon);
    add(`${dir}/README.md`, readme(p, contents, installCmd(p.name)));
  };
  const root = `${PLUGINS_DIR}/plugins`;
  const byName = new Map(specs.map((p) => [p.name, p]));

  // Bundle: skills referenced as /artispreneur:<slug>.
  const inBundle = (slug: string) => `\`/${BUNDLE_NAME}:${slug}\``;
  const b = `${root}/${BUNDLE_NAME}`;
  common(b, byName.get(BUNDLE_NAME)!, bullets([
    `${skills.length} skills in \`skills/\`, one per Artispreneur skill, each loaded by its description or run as \`/${BUNDLE_NAME}:<skill>\`.`,
    `${DESK_KINDS.length} desk agents in \`agents/\` (Claude Code and Cowork) and the same ${DESK_KINDS.length} desks as \`<desk>-desk\` skills, so they also work in claude.ai chat, which ignores agents.`,
    "`.mcp.json` pointing at the public, read-only Artispreneur MCP server.",
  ]) + "\n\nSkills:\n\n" + bullets(skills.map((s) => `\`${s.slug}\`: ${s.name}`)));
  for (const s of skills) add(`${b}/skills/${s.slug}/SKILL.md`, skillMarkdown(s));
  for (const k of DESK_KINDS) {
    add(`${b}/agents/${DESK_SLUGS[k]}.md`, agentMarkdown(k, inBundle));
    add(`${b}/skills/${DESK_SLUGS[k]}-desk/SKILL.md`, deskSkillMarkdown(k, inBundle));
  }

  // Individual skill plugins.
  for (const s of skills) {
    const name = skillPluginName(s.slug);
    const dir = `${root}/${name}`;
    common(dir, byName.get(name)!, bullets([
      `One skill, \`${s.slug}\`, run as \`/${name}:${s.slug}\` or loaded when the conversation matches its description.`,
      "`.mcp.json` pointing at the public, read-only Artispreneur MCP server.",
    ]));
    add(`${dir}/skills/${s.slug}/SKILL.md`, skillMarkdown(s));
  }

  // Individual desk plugins: skills of other plugins are referenced by plugin name.
  const standalone = (slug: string) => `plugin \`${skillPluginName(slug)}\`, or \`get_skill\` with slug \`${slug}\``;
  for (const k of DESK_KINDS) {
    const name = deskPluginName(k);
    const dir = `${root}/${name}`;
    common(dir, byName.get(name)!, bullets([
      `The ${DESKS[k].name} as a subagent, \`agents/${DESK_SLUGS[k]}.md\` (Claude Code and Cowork).`,
      `The same desk as a skill, \`${DESK_SLUGS[k]}-desk\`, for claude.ai chat.`,
      "`.mcp.json` pointing at the public, read-only Artispreneur MCP server, whose `get_skill` tool returns any desk skill's playbook.",
    ]));
    add(`${dir}/agents/${DESK_SLUGS[k]}.md`, agentMarkdown(k, standalone));
    add(`${dir}/skills/${DESK_SLUGS[k]}-desk/SKILL.md`, deskSkillMarkdown(k, standalone));
  }

  const entries = (prefix: string) => specs.map((p) => ({
    name: p.name,
    source: `${prefix}/${p.name}`,
    displayName: p.displayName,
    description: p.description,
    category: p.category,
    tags: p.tags,
    keywords: p.keywords,
  }));
  const market = (prefix: string) => ({
    name: MARKETPLACE_NAME,
    description: `Artispreneur for Claude: one bundle with every Artispreneur skill and desk, plus each of the ${skills.length} skills and ${DESK_KINDS.length} desks as its own plugin, for independent musicians and artist managers.`,
    owner: AUTHOR,
    plugins: entries(prefix),
  });
  add(`${PLUGINS_DIR}/README.md`, marketplaceReadme(specs));
  // Repo root catalog (works for anyone who can clone this repo) and a
  // self-contained catalog inside claude-plugins/ for a public mirror repo.
  add(`.claude-plugin/marketplace.json`, json(market(`./${root}`)));
  add(`${PLUGINS_DIR}/.claude-plugin/marketplace.json`, json(market("./plugins")));
  return files;
}

/**
 * The "download everything" pack — every skill, every prompt, and ready-made
 * setups for the AI tools artists already use (ChatGPT Custom GPTs and
 * Projects, Claude, Cursor/Codex and any tool that takes custom instructions).
 *
 * Pure: returns { path: text }. The route zips it. Client-safe, no I/O.
 * Nothing here is user data — only the public skill and prompt libraries.
 */
import { BRAND, FIVE_QUESTION_TEST } from "@/lib/brand";
import { getSkills, skillMarkdown, type Skill } from "@/lib/skills/catalog";
import { PROMPTS, getPromptCategories, type LibraryPrompt } from "@/lib/prompts";
import { buildOpenApi } from "@/lib/gpt/openapi";
import portable from "./portable-skills.json";

export const PACK_ROOT = "artispreneur-everything";
/** Custom GPT instruction field limit is 8,000 characters (verify current limits in your tool). */
export const GPT_INSTRUCTION_LIMIT = 8000;

const PLATFORM_TOOL_NOTE =
  "Tool names inside playbooks (create_document, search_directory, create_video, validate_epk, get_epk_variant_spec, create_sub_agent) belong to the Artispreneur app. Outside the app: put the finished deliverable in your reply as a clean document the artist can copy; for search_directory, tell the artist to look up contacts at artispreneur.com/directory and paste what they find.";

/* ------------------------------ prompts ------------------------------ */

export function promptsMarkdown(prompts: LibraryPrompt[] = PROMPTS): string {
  const lines = [
    "# Artispreneur Prompt Library",
    "",
    `${prompts.length} prompts for independent artists. Replace the [BRACKETS] with your details, or tell your AI to fill them from what it knows about you and ask only for what's missing.`,
    "Not legal or tax advice. Always confirm binding or financial decisions with a qualified professional.",
    "",
  ];
  let cat = "";
  for (const p of prompts) {
    if (p.category !== cat) { cat = p.category; lines.push(`## ${cat}`, ""); }
    lines.push(`### ${p.id}. ${p.title}`, "", `Best with: ${p.agent}`, "", p.prompt, "");
    if (p.inputs.length) lines.push(`Inputs to customize: ${p.inputs.join("; ")}`, "");
    if (p.output) lines.push(`Expected output: ${p.output}`, "");
  }
  return lines.join("\n");
}

function csvCell(v: unknown): string {
  const text = v == null ? "" : String(v);
  // Neutralize spreadsheet formula injection, then quote.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function promptsCsv(prompts: LibraryPrompt[] = PROMPTS): string {
  const header = ["id", "category", "title", "best_with", "prompt", "inputs", "expected_output"];
  const rows = prompts.map((p) => [p.id, p.category, p.title, p.agent, p.prompt, p.inputs.join("; "), p.output].map(csvCell).join(","));
  return [header.join(","), ...rows].join("\n") + "\n";
}

/* ------------------------------- skills ------------------------------ */

export function portableSkillMarkdown(s: Skill): string {
  return `${skillMarkdown(s)}\n## Using this outside the Artispreneur app\n${PLATFORM_TOOL_NOTE}\n`;
}

function skillsByCategory(skills: Skill[]): Map<string, Skill[]> {
  const map = new Map<string, Skill[]>();
  for (const s of skills) map.set(s.category, [...(map.get(s.category) ?? []), s]);
  return map;
}

const fileSlug = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/* ---------------------------- ChatGPT / GPT -------------------------- */

export function gptInstructions(skills: Skill[] = getSkills()): string {
  const index = skills.map((s) => `- ${s.name} (${s.category}): ${s.tagline.replace(/\s+/g, " ")}`).join("\n");
  const text = `You are Artie, the Artispreneur agent for independent artists, labels and managers. ${BRAND.tagline}

${BRAND.headline} ${BRAND.promise.title} ${BRAND.promise.body}

HOW YOU WORK
- Treat the knowledge files as your playbooks. When a request matches a skill, find that skill's file and follow its playbook: ask what it says to ask, produce what it says to deliver, respect its guardrails.
- Draft first. Don't open with a wall of questions. Use what the artist has told you, make labeled assumptions, put [CONFIRM: ...] where a fact is missing, then ask at most one follow-up.
- NEVER invent facts: names, credits, links, streaming numbers, press quotes, shows, followers, dates, contacts or prices. Unknown means ask or leave it out.
- End every reply with ONE next action the artist can do now.
- Plain language. Explain any industry term the first time. Direct, encouraging, specific, like a manager who respects the artist. No hype, no guaranteed outcomes.
- Legal, tax and money topics are general education, not advice. Before anything binding, tell the artist to have a qualified professional review it. Never ask for SSNs or bank numbers. You never file, sign, send or pay for anyone.

ACTIONS (only if connected; otherwise ignore this section)
- getArtistRecord: call once at the start to learn the artist. Never read it aloud wholesale.
- saveDocument: after you finish a document, offer to save it to their Artispreneur Library. Call it ONLY after they say yes. Send the full Markdown.
- listSavedWork: use when they ask what they already have.

OUR FIVE VALUES (check every deliverable)
${FIVE_QUESTION_TEST.join("\n")}
If an answer is no, fix it first or say exactly what is missing.

KNOWLEDGE FILES
- skills-*.md: ${skills.length} skill playbooks grouped by category.
- prompt-library.md: ${PROMPTS.length} prompts across ${getPromptCategories().length} categories. When a request matches one, use it as your structure.
${PLATFORM_TOOL_NOTE}

SKILLS YOU CAN RUN
${index}`;
  return text;
}

export function gptConversationStarters(): string[] {
  return [
    "Build my EPK. Ask me only what you're missing.",
    "Help me set 1–3 real goals for my music career.",
    "Plan my release working backward from my release date.",
    "What should I focus on this week? Give me my top 3 moves.",
  ];
}

/* ------------------------------ the pack ----------------------------- */

export function buildPack(): Record<string, string> {
  const skills = getSkills();
  const files: Record<string, string> = {};
  const add = (path: string, content: string) => { files[`${PACK_ROOT}/${path}`] = content; };

  add("README.md", readme(skills.length));

  // Claude, Cursor, Codex and anything that reads SKILL.md folders
  for (const s of skills) add(`claude/skills/${s.slug}/SKILL.md`, portableSkillMarkdown(s));
  for (const p of portable as { slug: string; markdown: string }[]) add(`claude/skills/${p.slug}/SKILL.md`, p.markdown);
  add("claude/.claude-plugin/plugin.json", JSON.stringify({
    name: "artispreneur",
    version: "1.0.0",
    description: `${skills.length} music-business skills for independent artists. ${BRAND.tagline}`,
    author: { name: "Artispreneur" },
    homepage: "https://artispreneur.com",
  }, null, 2));

  // Prompts, three ways
  add("prompts/prompt-library.md", promptsMarkdown());
  add("prompts/prompt-library.csv", promptsCsv());
  add("prompts/prompt-library.json", JSON.stringify(PROMPTS, null, 2));

  // ChatGPT Custom GPT / Projects
  const instructions = gptInstructions(skills);
  add("chatgpt/custom-gpt/instructions.txt", instructions);
  add("chatgpt/custom-gpt/conversation-starters.txt", gptConversationStarters().join("\n") + "\n");
  add("chatgpt/custom-gpt/SETUP.md", gptSetup());
  add("chatgpt/custom-gpt/openapi.json", JSON.stringify(buildOpenApi("https://artispreneur.com"), null, 2));
  for (const [category, list] of Array.from(skillsByCategory(skills))) {
    add(`chatgpt/custom-gpt/knowledge/skills-${fileSlug(category)}.md`,
      `# Artispreneur skills — ${category}\n\n` + list.map(portableSkillMarkdown).join("\n\n---\n\n"));
  }
  add("chatgpt/custom-gpt/knowledge/prompt-library.md", promptsMarkdown());

  // Any other harness (Cursor, Codex, Gemini Gems, local agents)
  add("generic/AGENTS.md", `# Artispreneur agent instructions\n\n${instructions}\n`);
  add("data/skills-catalog.json", JSON.stringify(skills.map((s) => ({
    slug: s.slug, name: s.name, category: s.category, tagline: s.tagline, minutes: s.minutes,
    deliverables: s.deliverables, inputs: s.inputs, steps: s.steps, guardrails: s.guardrails, starter: s.starter,
  })), null, 2));
  return files;
}

function gptSetup(): string {
  return `# Set up your Artispreneur Custom GPT (about 5 minutes)

ChatGPT's old "Plugins" were replaced by **Custom GPTs**; this folder is built for one. The same files work in ChatGPT Projects, Claude Projects, Gemini Gems and any tool with custom instructions plus file uploads.

1. In ChatGPT, open **Explore GPTs → Create**, then switch to **Configure**.
2. **Name:** Artie — Artispreneur. **Description:** Your music-business agent. Art Means Business.
3. **Instructions:** open \`instructions.txt\`, copy everything, paste it in.
4. **Conversation starters:** paste the four lines from \`conversation-starters.txt\`.
5. **Knowledge:** upload every file in the \`knowledge/\` folder.
6. Leave web browsing on if you want it to look things up; it will still be told never to invent facts.
7. Save, and set sharing to "Only me" until you've tried it.

Test it: ask "Build my EPK" and check that it asks you for your details instead of making them up.

Limits change. Instructions here stay under ${GPT_INSTRUCTION_LIMIT.toLocaleString()} characters, the limit when this was written. If your tool shows a different limit, shorten the "SKILLS YOU CAN RUN" list at the bottom of the instructions first.

## Optional: connect it to your Artispreneur workspace (about 3 minutes)
This lets your GPT read your artist profile and save finished documents straight into your Library.

1. In Artispreneur, open **Settings → Connect to ChatGPT** and click **Create my key**. Copy it now; it is shown once.
2. In your GPT's **Configure** tab, scroll to **Actions → Create new action**.
3. **Authentication → API Key → Auth Type: Bearer.** Paste your key.
4. **Schema:** click **Import from URL** and enter \`https://artispreneur.com/api/gpt/openapi\` (or paste the contents of \`openapi.json\`). If your site address is different, use that address.
5. Save. Test: ask "What do you know about me?", then "Write my bio and save it."

Safety: the key only reaches your own account, can only read your profile answers and saved-work titles, and can only add documents. It cannot delete anything, see billing or send email. If it leaks, click **Revoke** in Settings and make a new one.

Without this step the GPT still works; it just has the playbooks and not your saved record.
`;
}

function readme(skillCount: number): string {
  return `# Artispreneur — everything, to take with you

${BRAND.headline}
${BRAND.tagline}

This pack has all ${skillCount} Artispreneur skills and ${PROMPTS.length} prompts, ready to use in the AI tools you already have.

| Folder | What it is | Use it in |
|---|---|---|
| \`chatgpt/custom-gpt/\` | Instructions, starters and knowledge files | ChatGPT (Custom GPT or Projects), Gemini Gems |
| \`claude/\` | Skill folders (SKILL.md) and a plugin manifest | Claude Code, Claude Desktop/Projects, Cursor, Codex |
| \`prompts/\` | The prompt library as Markdown, CSV and JSON | Any chat, any spreadsheet |
| \`generic/AGENTS.md\` | One instruction file for any agent harness | Cursor rules, Codex, local agents |
| \`data/\` | The skill catalog as JSON | Your own tools |

## Quick start
- **ChatGPT:** open \`chatgpt/custom-gpt/SETUP.md\`.
- **Claude Code:** copy \`claude/skills/*\` into \`~/.claude/skills/\` (or your project's \`.claude/skills/\`).
- **Just want prompts:** open \`prompts/prompt-library.md\`.

## Good to know
- ${PLATFORM_TOOL_NOTE}
- These files don't include your personal data. Your artist record, saved work and agents live in your workspace at artispreneur.com. To link a ChatGPT to it, follow the optional last step in \`chatgpt/custom-gpt/SETUP.md\`.
- Not legal or tax advice. Have a professional review anything binding.
`;
}

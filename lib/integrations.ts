/**
 * Where Artispreneur's public MCP server can be used, with honest status labels.
 *
 * Status rules (Patrick's product bar: no invented facts):
 * - "live": publicly listed or usable today, verified.
 * - "works-today": not a directory listing, but anyone can connect by URL now.
 * - "in-review": submitted to a directory and waiting on the platform. Never
 *   call these "available" or "listed" until the platform approves them.
 * Update a status only when the platform itself shows the change.
 */

export const PUBLIC_MCP_URL = "https://www.artispreneur.com/mcp";
export const CLAUDE_DIRECTORY_URL = "https://claude.ai/directory/connectors/artispreneur";
export const CHATGPT_PLUGIN_URL = "https://chatgpt.com/plugins/plugin_asdk_app_6af347c0b5ec8191a793d2913df25f20?open_in_app";
export const CLAUDE_CODE_COMMAND = `claude mcp add --transport http artispreneur ${PUBLIC_MCP_URL}`;
export const MCP_DEMO_VIDEO_URL = "https://youtu.be/c_U80w_zJi4";
export const PUBLIC_MCP_VERSION = "1.2.1";

export type IntegrationStatus = "live" | "works-today" | "in-review";

export interface Integration {
  id: string;
  name: string;
  status: IntegrationStatus;
  /** Short status label shown on the chip. */
  statusLabel: string;
  body: string;
  href?: string;
  hrefLabel?: string;
}

export const INTEGRATIONS: Integration[] = [
  {
    id: "claude",
    name: "Claude",
    status: "live",
    statusLabel: "Now in Claude",
    body: "Find Artispreneur in Claude’s connector directory, or add it as a custom connector with the URL. Free, no sign-in.",
    href: CLAUDE_DIRECTORY_URL,
    hrefLabel: "Find it in Claude",
  },
  {
    id: "any-mcp",
    name: "Claude Code, Cursor, Codex & any MCP client",
    status: "works-today",
    statusLabel: "Works today",
    body: "Paste the public server URL into any app that supports remote MCP servers. No account needed.",
    href: "/developers",
    hrefLabel: "Setup steps",
  },
  {
    id: "chatgpt",
    name: "ChatGPT",
    status: "live",
    statusLabel: "Now in ChatGPT",
    body: "Find Artispreneur in the ChatGPT plugin directory and add it. Free, no Artispreneur account needed.",
    href: CHATGPT_PLUGIN_URL,
    hrefLabel: "Add it in ChatGPT",
  },
  {
    id: "grok-bot-cursor",
    name: "Grok Bot & Cursor marketplace",
    status: "in-review",
    statusLabel: "Coming soon",
    body: "Submitted to the Grok Bot and Cursor marketplace and in review.",
  },
];

/** The ten read-only tools on the public server, in plain words. */
export const PUBLIC_MCP_TOOLS: { name: string; plain: string }[] = [
  { name: "royalty_projection_calculator", plain: "Models four royalty streams from your own rates, eligible uses, shares and growth assumptions" },
  { name: "plan_release", plain: "A dated release checklist counted back from your release date" },
  { name: "check_release_readiness", plain: "A quick check of what’s missing before you release" },
  { name: "find_skills", plain: "Finds the right Artispreneur playbook for what you need" },
  { name: "get_skill", plain: "The steps, inputs and guardrails for one playbook" },
  { name: "list_skills", plain: "Every public playbook, by agent" },
  { name: "get_epk_outline", plain: "The press kit structure for a specific audience" },
  { name: "list_desks", plain: "Your seven-agent AI team and their starter prompts" },
  { name: "get_desk_prompt", plain: "One starter prompt to draft with in your chat" },
  { name: "get_pricing", plain: "Current Artispreneur plans and prices" },
];

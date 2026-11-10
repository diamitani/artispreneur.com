/**
 * The MCP door. A fresh server is built for every request (stateless MCP,
 * spec 2026-07-28), so this runs on a plain Worker with no session storage.
 *
 * Every tool is read-only except `report_issue`, which only files a report
 * for a person to review. Tool descriptions are what the model reads to
 * decide when to call a tool, so they say plainly what each one returns.
 */
import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { SpineStore } from "./store";
import {
  findContacts,
  findEvents,
  findOpportunities,
  findVenues,
  getSkill,
  listSkills,
  reportIssue,
  schemas,
  searchAll,
} from "./tools";

export const SERVER_INFO = { name: "artispreneur", version: "0.1.0" } as const;

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, openWorldHint: false } as const;

function ok(value: Record<string, unknown>) {
  return { content: [{ type: "text" as const, text: JSON.stringify(value) }], structuredContent: value };
}
function fail(message: string) {
  return { content: [{ type: "text" as const, text: JSON.stringify({ error: message }) }], isError: true };
}
async function guard(fn: () => Promise<Record<string, unknown>> | Record<string, unknown>) {
  try {
    return ok(await fn());
  } catch (err) {
    return fail(err instanceof Error ? err.message : "tool_failed");
  }
}

export const RECORD_NOTE =
  "Every result carries source, license, verification and a 0-1 confidence. Only state facts that appear in the results; cite the source. Contact emails and phones are never included.";

export function createMcpServer(store: SpineStore) {
  const server = new McpServer(SERVER_INFO, {
    instructions:
      "Artispreneur: verified music-industry data (venues, industry contacts, events, opportunities) and artist business skills. " +
      RECORD_NOTE +
      " Skills are instructions the assistant runs in this conversation using only the artist's facts.",
  });

  server.registerTool(
    "search_music_industry",
    {
      title: "Search the music industry",
      description: "One search across venues, industry contacts (press, radio, curators, labels), events and open opportunities. Use first when the artist's request spans types. " + RECORD_NOTE,
      inputSchema: schemas.search,
      annotations: { title: "Search the music industry", ...READ_ONLY },
    },
    (args) => guard(() => searchAll(store, args)),
  );

  server.registerTool(
    "find_venues",
    {
      title: "Find venues",
      description: "Live music venues by city, state, genre or keyword. 20 per page; use offset for more. " + RECORD_NOTE,
      inputSchema: schemas.venues,
      annotations: { title: "Find venues", ...READ_ONLY },
    },
    (args) => guard(() => findVenues(store, args)),
  );

  server.registerTool(
    "find_contacts",
    {
      title: "Find industry contacts",
      description: "Press, radio, playlist curators, studios, labels and publishers by category, city, state, genre or keyword. Public fields only (name, organization category, city, website). " + RECORD_NOTE,
      inputSchema: schemas.contacts,
      annotations: { title: "Find industry contacts", ...READ_ONLY },
    },
    (args) => guard(() => findContacts(store, args)),
  );

  server.registerTool(
    "find_events",
    {
      title: "Find events",
      description: "Upcoming shows, festivals and showcases by city and date range (YYYY-MM-DD). Says so plainly when no events are loaded yet. " + RECORD_NOTE,
      inputSchema: schemas.events,
      annotations: { title: "Find events", ...READ_ONLY },
    },
    (args) => guard(() => findEvents(store, args)),
  );

  server.registerTool(
    "find_opportunities",
    {
      title: "Find open opportunities",
      description: "Open calls (grants, showcases, festivals, sync briefs, residencies, jobs) that have not passed their deadline. Says so plainly when none are loaded yet. " + RECORD_NOTE,
      inputSchema: schemas.opportunities,
      annotations: { title: "Find open opportunities", ...READ_ONLY },
    },
    (args) => guard(() => findOpportunities(store, args)),
  );

  server.registerTool(
    "list_skills",
    {
      title: "List artist skills",
      description: "The public Artispreneur skill catalog (EPK, bio, PRO registration, split sheets, release planning ...), optionally filtered by desk.",
      inputSchema: schemas.listSkills,
      annotations: { title: "List artist skills", ...READ_ONLY },
    },
    (args) => guard(() => listSkills(args) as Record<string, unknown>),
  );

  server.registerTool(
    "get_skill",
    {
      title: "Get a skill",
      description: "A skill's full instructions (inputs, steps, playbook, guardrails, starter prompt) so you can run it in this conversation with only the artist's own facts.",
      inputSchema: schemas.getSkill,
      annotations: { title: "Get a skill", ...READ_ONLY },
    },
    (args) => guard(() => getSkill(args)),
  );

  server.registerTool(
    "report_issue",
    {
      title: "Report wrong data or a bad output",
      description: "File a report when a record is wrong, a contact asks to be removed (kind: opt_out), or a skill output was bad. A person reviews every report. Never include private information the user did not ask you to send.",
      inputSchema: schemas.reportIssue,
      annotations: { title: "Report wrong data or a bad output", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    (args) => guard(() => reportIssue(store, args, "mcp")),
  );

  // One prompt per public skill would bloat tools/list; expose a single
  // parameterized prompt that loads any skill's starter.
  server.registerPrompt(
    "run_skill",
    {
      title: "Run an Artispreneur skill",
      description: "Start a skill (e.g. create-an-artist-bio) using only facts the artist provides.",
      argsSchema: z.object({ slug: z.string().regex(/^[a-z0-9-]+$/) }),
    },
    ({ slug }) => {
      const skill = getSkill({ slug });
      const starter = (skill as { starter?: string }).starter;
      return {
        messages: [
          {
            role: "user" as const,
            content: {
              type: "text" as const,
              text: skill.found && starter
                ? `${starter}\n\nUse the Artispreneur "${slug}" skill (call get_skill first). Use only facts I give you and mark anything missing as [CONFIRM].`
                : `The skill "${slug}" was not found. Call list_skills to see what is available.`,
            },
          },
        ],
      };
    },
  );

  return server;
}

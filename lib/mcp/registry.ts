/**
 * Unified MCP Gateway & Tool Protocol Registry for Artispreneur
 *
 * Exposes standardized Model Context Protocol (MCP) server endpoints and tool definitions
 * for Anthropic, OpenAI, Cursor, Claude Code, and LangChain environments.
 */

import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: {
    type: "object";
    properties: Record<string, unknown>;
    required?: string[];
  };
}

export interface McpServerManifest {
  name: string;
  version: string;
  description: string;
  tools: McpToolDefinition[];
}

export const ARTISPRENEUR_MCP_TOOLS: McpToolDefinition[] = [
  {
    name: "search_directory",
    description: `Search ${DIRECTORY_TOTAL_LABEL} verified music industry venues, press contacts, playlist curators, and record labels.`,
    inputSchema: {
      type: "object",
      properties: {
        category: { type: "string", description: "Category: venues, press, playlists, radio, labels" },
        query: { type: "string", description: "Search query by name, genre, city, or territory" },
        limit: { type: "number", description: "Maximum results to return (default: 10)" },
      },
      required: ["category"],
    },
  },
  {
    name: "lookup_music_catalog",
    description: "Look up master recordings, ISRC codes, composition splits, and DDEX metadata from the artist's audio vault.",
    inputSchema: {
      type: "object",
      properties: {
        trackTitle: { type: "string", description: "Title of the song or recording" },
        isrc: { type: "string", description: "Optional ISRC identifier" },
      },
    },
  },
  {
    name: "create_contract_document",
    description: "Generate a legally vetted music contract (split sheets, sync licenses, producer agreements, NDAs) with 100% balance validation.",
    inputSchema: {
      type: "object",
      properties: {
        contractSlug: { type: "string", description: "Contract template slug (e.g. split-sheet-agreement, master-sync-license)" },
        variables: { type: "object", description: "Key-value map of contract parties, terms, and shares" },
      },
      required: ["contractSlug", "variables"],
    },
  },
  {
    name: "query_artist_record_crm",
    description: "Retrieve comprehensive artist CRM facts: genre, career stage, active milestones, release schedule, and verified team members.",
    inputSchema: {
      type: "object",
      properties: {
        focusArea: { type: "string", description: "Optional filter: profile, goals, assets, catalog" },
      },
    },
  },
];

export const ARTISPRENEUR_MCP_MANIFEST: McpServerManifest = {
  name: "artispreneur-mcp-gateway",
  version: "2.0.0",
  description: "Artispreneur OS Model Context Protocol Server for Music Business Automation",
  tools: ARTISPRENEUR_MCP_TOOLS,
};

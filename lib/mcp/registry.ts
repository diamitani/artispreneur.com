/**
 * Legacy JSON tool gateway at /api/mcp (app/api/mcp/route.ts).
 *
 * This is NOT the MCP server. The live Model Context Protocol server is
 * /mcp (lib/mcp/unified.ts) with /mcp/account as its sign-in-gated alias;
 * new integrations should use those. This gateway stays for existing
 * LangChain-style callers and lists exactly the tools its route implements.
 * Descriptions must match what the route actually returns.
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
    description: `Search the ${DIRECTORY_TOTAL_LABEL}-listing imported music industry directory (venues, press, playlist curators, radio, labels). Most listings are unverified imports: confirm identity on the listing's own site before outreach. Contact fields need a signed-in session.`,
    inputSchema: {
      type: "object",
      properties: {
        category: { type: "string", description: "Category: venues, press, playlists, radio, labels" },
        query: { type: "string", description: "Search query by name, genre, city, or territory" },
        limit: { type: "number", description: "Maximum results to return (default: 10, max 50)" },
      },
      required: ["category"],
    },
  },
  {
    name: "lookup_music_catalog",
    description: "Look up the signed-in artist's own catalog tracks by title or ISRC: title, ISRC, status, genre, key, BPM and duration. Requires a signed-in session.",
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
    description: "Fill a contract template (split sheet, sync license, producer agreement, NDA) with the supplied parties and terms. Returns a draft for review by the artist and a qualified professional; it is not legal advice and nothing is signed or sent.",
    inputSchema: {
      type: "object",
      properties: {
        contractSlug: { type: "string", description: "Contract template slug (e.g. split-sheet-agreement, master-sync-license)" },
        variables: { type: "object", description: "Key-value map of contract parties, terms, and shares" },
      },
      required: ["contractSlug", "variables"],
    },
  },
];

export const ARTISPRENEUR_MCP_MANIFEST: McpServerManifest = {
  name: "artispreneur-tool-gateway",
  version: "2.1.0",
  description: "Artispreneur legacy JSON tool gateway. For the Model Context Protocol server use https://www.artispreneur.com/mcp.",
  tools: ARTISPRENEUR_MCP_TOOLS,
};

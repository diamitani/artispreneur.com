/**
 * ROSTR MCP & OAuth Integration Engine
 * 
 * Standardizes Model Context Protocol (MCP) server integration, OAuth onboarding,
 * and dynamic Vercel AI SDK tool generation.
 */

import { z } from "zod";
import { tool } from "ai";

export interface McpServerDef {
  id: string;
  name: string;
  description: string;
  transport: "stdio" | "sse" | "composio";
  command?: string;
  args?: string[];
  url?: string;
  env?: Record<string, string>;
  authConfigId?: string;
  requiresOAuth: boolean;
}

export const POPULAR_MCP_SERVERS: McpServerDef[] = [
  {
    id: "gmail",
    name: "Gmail (Composio)",
    description: "Read, draft, and organize inbox emails and booking inquiries.",
    transport: "composio",
    requiresOAuth: true,
  },
  {
    id: "google-drive",
    name: "Google Drive (Composio)",
    description: "Manage files, folders, contracts, and audio stems.",
    transport: "composio",
    requiresOAuth: true,
  },
  {
    id: "google-calendar",
    name: "Google Calendar (Composio)",
    description: "Coordinate tour dates, studio sessions, and deadlines.",
    transport: "composio",
    requiresOAuth: true,
  },
  {
    id: "github",
    name: "GitHub MCP",
    description: "Manage repositories, pull requests, issues, and code reviews.",
    transport: "stdio",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-github"],
    env: { GITHUB_PERSONAL_ACCESS_TOKEN: "${GITHUB_TOKEN}" },
    requiresOAuth: true,
  },
  {
    id: "postgres",
    name: "PostgreSQL MCP",
    description: "Query databases, inspect schemas, and verify state.",
    transport: "stdio",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-postgres", "${DATABASE_URL}"],
    requiresOAuth: false,
  },
  {
    id: "filesystem",
    name: "Filesystem MCP",
    description: "Secure, sandboxed access to local files and workspace directories.",
    transport: "stdio",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-filesystem", "./projects"],
    requiresOAuth: false,
  },
];

/**
 * Generate standard MCP config files for Claude Desktop, Cursor, or Antigravity.
 */
export function generateMcpConfigJson(servers: McpServerDef[]): string {
  const mcpServers: Record<string, unknown> = {};

  for (const s of servers) {
    if (s.transport === "stdio") {
      mcpServers[s.id] = {
        command: s.command,
        args: s.args,
        env: s.env || {},
      };
    } else if (s.transport === "sse") {
      mcpServers[s.id] = {
        url: s.url,
      };
    } else if (s.transport === "composio") {
      mcpServers[s.id] = {
        type: "composio",
        toolkit: s.id,
        note: "Managed via Composio OAuth integration link",
      };
    }
  }

  return JSON.stringify({ mcpServers }, null, 2);
}

/**
 * Dynamic Tool Adapter: Converts an MCP-style tool spec into a Vercel AI SDK tool.
 */
export function createVercelToolFromMcp(params: {
  name: string;
  description: string;
  schema: z.ZodObject<any>;
  handler: (args: any) => Promise<unknown>;
}) {
  return tool({
    description: params.description,
    inputSchema: params.schema,
    execute: async (args) => {
      try {
        const result = await params.handler(args);
        return { status: "success", data: result };
      } catch (err) {
        return {
          status: "error",
          error: err instanceof Error ? err.message : String(err),
        };
      }
    },
  });
}

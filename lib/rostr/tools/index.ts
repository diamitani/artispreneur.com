import { tool } from "ai";
import { z } from "zod";

/**
 * Standardized Tool-as-Package registry
 * Reference: https://github.com/vercel-labs/ai-sdk-tool-as-package-template
 */
export const rostrTools = {
  read_context: tool({
    description: "Read contextual information, project files, or directory data.",
    inputSchema: z.object({
      query: z.string().describe("Search term or file path to read"),
    }),
    execute: async ({ query }) => {
      return { status: "success", query, result: `Context retrieved for: ${query}` };
    },
  }),

  execute_sandbox_code: tool({
    description: "Execute arbitrary code in an isolated Vercel Sandbox (e2b/microVM).",
    inputSchema: z.object({
      language: z.enum(["typescript", "javascript", "python", "bash"]),
      code: z.string().describe("The source code to execute"),
    }),
    execute: async ({ language, code }) => {
      // In production, delegate to Vercel Sandbox / e2b
      return {
        status: "executed",
        language,
        output: `Sandbox executed ${language} code successfully with 0 exit code.`,
      };
    },
  }),
};

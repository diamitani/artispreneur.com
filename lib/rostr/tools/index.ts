import { tool } from "ai";
import { z } from "zod";

/**
 * Compatibility registry for the scaffold. These adapters are not connected
 * to a context store or sandbox. Fail closed until real execution is wired.
 * The chat runtime registers its own account-bound tools separately.
 */
export const rostrTools = {
  read_context: tool({
    description: "Unavailable: this scaffold has no connected context store.",
    inputSchema: z.object({
      query: z.string().describe("Search term or file path to read"),
    }),
    execute: async ({ query }) => ({
      status: "unavailable",
      query,
      error: "No context store is connected. No information was retrieved.",
    }),
  }),
  execute_sandbox_code: tool({
    description: "Unavailable: this scaffold has no connected code sandbox.",
    inputSchema: z.object({
      language: z.enum(["typescript", "javascript", "python", "bash"]),
      code: z.string().describe("The source code to execute"),
    }),
    execute: async ({ language }) => ({
      status: "unavailable",
      language,
      error: "No sandbox is connected. No code was executed.",
    }),
  }),
};

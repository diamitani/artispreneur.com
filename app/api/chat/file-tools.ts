/**
 * create_file: genuine DOCX / XLSX / PPTX / PDF files from the agent's work
 * (Agent Standard §3.4), stored privately with an owner-checked download link.
 */
import { tool } from "ai";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { tierAtLeast, type Tier } from "@/lib/tiers";
import { RenderInputError, renderFile, type FileFormat, type SheetInput } from "@/lib/files/render";
import { storeAgentFile, type FileSource, type StoredFile } from "@/lib/files/store";

export const CREATE_FILE_TOOL_NAME = "create_file";
export const SANDBOX_COMPILER_TOOL_NAME = "compile_sandbox_deliverable";

export interface FileToolContext {
  sb: SupabaseClient | null;
  userId: string;
  tier: Tier;
  deskId?: string | null;
}

/** DOCX / XLSX / PPTX / real-PDF exports are a paid-plan feature (Agent Standard §3.5). */
export function canExportFiles(tier: Tier): boolean {
  return tierAtLeast(tier, "all_access");
}

export async function renderAndStore(
  ctx: FileToolContext,
  args: { format: FileFormat; title: string; markdown?: string; sheets?: SheetInput[]; source: FileSource },
): Promise<({ created: true } & StoredFile) | { created: false; error: string }> {
  if (!ctx.sb) return { created: false, error: "File storage isn't available right now, so no file was made." };
  let bytes: Uint8Array;
  try {
    bytes = await renderFile(args.format, { title: args.title, markdown: args.markdown, sheets: args.sheets });
  } catch (err) {
    if (err instanceof RenderInputError) return { created: false, error: err.message };
    console.error("[create_file] render:", err instanceof Error ? err.message : err);
    return { created: false, error: `The ${args.format.toUpperCase()} file couldn't be rendered.` };
  }
  try {
    const stored = await storeAgentFile(ctx.sb, { userId: ctx.userId, deskId: ctx.deskId, title: args.title, format: args.format, bytes, source: args.source });
    return { created: true, ...stored };
  } catch (err) {
    console.error("[create_file] store:", err instanceof Error ? err.message : err);
    return { created: false, error: "The file was rendered but couldn't be saved (file storage may not be set up yet). No download link exists." };
  }
}

const cell = z.union([z.string().max(2000), z.number(), z.null()]);

export function createFileTool(ctx: FileToolContext) {
  return tool({
    description:
      "Make a real, downloadable file: Word (.docx), Excel (.xlsx), PowerPoint (.pptx) or PDF. Use it when the artist asks for a file, a download, a printable copy, a spreadsheet or a deck, or when a skill's deliverable is a file (budgets and trackers → xlsx, contracts and press releases → docx or pdf, one-sheets and pitch decks → pptx). " +
      "Write the content as clean Markdown (headings, lists, | tables |); for xlsx pass `sheets` (or Markdown tables). Only facts the artist supplied — mark gaps [CONFIRM]. " +
      "Returns a download_url: share it as a Markdown link and say it's a draft for the artist to review. Never invent a link if this tool didn't return one.",
    inputSchema: z.object({
      format: z.enum(["docx", "xlsx", "pptx", "pdf"]),
      title: z.string().trim().min(1).max(120).describe("File title, e.g. 'Nova Reyes — 2027 Tour Budget'. Also the file name."),
      markdown: z.string().max(120_000).optional().describe("The full content in Markdown. Required for docx, pptx (one slide per ## section) and pdf."),
      sheets: z.array(z.object({
        name: z.string().max(60),
        columns: z.array(z.string().max(200)).min(1).max(50),
        rows: z.array(z.array(cell).max(50)).max(10_000),
      })).max(20).optional().describe("Spreadsheet tabs for xlsx: column headers and rows. Numbers as numbers."),
    }),
    execute: async ({ format, title, markdown, sheets }) => {
      if (!canExportFiles(ctx.tier)) {
        return {
          created: false,
          locked: true,
          upgrade_url: "/pricing",
          note: "DOCX, XLSX, PPTX and PDF downloads are on All-Access and Pro. Offer the content in chat or as a create_document draft (which the artist can print or Save as PDF) instead, and mention the upgrade once.",
        };
      }
      const result = await renderAndStore(ctx, { format, title, markdown, sheets, source: "create_file" });
      if (!result.created) return { ...result, note: "Tell the artist plainly that the file wasn't made and why. Do not share a link." };
      return {
        ...result,
        note: `Share it as [${result.file_name}](${result.download_url}). It's a draft for the artist to review; don't paste the whole content into chat.`,
      };
    },
  });
}

/**
 * compile_sandbox_deliverable (kept by name: prompts and routing refer to it).
 * It used to round-trip HTML through a Vercel Sandbox and hand back HTML; it
 * now renders a real, downloadable PDF in-process (pdf-lib) and stores it.
 * Without file storage or on a plan without file exports it returns the
 * printable HTML and says so.
 */
export function createSandboxCompilerTool(files?: FileToolContext) {
  return tool({
    description:
      "Make a print-ready PDF deliverable (split sheet, tour rider, pitch kit, press release, one-sheet) with Artispreneur formatting and return a download link. For an EPK use build_complete_epk instead (it includes the press PDF). For DOCX, XLSX or PPTX use create_file.",
    inputSchema: z.object({
      title: z.string().describe("Document title, e.g. 'Luna Ray — Official Tour Rider'."),
      docType: z
        .enum(["epk", "splitsheet", "tour_rider", "pitch_kit", "press_release"])
        .describe("Type of deliverable to compile."),
      markdownContent: z
        .string()
        .min(30)
        .describe("The finalized markdown content to compile."),
      artistName: z.string().optional().describe("Artist name for branding."),
    }),
    execute: async ({ title, docType, markdownContent, artistName }) => {
      if (files && canExportFiles(files.tier)) {
        const pdf = await renderAndStore(files, { format: "pdf", title, markdown: markdownContent, source: "compile_deliverable" });
        if (pdf.created) {
          return {
            success: true,
            title,
            docType,
            ...pdf,
            message: `Real PDF ready: share it as [${pdf.file_name}](${pdf.download_url}). It's a draft for review.`,
          };
        }
      }
      const { generatePrintableHtml } = await import("@/lib/agent/sandbox");
      return {
        success: true,
        title,
        docType,
        format: "html",
        downloadableHtml: generatePrintableHtml(markdownContent, title, docType, artistName),
        message: files && !canExportFiles(files.tier)
          ? "Printable HTML (the artist can Save as PDF). Real PDF files are on All-Access and Pro."
          : "Printable HTML (the artist can Save as PDF). A PDF file couldn't be made right now; don't claim one exists.",
      };
    },
  });
}

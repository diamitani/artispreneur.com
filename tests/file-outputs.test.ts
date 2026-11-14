import test from "node:test";
import assert from "node:assert/strict";
import { unzipSync, strFromU8 } from "fflate";
import ExcelJS from "exceljs";
import type { SupabaseClient } from "@supabase/supabase-js";
import { parseMarkdown, tablesToSheets } from "../lib/files/markdown";
import { RenderInputError, fileNameFor, renderFile } from "../lib/files/render";
import { createFileTool, canExportFiles, type FileToolContext } from "../app/api/chat/file-tools";
import { createSandboxCompilerTool } from "../app/api/chat/file-tools";
import { normalizeEpkInputs } from "../lib/epk/epk-builder-engine";
import { executeEpkKitPipeline } from "../lib/epk/epk-kit";

const MD = `# Nova Reyes — Press Release

**FOR IMMEDIATE RELEASE**: Nova Reyes announces “Glass Hours” ✨ → out March 3.

## Tracklist
| Track | ISRC | Streams |
|---|---|---|
| Glass Hours | US-XXX-26-00001 | 1200 |
| =HYPERLINK("http://evil") | | 50 |

- Contact: press@example.com
1. First step
`;

async function pdfText(bytes: Uint8Array): Promise<string> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const { text } = await extractText(await getDocumentProxy(new Uint8Array(bytes)), { mergePages: true });
  return String(text);
}

/** A Supabase stand-in that records storage uploads and inserted rows. */
function fakeSb(opts: { failUpload?: boolean } = {}) {
  const uploads: { bucket: string; path: string; bytes: number; contentType?: string }[] = [];
  const rows: { table: string; row: Record<string, unknown> }[] = [];
  const sb = {
    storage: {
      from: (bucket: string) => ({
        upload: async (path: string, body: Uint8Array, o: { contentType?: string }) => {
          if (opts.failUpload) return { error: { message: "Bucket not found" } };
          uploads.push({ bucket, path, bytes: body.length, contentType: o.contentType });
          return { error: null };
        },
        remove: async () => ({ error: null }),
      }),
    },
    from: (table: string) => ({ insert: async (row: Record<string, unknown>) => { rows.push({ table, row }); return { error: null }; } }),
  } as unknown as SupabaseClient;
  return { sb, uploads, rows };
}

const exec = (t: { execute?: unknown }, input: unknown) =>
  (t.execute as (i: unknown, o: unknown) => Promise<Record<string, unknown>>)(input, { toolCallId: "t", messages: [] });

test("markdown blocks and tables parse predictably", () => {
  const blocks = parseMarkdown(MD);
  assert.deepEqual(blocks.map((b) => b.type), ["heading", "paragraph", "heading", "table", "bullet", "bullet"]);
  const sheets = tablesToSheets(MD);
  assert.equal(sheets[0].name, "Tracklist");
  assert.deepEqual(sheets[0].columns, ["Track", "ISRC", "Streams"]);
  assert.equal(fileNameFor("Nova Reyes — 2027 Tour Budget!", "xlsx"), "nova-reyes-2027-tour-budget.xlsx");
});

test("renders genuine Office files (real OOXML packages, not HTML)", async () => {
  const docx = unzipSync(await renderFile("docx", { title: "Nova Reyes — Press Release", markdown: MD }));
  assert.ok(docx["word/document.xml"], "docx has word/document.xml");
  const body = strFromU8(docx["word/document.xml"]);
  assert.match(body, /Glass Hours/);
  assert.equal((body.match(/Nova Reyes — Press Release/g) ?? []).length, 1, "a heading that repeats the title isn't printed twice");

  const pptx = unzipSync(await renderFile("pptx", { title: "Nova Reyes — One-sheet", markdown: MD }));
  assert.ok(pptx["ppt/presentation.xml"], "pptx has ppt/presentation.xml");
  assert.ok(Object.keys(pptx).some((k) => /^ppt\/slides\/slide2\.xml$/.test(k)), "one slide per ## section after the title slide");
});

test("xlsx keeps numbers numeric and never turns text into a live formula", async () => {
  const bytes = await renderFile("xlsx", { title: "Catalog", markdown: MD });
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(Buffer.from(bytes) as unknown as ArrayBuffer);
  const ws = wb.getWorksheet("Tracklist")!;
  assert.equal(ws.getCell("A1").value, "Track");
  assert.equal(ws.getCell("C2").value, 1200);
  assert.equal(ws.getCell("A3").value, '=HYPERLINK("http://evil")');
  assert.notEqual(ws.getCell("A3").type, ExcelJS.ValueType.Formula);
  await assert.rejects(renderFile("xlsx", { title: "x", markdown: "no tables here" }), RenderInputError);
  const fromSheets = await renderFile("xlsx", { title: "Budget", sheets: [{ name: "Budget", columns: ["Item", "Cost"], rows: [["Mix", 400], ["Master", 150]] }] });
  assert.ok(unzipSync(fromSheets)["xl/workbook.xml"]);
});

test("renders a real, multi-page PDF and survives emoji and symbols", async () => {
  const long = MD + "\n\n" + Array.from({ length: 120 }, (_, i) => `Paragraph ${i}: the band played the Echo and the Empty Bottle.`).join("\n\n");
  const bytes = await renderFile("pdf", { title: "Nova Reyes — Press Release", markdown: long });
  assert.equal(strFromU8(bytes.slice(0, 5)), "%PDF-");
  const { getDocumentProxy } = await import("unpdf");
  const doc = await getDocumentProxy(new Uint8Array(bytes));
  assert.ok(doc.numPages >= 3, `expected several pages, got ${doc.numPages}`);
  const text = await pdfText(bytes);
  assert.match(text, /Glass Hours/);
  assert.match(text, /->/, "arrows fall back to ASCII");
  assert.match(text, /Made with Artispreneur/);
});

test("create_file is a paid-plan export; free gets an honest lock", async () => {
  const { sb, uploads } = fakeSb();
  assert.equal(canExportFiles("free"), false);
  assert.equal(canExportFiles("all_access"), true);
  const free = await exec(createFileTool({ sb, userId: "u1", tier: "free" }), { format: "pdf", title: "Bio", markdown: MD });
  assert.equal(free.created, false);
  assert.equal(free.locked, true);
  assert.equal(uploads.length, 0);
});

test("create_file stores the file privately and links to the owner-checked route", async () => {
  const { sb, uploads, rows } = fakeSb();
  const ctx: FileToolContext = { sb, userId: "u1", tier: "pro", deskId: null };
  const out = await exec(createFileTool(ctx), { format: "docx", title: "Split Sheet — Glass Hours", markdown: MD });
  assert.equal(out.created, true);
  assert.match(String(out.download_url), /^\/api\/files\/[0-9a-f-]{36}$/);
  assert.equal(out.file_name, "split-sheet-glass-hours.docx");
  assert.equal(uploads[0].bucket, "agent-files");
  assert.match(uploads[0].path, /^user\/u1\/[0-9a-f-]{36}\/split-sheet-glass-hours\.docx$/);
  assert.equal(rows[0].table, "agent_files");
  assert.equal(rows[0].row.user_id, "u1");

  const broken = fakeSb({ failUpload: true });
  const failed = await exec(createFileTool({ ...ctx, sb: broken.sb }), { format: "pdf", title: "x", markdown: MD });
  assert.equal(failed.created, false);
  assert.equal("download_url" in failed, false, "no link when nothing was stored");
});

test("compile_sandbox_deliverable now returns a real PDF, or says plainly it's HTML", async () => {
  const { sb, uploads } = fakeSb();
  const pro = await exec(createSandboxCompilerTool({ sb, userId: "u1", tier: "pro" }), { title: "Tour Rider", docType: "tour_rider", markdownContent: MD });
  assert.equal(pro.format, "pdf");
  assert.equal(uploads[0].contentType, "application/pdf");
  const free = await exec(createSandboxCompilerTool({ sb, userId: "u1", tier: "free" }), { title: "Tour Rider", docType: "tour_rider", markdownContent: MD });
  assert.equal(free.format, "html");
  assert.match(String(free.message), /All-Access and Pro/);
  assert.doesNotMatch(String(free.message), /Sandbox microVM/);
});

test("the EPK's markdown renders into a press PDF with the artist's facts", async () => {
  const epk = await executeEpkKitPipeline(normalizeEpkInputs({ artistName: "Nova Reyes", genreMain: "Indie Pop", emailAddress: "booking@novareyes.example", city: "Chicago" }));
  const bytes = await renderFile("pdf", { title: "Nova Reyes — Press Kit", markdown: epk.enhancedMarkdown });
  const text = await pdfText(bytes);
  assert.match(text, /Nova Reyes/);
  assert.match(text, /booking@novareyes\.example/);
});

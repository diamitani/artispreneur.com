/**
 * Real file outputs (Agent Standard §3.4): genuine .docx (docx), .xlsx
 * (exceljs), .pptx (pptxgenjs) and .pdf (pdf-lib) files, rendered in-process
 * from the agent's Markdown. No HTML pretending to be a PDF.
 */
import { inlineRuns, parseMarkdown, plainText, tablesToSheets, type Block } from "./markdown";

export type FileFormat = "docx" | "xlsx" | "pptx" | "pdf";

export const FILE_MEDIA_TYPES: Record<FileFormat, string> = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  pdf: "application/pdf",
};

export interface SheetInput {
  name: string;
  columns: string[];
  rows: (string | number | null)[][];
}

export interface RenderInput {
  title: string;
  markdown?: string;
  sheets?: SheetInput[];
  /** Footer line on PDF/DOCX pages. */
  footer?: string;
}

export class RenderInputError extends Error {}

/** Body blocks, minus a leading heading that just repeats the title. */
function bodyBlocks(input: RenderInput): Block[] {
  const blocks = parseMarkdown(input.markdown ?? "");
  const first = blocks[0];
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
  if (first?.type === "heading" && norm(plainText(first.text)) === norm(input.title)) return blocks.slice(1);
  return blocks;
}

const BRAND_RED = "C0272D";
const DEFAULT_FOOTER = "Made with Artispreneur · Art Means Business.";

export function fileNameFor(title: string, format: FileFormat): string {
  const slug = title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
  return `${slug || "artispreneur-file"}.${format}`;
}

/* ------------------------------------------------------------------ */
/* DOCX                                                                */
/* ------------------------------------------------------------------ */

async function renderDocx(input: RenderInput): Promise<Uint8Array> {
  const d = await import("docx");
  const runs = (text: string, extra: { bold?: boolean; italics?: boolean } = {}) =>
    inlineRuns(text).map((r) => new d.TextRun({ text: r.text, bold: r.bold || extra.bold, italics: extra.italics }));
  const children: (InstanceType<typeof d.Paragraph> | InstanceType<typeof d.Table>)[] = [
    new d.Paragraph({ heading: d.HeadingLevel.TITLE, children: [new d.TextRun({ text: input.title, bold: true })] }),
  ];
  const headingFor = { 1: d.HeadingLevel.HEADING_1, 2: d.HeadingLevel.HEADING_2, 3: d.HeadingLevel.HEADING_3 } as const;
  for (const b of bodyBlocks(input)) {
    if (b.type === "heading") children.push(new d.Paragraph({ heading: headingFor[b.level], children: runs(b.text) }));
    else if (b.type === "paragraph") children.push(new d.Paragraph({ children: runs(b.text), spacing: { after: 120 } }));
    else if (b.type === "bullet") {
      children.push(b.ordered
        ? new d.Paragraph({ children: [new d.TextRun(`${b.index}. `), ...runs(b.text)], indent: { left: 360 } })
        : new d.Paragraph({ children: runs(b.text), bullet: { level: 0 } }));
    } else if (b.type === "quote") children.push(new d.Paragraph({ children: runs(b.text, { italics: true }), indent: { left: 540 } }));
    else if (b.type === "rule") children.push(new d.Paragraph({ border: { bottom: { style: d.BorderStyle.SINGLE, size: 6, color: "999999", space: 1 } }, children: [] }));
    else if (b.type === "table") {
      const width = Math.max(b.header.length, ...b.rows.map((r) => r.length));
      const row = (cells: string[], header: boolean) => new d.TableRow({
        tableHeader: header,
        children: Array.from({ length: width }, (_, i) => new d.TableCell({
          children: [new d.Paragraph({ children: runs(cells[i] ?? "", { bold: header }) })],
          ...(header ? { shading: { fill: "F2F2F2", type: d.ShadingType.CLEAR, color: "auto" } } : {}),
        })),
      });
      children.push(new d.Table({ width: { size: 100, type: d.WidthType.PERCENTAGE }, rows: [row(b.header, true), ...b.rows.map((r) => row(r, false))] }));
      children.push(new d.Paragraph({ children: [] }));
    }
  }
  const doc = new d.Document({
    creator: "Artispreneur",
    title: input.title,
    styles: { default: { document: { run: { font: "Arial", size: 22 } } } },
    sections: [{
      footers: { default: new d.Footer({ children: [new d.Paragraph({ alignment: d.AlignmentType.CENTER, children: [new d.TextRun({ text: input.footer ?? DEFAULT_FOOTER, size: 16, color: "777777" })] })] }) },
      children,
    }],
  });
  return new Uint8Array(await d.Packer.toBuffer(doc));
}

/* ------------------------------------------------------------------ */
/* XLSX                                                                */
/* ------------------------------------------------------------------ */

function sheetName(name: string, used: Set<string>): string {
  let base = name.replace(/[\\/?*[\]:]/g, " ").trim().slice(0, 31) || "Sheet";
  let n = 2;
  let candidate = base;
  while (used.has(candidate.toLowerCase())) {
    const suffix = ` ${n++}`;
    candidate = base.slice(0, 31 - suffix.length) + suffix;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

/**
 * Numbers stay numbers. Text that starts with "=" is written as a plain string
 * cell (exceljs only writes formulas from { formula } objects), so agent or
 * upload text can never become a live formula.
 */
function safeCell(v: string | number | null): string | number | null {
  if (typeof v === "number" || v === null) return v;
  const t = v.trim();
  return /^-?\d+(\.\d+)?$/.test(t) && t.length < 16 && !/^-?0\d/.test(t) ? Number(t) : v;
}

async function renderXlsx(input: RenderInput): Promise<Uint8Array> {
  const sheets = input.sheets?.length ? input.sheets : tablesToSheets(input.markdown ?? "");
  if (!sheets.length) throw new RenderInputError("A spreadsheet needs at least one table: pass `sheets`, or Markdown with a | table |.");
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = "Artispreneur";
  wb.title = input.title;
  const used = new Set<string>();
  for (const s of sheets.slice(0, 20)) {
    const ws = wb.addWorksheet(sheetName(s.name, used), { views: [{ state: "frozen", ySplit: 1 }] });
    ws.addRow(s.columns.map((c) => String(c)));
    for (const r of s.rows.slice(0, 10_000)) ws.addRow(r.map(safeCell));
    const header = ws.getRow(1);
    header.font = { bold: true, color: { argb: "FFFFFFFF" } };
    header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: `FF${BRAND_RED}` } };
    if (s.columns.length) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: s.columns.length } };
    s.columns.forEach((c, i) => {
      const longest = Math.max(String(c).length, ...s.rows.slice(0, 200).map((r) => String(r[i] ?? "").length));
      ws.getColumn(i + 1).width = Math.min(60, Math.max(10, longest + 2));
    });
  }
  return new Uint8Array(await wb.xlsx.writeBuffer());
}

/* ------------------------------------------------------------------ */
/* PPTX                                                                */
/* ------------------------------------------------------------------ */

async function renderPptx(input: RenderInput): Promise<Uint8Array> {
  const { default: PptxGenJS } = await import("pptxgenjs");
  const { buildDeck } = await import("@/lib/desks/pptx");
  const deck = buildDeck(PptxGenJS, input.title, input.markdown ?? "");
  const out = await deck.write({ outputType: "uint8array" });
  return out instanceof Uint8Array ? out : new Uint8Array(out as ArrayBuffer);
}

/* ------------------------------------------------------------------ */
/* PDF                                                                 */
/* ------------------------------------------------------------------ */

async function renderPdf(input: RenderInput): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  pdf.setTitle(input.title);
  pdf.setCreator("Artispreneur");
  pdf.setProducer("Artispreneur");
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const italic = await pdf.embedFont(StandardFonts.HelveticaOblique);
  // Standard fonts are WinAnsi: replace anything they can't encode instead of throwing.
  const charset = new Set(regular.getCharacterSet());
  const ASCII_FALLBACK: Record<string, string> = { "→": "->", "←": "<-", "↔": "<->", "⇒": "=>", "✓": "v", "✔": "v", "✗": "x", "★": "*", "≥": ">=", "≤": "<=", "≠": "!=", "−": "-", "\u00a0": " " };
  const safe = (s: string) => Array.from(s.replace(/\t/g, "    ")).map((ch) => {
    const cp = ch.codePointAt(0)!;
    if (charset.has(cp)) return ch;
    if (ASCII_FALLBACK[ch]) return ASCII_FALLBACK[ch];
    // Emoji, pictographs and variation selectors are dropped; anything else shows as "?".
    return cp > 0xffff || (cp >= 0x2600 && cp <= 0x27bf) || (cp >= 0xfe00 && cp <= 0xfe0f) || cp === 0x200d ? "" : "?";
  }).join("");

  const W = 612, H = 792, M = 56, BOTTOM = 64;
  const red = rgb(0xc0 / 255, 0x27 / 255, 0x2d / 255);
  const ink = rgb(0.1, 0.1, 0.1);
  const gray = rgb(0.45, 0.45, 0.45);
  let page = pdf.addPage([W, H]);
  let y = H - M;

  const newPage = () => { page = pdf.addPage([W, H]); y = H - M; };
  const ensure = (h: number) => { if (y - h < BOTTOM) newPage(); };

  type Seg = { text: string; font: typeof regular };
  /** Word-wrap runs into lines that fit `width`. */
  const wrap = (segs: Seg[], size: number, width: number): Seg[][] => {
    const words: Seg[] = [];
    for (const s of segs) for (const w of safe(s.text).split(/(\s+)/)) if (w) words.push({ text: w, font: s.font });
    const lines: Seg[][] = [];
    let line: Seg[] = [];
    let lineW = 0;
    for (const w of words) {
      const ww = w.font.widthOfTextAtSize(w.text, size);
      if (/^\s+$/.test(w.text)) {
        if (line.length) { line.push({ text: " ", font: w.font }); lineW += w.font.widthOfTextAtSize(" ", size); }
        continue;
      }
      if (lineW + ww > width && line.length) {
        while (line.length && /^\s+$/.test(line[line.length - 1].text)) line.pop();
        lines.push(line); line = []; lineW = 0;
      }
      // A single word wider than the line is hard-split.
      if (ww > width) {
        let chunk = "";
        for (const ch of w.text) {
          if (w.font.widthOfTextAtSize(chunk + ch, size) > width) { lines.push([{ text: chunk, font: w.font }]); chunk = ""; }
          chunk += ch;
        }
        line = [{ text: chunk, font: w.font }]; lineW = w.font.widthOfTextAtSize(chunk, size);
        continue;
      }
      line.push(w); lineW += ww;
    }
    if (line.length) lines.push(line);
    return lines;
  };
  const draw = (segs: Seg[], opts: { size: number; x?: number; width?: number; color?: ReturnType<typeof rgb>; gap?: number }) => {
    const x0 = opts.x ?? M;
    const width = opts.width ?? W - M - x0;
    const lh = opts.size * 1.35;
    for (const line of wrap(segs, opts.size, width)) {
      ensure(lh);
      let x = x0;
      for (const s of line) {
        page.drawText(s.text, { x, y: y - opts.size, size: opts.size, font: s.font, color: opts.color ?? ink });
        x += s.font.widthOfTextAtSize(s.text, opts.size);
      }
      y -= lh;
    }
    y -= opts.gap ?? 0;
  };
  const segsOf = (text: string, base = regular): Seg[] => inlineRuns(text).map((r) => ({ text: r.text, font: r.bold ? bold : base }));

  // Title block
  page.drawRectangle({ x: 0, y: H - 10, width: W, height: 10, color: red });
  draw([{ text: input.title, font: bold }], { size: 22, gap: 6 });
  page.drawRectangle({ x: M, y: y, width: 60, height: 3, color: rgb(0.96, 0.76, 0) });
  y -= 18;

  const blocks: Block[] = bodyBlocks(input);
  for (const b of blocks) {
    if (b.type === "heading") {
      const size = b.level === 1 ? 17 : b.level === 2 ? 14 : 12;
      ensure(size * 3);
      y -= 6;
      draw([{ text: plainText(b.text), font: bold }], { size, color: b.level === 1 ? red : ink, gap: 4 });
    } else if (b.type === "paragraph") {
      draw(segsOf(b.text), { size: 10.5, gap: 6 });
    } else if (b.type === "bullet") {
      ensure(14);
      const marker = b.ordered ? `${b.index}.` : "•";
      page.drawText(safe(marker), { x: M + 4, y: y - 10.5, size: 10.5, font: regular, color: ink });
      draw(segsOf(b.text), { size: 10.5, x: M + 20, gap: 2 });
    } else if (b.type === "quote") {
      draw(segsOf(b.text, italic), { size: 10.5, x: M + 16, color: gray, gap: 6 });
    } else if (b.type === "rule") {
      ensure(12);
      page.drawLine({ start: { x: M, y: y - 4 }, end: { x: W - M, y: y - 4 }, thickness: 0.5, color: gray });
      y -= 12;
    } else if (b.type === "table") {
      const cols = Math.max(b.header.length, ...b.rows.map((r) => r.length));
      const colW = (W - 2 * M) / Math.max(1, cols);
      const drawRow = (cells: string[], header: boolean) => {
        const size = 9;
        const wrapped = Array.from({ length: cols }, (_, i) => wrap(segsOf(cells[i] ?? "", header ? bold : regular), size, colW - 8));
        const h = Math.max(1, ...wrapped.map((l) => l.length)) * size * 1.3 + 6;
        ensure(h);
        if (header) page.drawRectangle({ x: M, y: y - h, width: W - 2 * M, height: h, color: rgb(0.95, 0.95, 0.95) });
        wrapped.forEach((lines, i) => {
          let ly = y - 3;
          for (const line of lines) {
            let x = M + i * colW + 4;
            for (const s of line) {
              page.drawText(s.text, { x, y: ly - size, size, font: s.font, color: ink });
              x += s.font.widthOfTextAtSize(s.text, size);
            }
            ly -= size * 1.3;
          }
        });
        page.drawLine({ start: { x: M, y: y - h }, end: { x: W - M, y: y - h }, thickness: 0.4, color: gray });
        y -= h;
      };
      drawRow(b.header, true);
      for (const r of b.rows) drawRow(r, false);
      y -= 8;
    }
  }

  const pages = pdf.getPages();
  const footer = safe(input.footer ?? DEFAULT_FOOTER);
  pages.forEach((p, i) => {
    p.drawText(footer, { x: M, y: 30, size: 8, font: regular, color: gray });
    const label = `${i + 1} / ${pages.length}`;
    p.drawText(label, { x: W - M - regular.widthOfTextAtSize(label, 8), y: 30, size: 8, font: regular, color: gray });
  });
  return pdf.save();
}

export async function renderFile(format: FileFormat, input: RenderInput): Promise<Uint8Array> {
  if (format !== "xlsx" && !(input.markdown ?? "").trim()) throw new RenderInputError("The file needs content: pass the document as Markdown.");
  switch (format) {
    case "docx": return renderDocx(input);
    case "xlsx": return renderXlsx(input);
    case "pptx": return renderPptx(input);
    case "pdf": return renderPdf(input);
  }
}

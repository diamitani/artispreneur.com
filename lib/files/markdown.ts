/**
 * A small, predictable Markdown block parser for file exports (DOCX, PDF,
 * XLSX tables). Covers what agents actually write: headings, paragraphs,
 * bullet / numbered lists, block quotes, tables, rules, and **bold** runs.
 */
export type Block =
  | { type: "heading"; level: 1 | 2 | 3; text: string }
  | { type: "paragraph"; text: string }
  | { type: "bullet"; text: string; ordered: boolean; index: number }
  | { type: "quote"; text: string }
  | { type: "table"; header: string[]; rows: string[][] }
  | { type: "rule" };

export interface Run {
  text: string;
  bold: boolean;
}

/** Inline text: links become "label (url)", code/italic marks are dropped, **bold** is kept as runs. */
export function inlineRuns(text: string): Run[] {
  const plain = text
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, "$1 ($2)")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, "$1$2")
    .replace(/(^|\W)_([^_\s][^_]*?)_(?=\W|$)/g, "$1$2");
  const runs: Run[] = [];
  const re = /\*\*(.+?)\*\*|__(.+?)__/g;
  let last = 0;
  for (let m = re.exec(plain); m; m = re.exec(plain)) {
    if (m.index > last) runs.push({ text: plain.slice(last, m.index), bold: false });
    runs.push({ text: m[1] ?? m[2], bold: true });
    last = m.index + m[0].length;
  }
  if (last < plain.length) runs.push({ text: plain.slice(last), bold: false });
  return runs.filter((r) => r.text.length > 0);
}

export function plainText(text: string): string {
  return inlineRuns(text).map((r) => r.text).join("");
}

function splitRow(line: string): string[] {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
}

const TABLE_SEP = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

export function parseMarkdown(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let para: string[] = [];
  let ordinal = 0;
  const flush = () => {
    if (para.length) blocks.push({ type: "paragraph", text: para.join(" ").trim() });
    para = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const t = line.trim();
    if (!t) { flush(); ordinal = 0; continue; }
    const h = /^(#{1,6})\s+(.*)$/.exec(t);
    if (h) {
      flush();
      blocks.push({ type: "heading", level: Math.min(3, h[1].length) as 1 | 2 | 3, text: h[2].replace(/#+\s*$/, "").trim() });
      continue;
    }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(t)) { flush(); blocks.push({ type: "rule" }); continue; }
    if (t.startsWith("|") && i + 1 < lines.length && TABLE_SEP.test(lines[i + 1])) {
      flush();
      const header = splitRow(t);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      i--;
      blocks.push({ type: "table", header, rows });
      continue;
    }
    const b = /^[-*+]\s+(?:\[[ xX]\]\s+)?(.*)$/.exec(t);
    if (b) { flush(); blocks.push({ type: "bullet", text: b[1], ordered: false, index: 0 }); continue; }
    const n = /^(\d+)[.)]\s+(.*)$/.exec(t);
    if (n) { flush(); ordinal++; blocks.push({ type: "bullet", text: n[2], ordered: true, index: ordinal }); continue; }
    if (t.startsWith(">")) { flush(); blocks.push({ type: "quote", text: t.replace(/^>\s?/, "") }); continue; }
    para.push(t);
  }
  flush();
  return blocks;
}

/** Markdown tables → sheets (for XLSX when the agent passes Markdown only). */
export function tablesToSheets(markdown: string): { name: string; columns: string[]; rows: string[][] }[] {
  const blocks = parseMarkdown(markdown);
  const sheets: { name: string; columns: string[]; rows: string[][] }[] = [];
  let lastHeading = "";
  for (const b of blocks) {
    if (b.type === "heading") lastHeading = plainText(b.text);
    if (b.type === "table") {
      sheets.push({ name: lastHeading || `Table ${sheets.length + 1}`, columns: b.header.map(plainText), rows: b.rows.map((r) => r.map(plainText)) });
    }
  }
  return sheets;
}

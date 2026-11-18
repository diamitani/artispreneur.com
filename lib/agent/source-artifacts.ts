import { zipSync, strToU8 } from "fflate";

export interface SourceFile { path: string; content: string }
export function validateSourceFiles(files: SourceFile[]): void {
  if (!files.length || files.length > 12) throw new Error("Provide 1 to 12 files.");
  const seen = new Set<string>();
  let total = 0;
  for (const file of files) {
    if (!/^[a-zA-Z0-9_./-]{1,120}$/.test(file.path) || file.path.startsWith("/") || file.path.split("/").some(p => p === ".." || p === "." || !p) || seen.has(file.path)) throw new Error("Use unique relative file paths without traversal.");
    seen.add(file.path); total += file.content.length;
  }
  if (total > 50000) throw new Error("Source package is limited to 50,000 characters.");
}
export function sourceZip(files: SourceFile[]): Uint8Array {
  validateSourceFiles(files);
  return zipSync(Object.fromEntries(files.map(file => [file.path, strToU8(file.content)])));
}
export function validateVector(svg: string): void {
  if (!/^\s*<svg[\s>]/i.test(svg) || !/<\/svg>\s*$/i.test(svg) || svg.length > 30000) throw new Error("Provide a complete SVG under 30,000 characters.");
  // Download-only, and reject active content and external-resource mechanisms.
  if (/<\s*(script|foreignObject|iframe|object|embed|image|use|style|a|animate|set)\b|\bon[a-z]+\s*=|\b(?:href|src)\s*=|url\s*\(|<!|<\?/i.test(svg)) throw new Error("SVG must be static paths, shapes and text, with no scripts or external resources.");
}
export function readableHtml(html: string): string {
  return html.replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
}
export function parseSearchRss(xml: string): { title: string; url: string; excerpt: string }[] {
  return (xml.match(/<item>[\s\S]*?<\/item>/g) ?? []).slice(0, 6).flatMap(item => {
    const part = (name: string) => (item.match(new RegExp(`<${name}>([\\s\\S]*?)<\\/${name}>`))?.[1] ?? "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
    const url = part("link").replace(/&amp;/g, "&");
    try { if (new URL(url).protocol !== "https:") return []; } catch { return []; }
    return [{ title: readableHtml(part("title")), url, excerpt: readableHtml(part("description")).slice(0, 600) }];
  });
}

/** Reject clearly unrelated search excerpts rather than treating a search as proof. */
export function relevantSearchResults(query: string, rows: ReturnType<typeof parseSearchRss>) {
  const terms = Array.from(new Set(query.toLowerCase().split(/[^a-z0-9]+/).filter(t => t.length >= 3 && !["site", "com", "www", "org", "the", "and", "for", "official", "website", "search"].includes(t))));
  if (!terms.length) return [];
  return rows.filter(row => {
    const text = `${row.title} ${row.excerpt} ${row.url}`.toLowerCase();
    return terms.filter(term => text.includes(term)).length >= Math.min(2, terms.length);
  });
}

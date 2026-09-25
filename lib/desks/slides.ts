/**
 * Markdown → slides, shared by Google Slides export and the .pptx download.
 * One slide per "## Section" (or "# Heading" after the first), title slide first.
 */
export interface Slide {
  title: string;
  lines: string[];
}

const MAX_LINES = 9;
const MAX_LINE = 180;

function clean(line: string): string {
  return line
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/[*_`]/g, "")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)")
    .replace(/^\s*[-*+]\s+/, "")
    .replace(/^\s*\d+\.\s+/, "")
    .replace(/^>\s?/, "")
    .trim();
}

export function markdownToSlides(title: string, body: string): Slide[] {
  const slides: Slide[] = [{ title, lines: [] }];
  let current: Slide | null = null;
  for (const raw of body.split("\n")) {
    const line = raw.trimEnd();
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    if (h) {
      const text = clean(h[2]);
      // The document's own H1 duplicates the title slide.
      if (h[1] === "#" && !current && text.toLowerCase() === title.toLowerCase()) continue;
      current = { title: text, lines: [] };
      slides.push(current);
      continue;
    }
    if (/^\s*(\|?\s*:?-{3,}|---+\s*$)/.test(line)) continue;
    const text = clean(line.replace(/\|/g, " · ").replace(/^ · | · $/g, ""));
    if (!text) continue;
    const target = current ?? slides[0];
    if (target.lines.length < MAX_LINES) target.lines.push(text.slice(0, MAX_LINE));
  }
  return slides.filter((s, i) => i === 0 || s.lines.length > 0 || s.title);
}

/** Google Slides markdown dialect: slides separated by "---". */
export function slidesToMarkdown(slides: Slide[]): string {
  return slides
    .map((s, i) =>
      i === 0
        ? `# ${s.title}${s.lines.length ? `\n${s.lines.join("\n")}` : "\nArt Means Business."}`
        : `# ${s.title}\n${s.lines.map((l) => `• ${l}`).join("\n")}`,
    )
    .join("\n\n---\n\n");
}

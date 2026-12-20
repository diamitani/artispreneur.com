/**
 * Copy tells: wording that reads as machine-written in a press kit. Adapted
 * from Taste Skill's copy-tells reference (MIT, (c) 2026 Leonxlnx,
 * github.com/Leonxlnx/taste-skill), trimmed to what shows up in artist bios
 * and EPK headings. Pure: runs on text, no browser.
 */
export type CopyTellId = "slop-word" | "stock-phrase" | "residue" | "em-dash" | "exclaim" | "puffery";
export interface CopyTell { id: CopyTellId; level: "fail" | "warn"; match: string }

const SLOP = ["delve", "tapestry", "testament to", "realm", "embark", "beacon", "multifaceted", "paradigm", "myriad", "plethora",
  "meticulous", "intricate", "interplay", "unlock", "unleash", "empower", "supercharge", "seamless", "effortless", "cutting-edge",
  "revolutionary", "transformative", "holistic", "next-level", "world-class", "best-in-class", "game-changer", "game-changing",
  "state-of-the-art", "synergy", "leverage", "reimagine", "unparalleled", "unrivalled", "nestled", "sonic tapestry", "sonic landscape"];
const STOCK = ["in today's fast-paced", "unlock the power", "look no further", "it's not just", "imagine a world", "whether you're",
  "here's the thing", "let that sink in", "takes listeners on a journey", "a force to be reckoned with", "burst onto the scene", "pushing the boundaries"];
const PUFFERY = ["serves as", "stands as", "plays a key role", "in the heart of", "where .{2,30} meets", "the world of"];

const words = (list: string[]) => new RegExp(`\\b(${list.map((w) => w.replace(/[-]/g, "[- ]")).join("|")})\\b`, "gi");

export function lintCopy(text: string): CopyTell[] {
  const out: CopyTell[] = [];
  const t = text.replace(/<[^>]+>/g, " ");
  for (const m of Array.from(t.matchAll(words(SLOP)))) out.push({ id: "slop-word", level: "fail", match: m[0] });
  for (const m of Array.from(t.matchAll(words(STOCK)))) out.push({ id: "stock-phrase", level: "fail", match: m[0] });
  for (const m of Array.from(t.matchAll(/\[(?:CONFIRM|NEED|Artist Name|Company Name)[^\]]*\]|\{\{[^}]+\}\}|lorem ipsum|\bCertainly!|I hope this helps|(?:^|\s)#{2,}\s|\*\*[^*]+\*\*/gi)))
    out.push({ id: "residue", level: "fail", match: m[0].trim() });
  for (const m of Array.from(t.matchAll(new RegExp(PUFFERY.join("|"), "gi")))) out.push({ id: "puffery", level: "warn", match: m[0] });
  const dashes = (t.match(/—/g) || []).length;
  if (dashes > 2) out.push({ id: "em-dash", level: "warn", match: `${dashes} em dashes` });
  const bangs = (t.match(/\S!(?=\s|$)/g) || []).length;
  if (bangs > 1) out.push({ id: "exclaim", level: "warn", match: `${bangs} exclamation marks` });
  return out;
}

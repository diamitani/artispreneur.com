/**
 * Builds lib/prompts/library.json from agents/prompts/prompt-library.md
 * (the editable source). Run after editing the markdown:
 *   npm run prompts:build
 */
import { readFileSync, writeFileSync } from "node:fs";

interface PromptEntry {
  id: number;
  title: string;
  category: string;
  categorySlug: string;
  agent: string;
  prompt: string;
  inputs: string[];
  output: string;
}

const md = readFileSync("agents/prompts/prompt-library.md", "utf8");
const lines = md.split("\n");
const out: PromptEntry[] = [];
let category = "";
let agent = "";
let current: PromptEntry | null = null;

const slugify = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const flush = () => { if (current && current.prompt) out.push(current); current = null; };

for (const raw of lines) {
  const line = raw.trimEnd();
  const cat = line.match(/^## \d+\.\s+(.+)$/);
  if (cat) { flush(); category = cat[1].trim(); agent = ""; continue; }
  const ag = line.match(/\*\*Suggested Agent:\*\*\s*([^|]+)/);
  if (ag && !current) { agent = ag[1].trim(); continue; }
  const head = line.match(/^### Prompt (\d+):\s*(.+)$/);
  if (head) {
    flush();
    current = { id: Number(head[1]), title: head[2].trim(), category, categorySlug: slugify(category), agent, prompt: "", inputs: [], output: "" };
    continue;
  }
  if (!current || !line.startsWith(">")) continue;
  const body = line.replace(/^>\s?/, "");
  const inputs = body.match(/^\*\*Inputs to Customize:\*\*\s*(.+)$/);
  const output = body.match(/^\*\*Expected Output:\*\*\s*(.+)$/);
  if (inputs) current.inputs = inputs[1].split(";").map((s) => s.trim()).filter(Boolean);
  else if (output) current.output = output[1].trim();
  else if (body.startsWith("**Status:**") || !body.trim()) continue;
  else current.prompt += (current.prompt ? "\n" : "") + body;
}
flush();

// A few sections have no "Suggested Agent" line; fall back to the right desk.
for (const p of out) if (!p.agent) p.agent = /publishing|royalt/i.test(p.category) ? "PRO & Publishing Manager" : "Artie";

writeFileSync("lib/prompts/library.json", JSON.stringify(out) + "\n");
console.log(`Wrote ${out.length} prompts in ${new Set(out.map((p) => p.category)).size} categories to lib/prompts/library.json`);

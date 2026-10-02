/**
 * Artispreneur Prompt Library — generated from agents/prompts/prompt-library.md
 * by `npm run prompts:build`. Edit the markdown, not the JSON.
 */
import library from "./library.json";

export interface LibraryPrompt {
  id: number;
  title: string;
  category: string;
  categorySlug: string;
  agent: string;
  prompt: string;
  inputs: string[];
  output: string;
}

export const PROMPTS: LibraryPrompt[] = library as LibraryPrompt[];
export const PROMPT_COUNT = PROMPTS.length;

export function getPromptCategories(): { name: string; slug: string; count: number }[] {
  const map = new Map<string, { name: string; slug: string; count: number }>();
  for (const p of PROMPTS) {
    const c = map.get(p.categorySlug) ?? { name: p.category, slug: p.categorySlug, count: 0 };
    c.count += 1;
    map.set(p.categorySlug, c);
  }
  return Array.from(map.values());
}

/**
 * The message sent to Artie when an artist runs a prompt: the agent fills the
 * [BRACKETS] from the artist's record and asks only for what's missing.
 */
export function promptSeed(p: LibraryPrompt): string {
  return `Fill in the [BRACKETED] details from my artist profile and ask me only for anything missing.\n\n${p.prompt}`;
}

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { runEpkSkill } from "../lib/epk/executable-skill";
import { renderEpkPdf } from "../lib/epk/pdf";

(async () => {
  const [input, output] = process.argv.slice(2);
  if (!input || !output) throw new Error("Usage: run-artie-epk-skill.ts <brief.json> <new output directory>");
  const result = await runEpkSkill(JSON.parse(await readFile(input, "utf8")), renderEpkPdf);
  await mkdir(output, { mode: 0o700 });
  for (const variant of result.variants) {
    await writeFile(join(output, `${variant.family}.html`), variant.html, { mode: 0o600 });
    await writeFile(join(output, `${variant.family}.pdf`), variant.pdf, { mode: 0o600 });
  }
  await writeFile(join(output, "receipt.json"), JSON.stringify({ input: result.input, published: result.published, musicLinksVerified: result.musicLinksVerified, variants: result.variants.map(({ family, receipt }) => ({ family, ...receipt })) }, null, 2), { mode: 0o600 });
})().catch((err: unknown) => { console.error(err instanceof Error ? err.message : "EPK failed"); process.exitCode = 1; });

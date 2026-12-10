import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { runPremiumEpk } from "../lib/epk/premium-epk";
import { renderEpkPdf } from "../lib/epk/pdf";

(async () => {
  const [input, output] = process.argv.slice(2);
  if (!input || !output) throw new Error("Usage: npm run epk:skill -- <premium-brief.json> <new output directory>");
  const {html, pdf, ...receipt} = await runPremiumEpk(JSON.parse(await readFile(input,"utf8")), html => renderEpkPdf(html,"general",{offlineEditorial:true}));
  await mkdir(output,{mode:0o700});
  if (html && pdf) {
    await writeFile(join(output,"press-kit.html"),html,{mode:0o600});
    await writeFile(join(output,"press-kit.pdf"),pdf,{mode:0o600});
  }
  await writeFile(join(output,"receipt.json"),JSON.stringify(receipt,null,2),{mode:0o600});
  console.log(receipt.status);
})().catch((err: unknown) => { console.error(err instanceof Error ? err.message : "EPK failed"); process.exitCode = 1; });

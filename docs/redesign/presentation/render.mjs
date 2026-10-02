// Renders deck.html to Artispreneur_Redesign_Presentation.pdf (13.33 x 7.5 in).
//   node docs/redesign/presentation/render.mjs
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
let pw;
for (const id of ["playwright", "/opt/node22/lib/node_modules/playwright"]) { try { pw = require(id); break; } catch {} }
if (!pw) throw new Error("Playwright not found: npm i -D playwright");
const browser = await pw.chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const page = await browser.newPage();
await page.goto("file://" + join(here, "deck.html"), { waitUntil: "load" });
await page.pdf({ path: join(here, "Artispreneur_Redesign_Presentation.pdf"), width: "13.333in", height: "7.5in", printBackground: true, preferCSSPageSize: true });
await browser.close();
console.log("done");

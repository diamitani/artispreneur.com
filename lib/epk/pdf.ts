import chromium from "@sparticuz/chromium";
import { chromium as playwright } from "playwright-core";
import { lookup } from "node:dns/promises";
import https from "node:https";
import { isPrivateOrReservedHost } from "@/lib/byok-url";

export const EPK_PDF_VIEWS = ["general", "booking", "media", "brand"] as const;
export type EpkPdfView = typeof EPK_PDF_VIEWS[number];

/** Fetch only public HTTPS images, pinning the checked address to close DNS rebinding. */
async function publicImage(raw: string): Promise<{ body: Buffer; contentType: string } | null> {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443") || isPrivateOrReservedHost(url.hostname)) return null;
    const addresses = await lookup(url.hostname, { all: true });
    if (!addresses.length || addresses.some((a) => isPrivateOrReservedHost(a.address))) return null;
    const address = addresses[0];
    return await new Promise((resolve) => {
      const req = https.get(url, { lookup: (_host, _options, cb) => cb(null, address.address, address.family), timeout: 8000 }, (res) => {
        const contentType = String(res.headers["content-type"] || "").split(";")[0];
        if (res.statusCode !== 200 || !/^image\/(png|jpeg|webp|gif)$/.test(contentType)) { res.destroy(); resolve(null); return; }
        const chunks: Buffer[] = []; let size = 0;
        res.on("data", (chunk: Buffer) => { size += chunk.length; if (size > 5_000_000) { res.destroy(); resolve(null); } else chunks.push(chunk); });
        res.on("end", () => resolve({ body: Buffer.concat(chunks), contentType }));
        res.on("error", () => resolve(null));
      });
      req.on("timeout", () => { req.destroy(); resolve(null); });
      req.on("error", () => resolve(null));
    });
  } catch { return null; }
}

/** Original designed HTML, not its markdown transcript. No page scripts or unrestricted network. */
export async function renderEpkPdf(html: string, view: EpkPdfView = "general"): Promise<Buffer> {
  if (!html || html.length > 500_000) throw new Error("Invalid EPK HTML");
  const browser = await playwright.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
  try {
    const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } });
    let imageCount = 0;
    await page.route("**/*", async (route) => {
      if (route.request().resourceType() === "image" && imageCount++ < 16) {
        const image = await publicImage(route.request().url());
        if (image) { await route.fulfill({ status: 200, ...image }); return; }
      }
      await route.abort();
    });
    await page.setContent(html, { waitUntil: "load", timeout: 30_000 });
    await page.evaluate((selected) => {
      document.querySelectorAll<HTMLElement>(".view").forEach((el) => { el.hidden = el.id !== selected; });
      document.body.setAttribute("data-view", selected);
    }, view);
    await page.emulateMedia({ media: "print" });
    return await page.pdf({ format: "Letter", printBackground: true, preferCSSPageSize: true });
  } finally { await browser.close(); }
}

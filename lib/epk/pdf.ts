import { existsSync } from "node:fs";
import { fitEpkLayout } from "./creative/layout-qa";
import { PDF_SERIF_CSS } from "./fonts/pdf-serif";
import chromium from "@sparticuz/chromium";
import { chromium as playwright } from "playwright-core";
import { safeRemoteFetch } from "@/lib/catana/safe-remote-fetch";

const MAC_CHROME_PATH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

async function launchPdfBrowser() {
  if (process.env.CHROMIUM_PATH) {
    return playwright.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true });
  }
  if (process.platform === "linux") {
    return playwright.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
  }
  if (process.platform === "darwin" && existsSync(MAC_CHROME_PATH)) {
    return playwright.launch({ executablePath: MAC_CHROME_PATH, headless: true });
  }
  return playwright.launch({ headless: true });
}

export const EPK_PDF_VIEWS = ["general", "booking", "media", "brand"] as const;
export type EpkPdfView = typeof EPK_PDF_VIEWS[number];

/** Fetch only public HTTPS images, pinning the checked address to close DNS rebinding. */
async function publicImage(raw: string): Promise<{ body: Buffer; contentType: string } | null> {
  try {
    const response = await safeRemoteFetch(raw, { maxBytes: 5_000_000, maxRedirects: 2 });
    const contentType = String(response.headers["content-type"] || "").split(";")[0];
    if (response.status !== 200 || !/^image\/(png|jpeg|webp|gif)$/.test(contentType)) return null;
    return { body: response.body, contentType };
  } catch { return null; }
}

/** Original designed HTML, not its markdown transcript. No page scripts or unrestricted network. */
export async function renderEpkPdf(html: string, view: EpkPdfView = "general", opts: { offlineEditorial?: boolean } = {}): Promise<Buffer> {
  if (!html || html.length > (opts.offlineEditorial ? 1_250_000 : 500_000)) throw new Error("Invalid EPK HTML");
  const browser = await launchPdfBrowser();
  try {
    const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } });
    let imageCount = 0;
    await page.route("**/*", async (route) => {
      if (!opts.offlineEditorial && route.request().resourceType() === "image" && imageCount++ < 16) {
        const image = await publicImage(route.request().url());
        if (image) { await route.fulfill({ status: 200, ...image }); return; }
      }
      await route.abort();
    });
    // addStyleTag waits on a load event that never arrives with scripts disabled.
    // Inline the trusted PDF-only font CSS before parsing instead.
    const pdfStyles = ".bio__img{background-position:center!important;background-size:cover!important;background-repeat:no-repeat!important}"
      + (html.includes("gallery-intro") ? PDF_SERIF_CSS : "");
    await page.setContent(html.replace("</head>", `<style>${pdfStyles}</style></head>`), { waitUntil: "load", timeout: 30_000 });
    if (html.includes("gallery-intro")) await page.evaluate(() => document.fonts.ready);
    await page.evaluate((selected) => {
      document.querySelectorAll<HTMLElement>(".view").forEach((el) => { el.hidden = el.id !== selected; });
      document.body.setAttribute("data-view", selected);
    }, view);
    await page.setViewportSize({ width: 816, height: 1056 });
    await page.emulateMedia({ media: "print" });
    if (opts.offlineEditorial) {
      const issues = await page.evaluate(() => Array.from(document.querySelectorAll<HTMLElement>(".sheet")).flatMap((sheet, idx) => {
        const el = sheet.getBoundingClientRect();
        const footer = sheet.querySelector("footer")?.getBoundingClientRect();
        const kids = Array.from(sheet.children).filter(c => !c.matches("footer,img"));
        const broken = Array.from(sheet.querySelectorAll("img")).some(img => !img.complete || img.naturalWidth < 430 || img.naturalHeight < 280);
        return broken || sheet.scrollWidth > sheet.clientWidth + 1 || kids.some(c => c.getBoundingClientRect().bottom > (footer?.top ?? el.bottom) - (footer ? 8 : -1)) ? [idx+1] : [];
      }));
      if (issues.length) throw new Error(`Editorial print QA did not pass on page(s): ${issues.join(", ")}`);
    } else await fitEpkLayout(page);
    return await page.pdf({ format: "Letter", printBackground: true, preferCSSPageSize: true });
  } finally { await browser.close(); }
}

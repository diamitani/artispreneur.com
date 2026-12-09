import { chromium } from 'playwright';
export async function renderPdfFromHtml(html: string): Promise<Buffer> {
  const browser = await chromium.launch({ headless: true });
  try { const page = await browser.newPage(); await page.setContent(html, { waitUntil: 'networkidle' }); return await page.pdf({ format: 'Letter', printBackground: true, margin: { top: '0.35in', right: '0.35in', bottom: '0.35in', left: '0.35in' } }); }
  finally { await browser.close(); }
}

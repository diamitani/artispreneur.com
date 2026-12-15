import type { Page } from "playwright-core";

/**
 * Taste audit for rendered EPKs. The checks follow the browser checks that
 * Taste Skill (tasteskill.dev, MIT, github.com/Leonxlnx/taste-skill) runs on
 * agent-built pages: uneven margins, text against the screen edge, empty
 * stretches and too few pictures, plus contrast, sideways scroll and small tap
 * targets. Geometry is measured in the browser; judging is a pure function so
 * it can be unit-tested without Chromium. No model or network calls.
 */

export const TASTE_WIDTHS = [1440, 768, 390] as const;

export interface TasteGeometry {
  width: number;
  scrollWidth: number;
  /** Left/right margins of the union of visible content inside <main>. */
  contentLeft: number;
  contentRight: number;
  /** Text boxes closer than 12px to either screen edge. */
  edgeTexts: string[];
  /** Largest vertical stretch (px) inside <main> with nothing visible. */
  largestGap: number;
  gapAt: number;
  /** Distinct photo sources painted on the page (img src or background-image url). */
  photosShown: number;
  /** Text whose contrast against its solid background is under WCAG AA. */
  lowContrast: { text: string; ratio: number; required: number }[];
  /** Buttons, tiles and nav links smaller than 24x24px (WCAG 2.5.8). */
  smallTargets: string[];
  /** Grids with a hole or a lone last item (e.g. 5 tiles in 4 columns). */
  orphanRows: string[];
  /** Headline or stat words split across two lines ("201 / 7"). */
  brokenWords: string[];
}

export type TasteCheckId = "broken-word" | "orphan-row" | "overflow" | "off-centre" | "edge-text" | "blank-gap" | "few-pictures" | "low-contrast" | "tap-target";
export interface TasteFinding { id: TasteCheckId; level: "fail" | "warn"; width: number; detail: string }

export function judgeTaste(g: TasteGeometry, opts: { photosSupplied: number }): TasteFinding[] {
  const out: TasteFinding[] = [];
  const at = (id: TasteCheckId, level: "fail" | "warn", detail: string) => out.push({ id, level, width: g.width, detail });
  if (g.scrollWidth > g.width + 1) at("overflow", "fail", `The page scrolls sideways by ${g.scrollWidth - g.width}px at ${g.width}.`);
  const skew = Math.abs(g.contentLeft - g.contentRight);
  if (skew > 40) at("off-centre", "fail", `Margins ${Math.round(g.contentLeft)}px left, ${Math.round(g.contentRight)}px right at ${g.width}.`);
  else if (skew > 16) at("off-centre", "warn", `Margins differ by ${Math.round(skew)}px at ${g.width}.`);
  if (g.edgeTexts.length) at("edge-text", g.width <= 480 ? "fail" : "warn", `Text within 12px of the screen edge at ${g.width}: ${g.edgeTexts.slice(0, 3).join(" | ")}`);
  if (g.largestGap > 600) at("blank-gap", "fail", `A ${Math.round(g.largestGap)}px stretch holds nothing (at y=${Math.round(g.gapAt)}).`);
  else if (g.largestGap > 360) at("blank-gap", "warn", `A ${Math.round(g.largestGap)}px stretch holds nothing (at y=${Math.round(g.gapAt)}).`);
  // Only the artist's own photos count; the kit never pads the page with stock.
  const wanted = Math.min(opts.photosSupplied, 8);
  if (wanted > 0 && g.photosShown < wanted) at("few-pictures", "fail", `Only ${g.photosShown} of ${wanted} supplied photos are on the page.`);
  for (const c of g.lowContrast.slice(0, 5)) at("low-contrast", "fail", `"${c.text}" is ${c.ratio.toFixed(2)}:1, needs ${c.required}:1.`);
  if (g.brokenWords.length) at("broken-word", "fail", `Words split across lines at ${g.width}: ${g.brokenWords.slice(0, 3).join(", ")}`);
  if (g.orphanRows.length && g.width > 820) at("orphan-row", "warn", `Grid with an empty cell or a lone last item: ${g.orphanRows.slice(0, 3).join(", ")}.`);
  if (g.smallTargets.length && g.width <= 480) at("tap-target", "fail", `Tap targets under 24px: ${g.smallTargets.slice(0, 3).join(" | ")}`);
  return out;
}

/** Runs inside the page. Kept self-contained: no closures over Node values. */
function measure(): TasteGeometry {
  const width = document.documentElement.clientWidth;
  const main = document.querySelector("main") || document.body;
  const visible = (el: Element) => {
    if (el.closest('[hidden],.ticker,.skip,[aria-hidden="true"],.views,nav')) return false;
    const s = getComputedStyle(el as HTMLElement);
    const r = el.getBoundingClientRect();
    return s.display !== "none" && s.visibility !== "hidden" && Number(s.opacity) > 0.05 && r.width > 0 && r.height > 0;
  };
  const textEls = Array.from(main.querySelectorAll<HTMLElement>("h1,h2,h3,p,a,li,dd,dt,span,b,small,time,strong")).filter((el) =>
    visible(el) && Array.from(el.childNodes).some((n) => n.nodeType === 3 && (n.textContent || "").trim().length > 1));
  const bgUrl = (el: Element) => (getComputedStyle(el).backgroundImage.match(/url\(["']?([^"')]+)/) || [])[1];
  const pictures = Array.from(main.querySelectorAll<HTMLElement>("img,[role=img],.hero__img,.gallery__img,.card__img,.bio__img")).filter(visible);
  const sources = new Set<string>();
  for (const p of pictures) { const src = p instanceof HTMLImageElement ? p.currentSrc || p.src : bgUrl(p); if (src) sources.add(src); }

  const scrollY = window.scrollY;
  const boxes = [...textEls, ...pictures, ...Array.from(main.querySelectorAll<HTMLElement>(".btn,.tile,.stat,.card,.quote,.facts,.rider__item,.disco__row,.booking"))]
    .filter(visible).map((el) => el.getBoundingClientRect());
  let contentLeft = width, contentRight = width;
  for (const r of boxes) {
    if (r.width >= width - 2) continue; // full-bleed bands are not content edges
    contentLeft = Math.min(contentLeft, r.left);
    contentRight = Math.min(contentRight, width - r.right);
  }
  const spans = boxes.map((r) => [r.top + scrollY, r.bottom + scrollY] as [number, number]).sort((a, b) => a[0] - b[0]);
  // Solid section backgrounds and borders are design, not emptiness: a filled band counts as content.
  const bands = Array.from(main.querySelectorAll<HTMLElement>("section,header,.booking .wrap,.bento__tile")).filter((el) => {
    const s = getComputedStyle(el); return visible(el) && s.backgroundImage === "none" && s.backgroundColor !== getComputedStyle(document.body).backgroundColor && s.backgroundColor !== "rgba(0, 0, 0, 0)";
  }).map((el) => { const r = el.getBoundingClientRect(); return [r.top + scrollY, r.bottom + scrollY] as [number, number]; });
  const all = [...spans, ...bands].sort((a, b) => a[0] - b[0]);
  let largestGap = 0, gapAt = 0, reach = all[0]?.[1] ?? 0;
  for (const [top, bottom] of all.slice(1)) {
    if (top - reach > largestGap) { largestGap = top - reach; gapAt = reach; }
    reach = Math.max(reach, bottom);
  }

  const edgeTexts = textEls.filter((el) => { const r = el.getBoundingClientRect(); return r.left < 12 || r.right > width - 12; })
    .map((el) => (el.textContent || "").trim().slice(0, 40));

  const parse = (c: string) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const [r, g, b, a = "1"] = m[1].split(/\s*,\s*/); return [Number(r), Number(g), Number(b), Number(a)]; };
  const lum = ([r, g, b]: number[]) => [r, g, b].map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const lowContrast: TasteGeometry["lowContrast"] = [];
  for (const el of textEls) {
    const fg = parse(getComputedStyle(el).color); if (!fg) continue;
    let node: HTMLElement | null = el, bg: number[] | null = null, overImage = false;
    while (node) {
      const s = getComputedStyle(node);
      if (s.backgroundImage !== "none" && !s.backgroundImage.startsWith("linear-gradient(rgba(0, 0, 0, 0)")) { overImage = true; break; }
      const c = parse(s.backgroundColor); if (c && c[3] > 0.9) { bg = c; break; }
      node = node.parentElement;
    }
    if (overImage) continue;
    bg = bg || parse(getComputedStyle(document.body).backgroundColor) || [255, 255, 255, 1];
    const a = fg[3];
    const mixed = [0, 1, 2].map((i) => fg[i] * a + bg![i] * (1 - a));
    const [l1, l2] = [lum(mixed), lum(bg)].sort((x, y) => y - x);
    const ratio = (l1 + 0.05) / (l2 + 0.05);
    const s = getComputedStyle(el); const size = parseFloat(s.fontSize); const bold = Number(s.fontWeight) >= 700;
    const required = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
    if (ratio < required) lowContrast.push({ text: (el.textContent || "").trim().slice(0, 40), ratio, required });
  }
  const smallTargets = Array.from(main.querySelectorAll<HTMLElement>(".btn,.tile,button")).filter(visible)
    .filter((el) => { const r = el.getBoundingClientRect(); return r.height < 24 || r.width < 24; })
    .map((el) => (el.textContent || "").trim().slice(0, 30));
  const orphanRows: string[] = [];
  for (const grid of Array.from(main.querySelectorAll<HTMLElement>(".gallery,.tiles,.credits,.stats,.cards,.rider,.quotes,.booking__asks,.bento"))) {
    if (!visible(grid) || getComputedStyle(grid).display !== "grid") continue;
    const kids = Array.from(grid.children).filter(visible).map((k) => k.getBoundingClientRect());
    if (kids.length < 2) continue;
    const box = grid.getBoundingClientRect();
    // Holes and stragglers both show up as unfilled grid area (gaps cost ~5%).
    const filled = kids.reduce((sum, k) => sum + k.width * k.height, 0) / Math.max(1, box.width * box.height);
    if (filled < 0.8) orphanRows.push(`${grid.className.split(" ")[0]} ${Math.round(filled * 100)}% filled`);
  }
  const brokenWords: string[] = [];
  for (const el of Array.from(document.querySelectorAll<HTMLElement>(".hero__name,.stat__value,.booking__title,.card__title,.tile__name,.glance__value,.tile__value"))) {
    if (!visible(el)) continue;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent || "";
      for (const m of Array.from(text.matchAll(/\S+/g))) {
        const range = document.createRange();
        range.setStart(node, m.index!); range.setEnd(node, m.index! + m[0].length);
        const rows = new Set(Array.from(range.getClientRects()).filter((r) => r.width > 0).map((r) => Math.round(r.top)));
        if (rows.size > 1) brokenWords.push(m[0]);
      }
    }
  }
  return { width, scrollWidth: document.documentElement.scrollWidth, contentLeft, contentRight, edgeTexts, largestGap, gapAt, photosShown: sources.size, lowContrast, smallTargets, orphanRows, brokenWords };
}

export interface TasteReport { status: "passed" | "warnings" | "failed"; findings: TasteFinding[]; widths: number[] }

/** Measure at desktop, tablet and phone widths; the caller decides whether to fix and re-run. */
export async function runTasteAudit(page: Page, opts: { photosSupplied: number; widths?: readonly number[] }): Promise<TasteReport> {
  const widths = [...(opts.widths || TASTE_WIDTHS)];
  const findings: TasteFinding[] = [];
  // tsx/esbuild may wrap nested functions in __name(); define it in the page so measure() runs.
  await page.evaluate("globalThis.__name = globalThis.__name || ((fn) => fn)");
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ media: "screen" });
    findings.push(...judgeTaste(await page.evaluate(measure), opts));
  }
  return { status: findings.some((f) => f.level === "fail") ? "failed" : findings.length ? "warnings" : "passed", findings, widths };
}

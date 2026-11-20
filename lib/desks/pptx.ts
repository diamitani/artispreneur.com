/**
 * Build a branded PowerPoint (.pptx) from a Library output, in the browser.
 * Artispreneur brand: red #C0272D, gold #F5C100, Georgia headings, Arial body.
 */
import { markdownToSlides } from "./slides";

const RED = "C0272D";
const GOLD = "F5C100";
const INK = "1A1A1A";
const GRAY = "4A4A4A";

type PptxCtor = typeof import("pptxgenjs").default;

/** Build the branded deck. Shared by the browser download and server-side file export. */
export function buildDeck(PptxGenJS: PptxCtor, title: string, body: string) {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE"; // 13.33 x 7.5 in
  pptx.title = title;
  pptx.company = "Artispreneur";

  const slides = markdownToSlides(title, body);
  slides.forEach((s, i) => {
    const slide = pptx.addSlide();
    slide.background = { color: "FFFFFF" };
    if (i === 0) {
      slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.35, fill: { color: RED } });
      slide.addText(s.title, { x: 0.8, y: 2.3, w: 11.7, h: 1.6, fontFace: "Georgia", fontSize: 44, bold: true, color: INK });
      slide.addShape(pptx.ShapeType.rect, { x: 0.8, y: 4.0, w: 1.6, h: 0.08, fill: { color: GOLD } });
      slide.addText(s.lines[0] ?? "Art Means Business.", {
        x: 0.8, y: 4.25, w: 11.7, h: 0.8, fontFace: "Arial", fontSize: 20, color: GRAY,
      });
    } else {
      slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.18, h: 7.5, fill: { color: RED } });
      slide.addText(s.title, { x: 0.7, y: 0.45, w: 11.9, h: 0.9, fontFace: "Georgia", fontSize: 30, bold: true, color: INK });
      slide.addShape(pptx.ShapeType.rect, { x: 0.7, y: 1.35, w: 1.1, h: 0.06, fill: { color: GOLD } });
      if (s.lines.length) {
        slide.addText(
          s.lines.map((l) => ({ text: l, options: { bullet: { indent: 18 }, breakLine: true } })),
          { x: 0.7, y: 1.65, w: 11.9, h: 5.1, fontFace: "Arial", fontSize: s.lines.length > 6 ? 16 : 20, color: INK, valign: "top", paraSpaceAfter: 8 },
        );
      }
    }
    slide.addText("Art Means Business.", { x: 0.7, y: 6.95, w: 6, h: 0.35, fontFace: "Arial", fontSize: 10, color: GRAY });
  });
  return pptx;
}

export async function downloadPptx(title: string, body: string): Promise<void> {
  const { default: PptxGenJS } = await import("pptxgenjs");
  const pptx = buildDeck(PptxGenJS, title, body);
  const fileName =
    (title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "artispreneur-deck") + ".pptx";
  await pptx.writeFile({ fileName });
}

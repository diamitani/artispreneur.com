import { z } from "zod";
import { executeEpkKitPipeline } from "./epk-kit";
import { DESIGN_FAMILIES } from "./creative/direction";
import type { EpkPdfView } from "./pdf";

const family = z.enum(DESIGN_FAMILIES);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(d.valueOf()) && d.toISOString().slice(0, 10) === value;
});
const musicUrl = z.string().url().refine(u => {
  const url = new URL(u);
  return url.protocol === "https:" && !url.username && !url.password && ["open.spotify.com", "music.apple.com"].includes(url.hostname);
});
const text = z.string().trim().min(1).max(160);
export const epkSkillInput = z.object({
  audience: z.enum(["general", "booking", "brand", "media"]),
  variants: z.array(family).min(1).max(4).refine(v => new Set(v).size === v.length),
  artist: z.object({
    artistName: text, currentCity: text, genreMain: text, artistType: z.array(text).min(1).max(4),
    emailAddress: z.string().trim().email(), musicTheme: text.optional(),
    spotifyLink: musicUrl.optional().refine(u => !u || new URL(u).hostname === "open.spotify.com"),
    appleMusicLink: musicUrl.optional().refine(u => !u || new URL(u).hostname === "music.apple.com"),
    technicalRider: z.string().trim().min(1).max(500).optional(),
    releases: z.array(z.object({title: text, type: z.enum(["Single", "EP", "Album"]), date, notes: text.optional()}).strict()).max(12).optional(),
  }).strict(),
}).strict();

/** Pure intake and render workflow. No provider, upload, publication, or external read. */
export async function runEpkSkill(raw: unknown, renderPdf: (html: string, view: EpkPdfView) => Promise<Buffer>) {
  const input = epkSkillInput.parse(raw);
  const variants = [];
  for (const style of input.variants) {
    const kit = await executeEpkKitPipeline({ ...input.artist, creativeBrief: { family: style } }, input.audience);
    if (!kit.qa?.passed || kit.audit?.verdict === "BLOCK" || kit.runStatus === "failed") throw new Error(`EPK ${style} failed quality checks`);
    // The existing full-kit layout reserves a separate intro page. Do not force
    // that break for a short audience brief: let semantic sections fill the page.
    const printLayout = '<style>@media print{.page-1{break-after:auto!important;page-break-after:auto!important}.page-break{break-before:auto!important;page-break-before:auto!important;padding-top:0!important}.footer{break-inside:avoid}}</style>';
    const pdf = await renderPdf(kit.pdfPrintableHtml.replace('</head>', `${printLayout}</head>`), input.audience);
    if (pdf.length < 1000 || pdf.subarray(0, 5).toString() !== "%PDF-") throw new Error("EPK PDF was not rendered");
    variants.push({ family: style, html: kit.htmlOutput, pdf, receipt: { status: kit.runStatus, gates: kit.specGates, qa: kit.qa, claims: kit.audit?.verdict } });
  }
  return { input, variants, published: false, musicLinksVerified: false };
}

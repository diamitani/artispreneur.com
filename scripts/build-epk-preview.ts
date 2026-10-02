/**
 * Regenerates public/epk-showcase/v2-preview.html — the visual preview of the
 * EPK builder's Design System v2 output, rendered by the real engine.
 *   npm run epk:preview
 */
import { writeFileSync } from "node:fs";
import { executeEpkBuilderPipeline } from "../lib/epk/epk-builder-engine";
import { PREVIEW_ARTIST } from "../lib/epk/preview-sample";

executeEpkBuilderPipeline(PREVIEW_ARTIST, "general").then((epk) => {
  writeFileSync("public/epk-showcase/v2-preview.html", epk.htmlOutput);
  console.log(`Wrote public/epk-showcase/v2-preview.html (readiness ${epk.qa?.readiness?.score}/100)`);
});

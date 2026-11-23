import type { Page } from "playwright-core";
export interface LayoutQaResult { checks: number; revisions: number; status: "passed"; visualReview: "required" }
/** Browser geometry QA, not a claim that a model reviewed the screenshot. No model/network calls. */
export async function fitEpkLayout(page: Page): Promise<LayoutQaResult> {
  for (let revision = 0; revision <= 2; revision++) {
    const issues = await page.evaluate(() => {
      const width = document.documentElement.clientWidth;
      return Array.from(document.querySelectorAll<HTMLElement>("h1,h2,h3,p,a,li,dd,.stat__value,.credit")).filter((el) => {
        if (el.closest('[hidden],.ticker,.skip,[aria-hidden="true"]')) return false;
        const r = el.getBoundingClientRect(), style = getComputedStyle(el);
        if (r.width === 0 || r.height === 0 || style.visibility === "hidden" || style.display === "none") return false;
        return r.right > width + 2 || r.left < -2 || el.scrollWidth > el.clientWidth + 3;
      }).length;
    });
    if (!issues) return { checks: revision + 1, revisions: revision, status: "passed", visualReview: "required" };
    if (revision === 2) throw new Error("EPK layout still overflows after two fit revisions. Review the design before exporting.");
    await page.addStyleTag({ content: revision === 0
      ? "h1,h2,h3,p,a,li,dd,.stat__value,.credit{overflow-wrap:anywhere!important;min-width:0!important}.btn{max-width:100%!important}.bio,.cards,.credits,.tiles,.gallery-intro,.poster-stage{min-width:0!important}.disco__row{gap:12px!important}"
      : ".hero__name{font-size:54px!important}.hero__tag{font-size:15px!important}.card__title{font-size:20px!important}.stats,.tiles{grid-template-columns:repeat(2,minmax(0,1fr))!important}.bio,.gallery-intro{gap:18px!important}.nav__links{gap:12px!important}" });
  }
  throw new Error("EPK layout check failed");
}

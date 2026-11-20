/**
 * Widget resource registry for the Artispreneur ChatGPT plugin (D6).
 *
 * WS2 serves resources/list + resources/read from WIDGET_RESOURCES: the
 * resource URI is the cache key (versioned; publish a new URI on breaking
 * HTML/JS/CSS changes), the HTML is fully self-contained, and the CSP
 * declares no external domains. DOMAIN is the documented default dedicated
 * origin; the submission portal may assign a unique per-plugin domain —
 * if it does, update DOMAIN here (single place) and re-verify.
 */
import { EPK_OUTLINE_WIDGET_HTML } from "./epk-outline";
import { RELEASE_CHECKLIST_WIDGET_HTML } from "./release-checklist";

export const DOMAIN = "https://web-sandbox.oaiusercontent.com";

export const WIDGET_MIME_TYPE = "text/html;profile=mcp-app" as const;

export const RELEASE_CHECKLIST_WIDGET_URI =
  "ui://artispreneur/release-checklist/v1.html";
export const EPK_OUTLINE_WIDGET_URI = "ui://artispreneur/epk-outline/v1.html";

export interface WidgetCsp {
  connectDomains: string[];
  resourceDomains: string[];
  frameDomains: string[];
}

export interface WidgetResource {
  html: string;
  mimeType: typeof WIDGET_MIME_TYPE;
  csp: WidgetCsp;
  domain: string;
  displayModes: string[];
}

/** Widgets are fully self-contained: no external fetches, assets, or frames. */
const SELF_CONTAINED_CSP = (): WidgetCsp => ({
  connectDomains: [],
  resourceDomains: [],
  frameDomains: [],
});

export const WIDGET_RESOURCES: Record<string, WidgetResource> = {
  [RELEASE_CHECKLIST_WIDGET_URI]: {
    html: RELEASE_CHECKLIST_WIDGET_HTML,
    mimeType: WIDGET_MIME_TYPE,
    csp: SELF_CONTAINED_CSP(),
    domain: DOMAIN,
    displayModes: ["inline"],
  },
  [EPK_OUTLINE_WIDGET_URI]: {
    html: EPK_OUTLINE_WIDGET_HTML,
    mimeType: WIDGET_MIME_TYPE,
    csp: SELF_CONTAINED_CSP(),
    domain: DOMAIN,
    displayModes: ["inline", "fullscreen"],
  },
};

export { EPK_OUTLINE_WIDGET_HTML, RELEASE_CHECKLIST_WIDGET_HTML };

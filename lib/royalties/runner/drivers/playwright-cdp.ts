/**
 * Playwright driver over CDP. Two backends, chosen by env (setup required):
 *  - Cloudflare Browser Run (Browser Rendering): CLOUDFLARE_ACCOUNT_ID +
 *    CLOUDFLARE_BROWSER_API_TOKEN (token needs "Browser Rendering - Edit").
 *  - Any CDP endpoint: BROWSER_CDP_URL (e.g. a Vercel Sandbox or self-hosted
 *    Chromium), optional BROWSER_CDP_TOKEN sent as a Bearer header.
 *
 * Never enable Playwright tracing, video or DEBUG=pw:api for these runs: they
 * would record typed values. Screenshots use Playwright's `mask` option, which
 * paints a solid box over each sensitive field before the bytes exist.
 */
import type { BrowserDriver, Target } from "../types";

type PwPage = import("playwright-core").Page;
type PwBrowser = import("playwright-core").Browser;
type PwLocator = import("playwright-core").Locator;

export function browserRunnerConfig(): { endpoint: string; headers: Record<string, string>; provider: "cloudflare" | "cdp" } | null {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_BROWSER_API_TOKEN;
  if (account && token) {
    return {
      endpoint: `wss://api.cloudflare.com/client/v4/accounts/${account}/browser-run/devtools/browser?keep_alive=600000`,
      headers: { Authorization: `Bearer ${token}` },
      provider: "cloudflare",
    };
  }
  const url = process.env.BROWSER_CDP_URL;
  if (url) {
    const bearer = process.env.BROWSER_CDP_TOKEN;
    return { endpoint: url, headers: bearer ? { Authorization: `Bearer ${bearer}` } : {}, provider: "cdp" };
  }
  return null;
}

export function runnerEnabled(): boolean {
  return process.env.ROYALTIES_RUNNER_ENABLED === "true" && browserRunnerConfig() !== null;
}

export class PlaywrightCdpDriver implements BrowserDriver {
  private constructor(private readonly browser: PwBrowser, private readonly page: PwPage) {}

  static async connect(): Promise<PlaywrightCdpDriver> {
    const cfg = browserRunnerConfig();
    if (!cfg) throw new Error("browser_runner_not_configured");
    const { chromium } = await import("playwright-core");
    const browser = await chromium.connectOverCDP(cfg.endpoint, { headers: cfg.headers, timeout: 30_000 });
    const context = browser.contexts()[0] ?? (await browser.newContext());
    const page = context.pages()[0] ?? (await context.newPage());
    page.setDefaultTimeout(20_000);
    return new PlaywrightCdpDriver(browser, page);
  }

  private locate(t: Target): PwLocator {
    if (t.label) return this.page.getByLabel(t.label, { exact: false }).first();
    if (t.role) return this.page.getByRole(t.role, t.name ? { name: t.name } : undefined).first();
    if (t.css) return this.page.locator(t.css).first();
    throw new Error("target_has_no_locator");
  }

  async goto(url: string) {
    await this.page.goto(url, { waitUntil: "domcontentloaded" });
  }
  async fill(t: Target, value: string) {
    try {
      await this.locate(t).fill(value);
    } catch {
      // Playwright errors can echo the value; replace with a value-free message.
      throw new Error(`Couldn't find the field "${t.label ?? t.name ?? t.css}" on the page.`);
    }
  }
  async select(t: Target, value: string) {
    try {
      await this.locate(t).selectOption({ label: value });
    } catch {
      throw new Error(`Couldn't choose an option for "${t.label ?? t.name ?? t.css}".`);
    }
  }
  async check(t: Target) {
    await this.locate(t).check();
  }
  async click(t: Target) {
    await this.locate(t).click();
  }
  async wait(t: Target) {
    await this.locate(t).waitFor();
  }
  async screenshot(mask: Target[]) {
    const buf = await this.page.screenshot({ fullPage: true, mask: mask.map((m) => this.locate(m)), maskColor: "#1A1A1A" });
    return new Uint8Array(buf);
  }
  async url() {
    return this.page.url();
  }
  async close() {
    await this.browser.close().catch(() => undefined);
  }

  /**
   * Cloudflare Browser Run human-in-the-loop: Live View + structured handoff.
   * Only on the Cloudflare backend. Session recordings must stay OFF for
   * these runs (they would capture typed values).
   */
  async handoff(instructions: string, timeoutMs: number, onLiveView: (url: string) => Promise<void>) {
    if (browserRunnerConfig()?.provider !== "cloudflare") return { outcome: "failed" as const, reason: "live_view_unavailable" };
    type Cdp = { send(method: string, params?: Record<string, unknown>): Promise<Record<string, unknown>>; once(event: string, cb: (e: Record<string, unknown>) => void): void };
    const cdp = (await this.page.context().newCDPSession(this.page)) as unknown as Cdp;
    const done = new Promise<{ outcome: "done" | "failed"; reason?: string }>((resolve) =>
      cdp.once("Cloudflare.handoffComplete", (e) => resolve(e.success ? { outcome: "done" } : { outcome: "failed", reason: String(e.reason ?? "") })),
    );
    const live = await cdp.send("Cloudflare.getLiveView", { mode: "tab" });
    await onLiveView(String(live.devtoolsFrontendUrl ?? ""));
    await cdp.send("Cloudflare.handoff", { instructions: instructions.slice(0, 500), timeout: Math.min(timeoutMs, 1_800_000) });
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<{ outcome: "timeout" }>((resolve) => {
      timer = setTimeout(() => resolve({ outcome: "timeout" }), timeoutMs);
    });
    try {
      return await Promise.race([done, timeout]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}

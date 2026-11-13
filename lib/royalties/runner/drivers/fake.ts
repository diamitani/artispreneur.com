/** In-memory browser driver for tests: records actions, never touches a network. */
import type { BrowserDriver, Target } from "../types";

export interface FakeAction {
  op: string;
  target?: string;
  value?: string;
}

export class FakeDriver implements BrowserDriver {
  readonly actions: FakeAction[] = [];
  readonly masksSeen: Target[][] = [];
  private current = "about:blank";
  /** Make fill throw with a message that includes the value (like some drivers do). */
  constructor(private readonly opts: { failOnFillOf?: string } = {}) {}

  private key(t: Target): string {
    return t.label ?? t.name ?? t.css ?? "?";
  }
  async goto(url: string) {
    this.current = url;
    this.actions.push({ op: "goto", value: url });
  }
  async fill(t: Target, value: string) {
    if (this.opts.failOnFillOf && this.key(t) === this.opts.failOnFillOf) throw new Error(`locator.fill: element not found while typing "${value}"`);
    this.actions.push({ op: "fill", target: this.key(t), value });
  }
  async select(t: Target, value: string) {
    this.actions.push({ op: "select", target: this.key(t), value });
  }
  async check(t: Target) {
    this.actions.push({ op: "check", target: this.key(t) });
  }
  async click(t: Target) {
    this.actions.push({ op: "click", target: this.key(t) });
  }
  async wait(t: Target) {
    this.actions.push({ op: "wait", target: this.key(t) });
  }
  async screenshot(mask: Target[]) {
    this.masksSeen.push(mask);
    this.actions.push({ op: "screenshot" });
    return new Uint8Array([137, 80, 78, 71]);
  }
  async url() {
    return this.current;
  }
  async close() {
    this.actions.push({ op: "close" });
  }
}

/**
 * End-to-end proof that the royalties portal runner really drives a browser.
 *
 * Starts a local headless Chromium with a DevTools (CDP) port, points
 * BROWSER_CDP_URL at it, and runs the real BMI writer-registration plan
 * through the real PlaywrightCdpDriver against a local practice form that
 * carries the same field labels. Nothing here touches a live portal.
 *
 * Proves: label-based fills land in the right fields, the secret is typed
 * only into the page (never into the log/result), screenshots come back,
 * and the form is NOT submitted until the artist's hash-bound confirmation.
 *
 * Skips (does not fail) when no Chromium is installed on the machine.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { randomBytes } from "node:crypto";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.SENSITIVE_DATA_KEY = randomBytes(32).toString("hex");

import { MemorySensitiveStore } from "../lib/secure/store";
import { buildPlan, planHash } from "../lib/royalties/runner/plan";
import { runPlan } from "../lib/royalties/runner/runner";
import { MemoryAuditSink } from "../lib/royalties/runner/audit";
import { PlaywrightCdpDriver } from "../lib/royalties/runner/drivers/playwright-cdp";
import type { ArtistProfile, FormFillPlan } from "../lib/royalties/runner/types";

const USER = "00000000-0000-4000-8000-000000000002";
const profile: ArtistProfile = {
  legalFirstName: "Solana", legalLastName: "Ray", email: "solana@example.com", phone: "312-555-0100", dateOfBirth: "1998-04-02",
  addressLine1: "1 Main St", city: "Chicago", region: "IL", postalCode: "60601", country: "United States", citizenship: "United States",
};

function chromiumPath(): string | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const p = require("playwright-core").chromium.executablePath() as string;
    return p && existsSync(p) ? p : null;
  } catch {
    return null;
  }
}

/** A practice form built from the plan's own labels, so the test follows the template. */
function practiceForm(plan: FormFillPlan): string {
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const fields = plan.steps.flatMap((s, n) =>
    s.op === "fill" && s.target.label ? [`<label>${esc(s.target.label)} <input name="f${n}" data-field="${esc(s.field)}"></label><br>`] : [],
  );
  return `<!doctype html><html><body><h1>Practice writer application</h1>
<form method="post" action="/submitted">${fields.join("\n")}<button type="submit">Submit</button></form></body></html>`;
}

async function startChromium(bin: string): Promise<{ proc: ChildProcess; ws: string; dir: string }> {
  const dir = mkdtempSync(join(tmpdir(), "runner-cdp-"));
  const proc = spawn(bin, ["--headless=new", "--no-sandbox", "--disable-gpu", "--remote-debugging-port=0", `--user-data-dir=${dir}`, "about:blank"], {
    stdio: ["ignore", "ignore", "pipe"],
    // Own process group, so cleanup can stop Chromium's helper processes too.
    detached: process.platform !== "win32",
  });
  const ws = await new Promise<string>((resolve, reject) => {
    let buf = "";
    const timer = setTimeout(() => reject(new Error("chromium did not start")), 20_000);
    proc.stderr!.on("data", (d: Buffer) => {
      buf += d.toString();
      const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });
    proc.on("exit", () => reject(new Error("chromium exited early")));
  });
  return { proc, ws, dir };
}

/**
 * Stop Chromium and its helper processes, then delete the temp profile.
 * Killing only the parent left helpers writing into the profile, and the
 * delete failed with ENOTEMPTY after every assertion had passed. Cleanup is
 * best effort: a leftover temp folder is not a test failure.
 */
async function stopChromium(chrome: { proc: ChildProcess; dir: string }): Promise<void> {
  const exited = chrome.proc.exitCode !== null ? Promise.resolve() : new Promise<void>((r) => chrome.proc.once("exit", () => r()));
  try {
    if (chrome.proc.pid && process.platform !== "win32") process.kill(-chrome.proc.pid, "SIGKILL");
    else chrome.proc.kill("SIGKILL");
  } catch {
    chrome.proc.kill("SIGKILL");
  }
  await Promise.race([exited, new Promise((r) => setTimeout(r, 5000))]);
  try {
    rmSync(chrome.dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  } catch (err) {
    console.warn(`left temp profile ${chrome.dir}: ${(err as Error).message}`);
  }
}

test("portal runner drives a real browser over CDP and waits for the artist's confirmation", async (t) => {
  const bin = chromiumPath();
  if (!bin) {
    t.skip("no Chromium installed on this machine");
    return;
  }

  const store = new MemorySensitiveStore();
  const meta = await store.put(USER, "ssn", "123456789", "6789");
  const plan = buildPlan({ userId: USER, destination: "bmi", purpose: "writer_registration", profile, taxId: { token: meta.token, kind: "ssn", last4: "6789" } });
  // Pauses are for the artist (account creation, ID check, payment); drop them so the run reaches submit.
  plan.steps = plan.steps.filter((s) => s.op !== "pause");

  const submissions: URLSearchParams[] = [];
  const html = practiceForm(plan);
  const server: Server = createServer((req, res) => {
    if (req.method === "POST") {
      let body = "";
      req.on("data", (c) => (body += c));
      req.on("end", () => {
        submissions.push(new URLSearchParams(body));
        res.writeHead(200, { "content-type": "text/html" }).end("<h1>Application received</h1>");
      });
      return;
    }
    res.writeHead(200, { "content-type": "text/html" }).end(html);
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  const port = (server.address() as { port: number }).port;
  const first = plan.steps[0];
  assert.equal(first.op, "goto");
  if (first.op === "goto") first.url = `http://127.0.0.1:${port}/apply`;

  const chrome = await startChromium(bin);
  const saved = { ...process.env };
  delete process.env.CLOUDFLARE_ACCOUNT_ID;
  delete process.env.CLOUDFLARE_BROWSER_API_TOKEN;
  process.env.BROWSER_CDP_URL = chrome.ws;

  try {
    // 1) No confirmation: fills everything, then stops before submit.
    const driver = await PlaywrightCdpDriver.connect();
    const audit = new MemoryAuditSink();
    const blocked = await runPlan({ runId: "e2e-1", plan, profile, driver, store, audit, confirmation: null });
    assert.equal(blocked.status, "blocked", blocked.error);
    assert.equal(blocked.error, "confirmation_required");
    assert.equal(submissions.length, 0, "nothing submitted without the artist's confirmation");
    assert.ok(blocked.screenshots.length >= 1, "took a screenshot");
    const png = blocked.screenshots[0].png;
    assert.deepEqual(Array.from(png.slice(0, 4)), [0x89, 0x50, 0x4e, 0x47], "screenshot is a real PNG");
    assert.ok(!JSON.stringify({ log: blocked.log, audit: audit.events }).includes("123456789"), "SSN never in the log or audit");
    await driver.close();

    // 2) With the artist's confirmation of this exact plan: fills and submits.
    const driver2 = await PlaywrightCdpDriver.connect();
    const ok = await runPlan({
      runId: "e2e-2", plan, profile, driver: driver2, store, audit: new MemoryAuditSink(),
      confirmation: { userId: USER, planHash: planHash(plan, profile), confirmedAt: new Date().toISOString() },
    });
    assert.equal(ok.status, "completed", ok.error);
    assert.equal(submissions.length, 1, "submitted once");
    const sent = submissions[0];
    const valueFor = (field: string) => {
      const n = plan.steps.findIndex((s) => s.op === "fill" && s.field === field);
      return sent.get(`f${n}`);
    };
    assert.equal(valueFor("Legal first name"), "Solana");
    assert.equal(valueFor("City"), "Chicago");
    assert.equal(valueFor("Email"), "solana@example.com");
    assert.equal(valueFor("SSN"), "123456789", "secret typed into the page only");
    assert.match(ok.finalUrl ?? "", /\/submitted$/);
    await driver2.close();
  } finally {
    process.env = saved;
    server.close();
    await stopChromium(chrome);
  }
});

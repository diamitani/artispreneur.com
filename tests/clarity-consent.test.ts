import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CLARITY_PROJECT_ID,
  CONSENT_KEY,
  applyClarityState,
  clarityAllowed,
  getAnalyticsConsent,
  isClarityAllowedPath,
  setAnalyticsConsent,
  type ClarityDoc,
  type ClarityWin,
  type ConsentStorage,
} from "../lib/analytics/clarity-consent";

function memStorage(initial: Record<string, string> = {}): ConsentStorage & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = v;
    },
  };
}

// ------------------------------------------------------------ consent store

test("consent defaults to null, round-trips, and rejects garbage", () => {
  const s = memStorage();
  assert.equal(getAnalyticsConsent(s), null);
  setAnalyticsConsent(s, "granted");
  assert.equal(getAnalyticsConsent(s), "granted");
  setAnalyticsConsent(s, "denied");
  assert.equal(getAnalyticsConsent(s), "denied");
  s.data[CONSENT_KEY] = "yes please";
  assert.equal(getAnalyticsConsent(s), null, "unrecognized values read as no choice");
});

// ------------------------------------------------------------- route guard

test("public marketing pages allow Clarity", () => {
  for (const p of ["/", "/about", "/pricing", "/epks", "/academy", "/blog/post-slug", "/services", "/directory"]) {
    assert.equal(isClarityAllowedPath(p), true, p);
  }
});

test("auth, billing, claims and data-entry pages never allow Clarity", () => {
  for (const p of [
    "/login",
    "/signup",
    "/recover",
    "/oauth/decision",
    "/auth/callback",
    "/billing",
    "/billing/success",
    "/intake",
    "/first-session",
    "/official",
    "/claims",
    "/claim/x",
    "/app/home",
    "/api/chat",
    "/academy/dashboard",
    "/admin",
    "/settings/email",
  ]) {
    assert.equal(isClarityAllowedPath(p), false, p);
  }
});

test("queries and trailing slashes do not smuggle a denied route past the guard", () => {
  assert.equal(isClarityAllowedPath("/login?next=/app"), false);
  assert.equal(isClarityAllowedPath("/billing/"), false);
  assert.equal(isClarityAllowedPath("/pricing/?utm=x"), true);
});

// ---------------------------------------------------------- combined gate

test("Clarity runs only on allowed pages with an explicit grant", () => {
  assert.equal(clarityAllowed("/pricing", "granted"), true);
  assert.equal(clarityAllowed("/pricing", null), false, "no choice yet: no Clarity");
  assert.equal(clarityAllowed("/pricing", "denied"), false, "decline: no Clarity");
  assert.equal(clarityAllowed("/login", "granted"), false, "grant never covers an excluded route");
});

// ------------------------------------------------- wiring (source audits)

test("Clarity tag and consent banner mount only in the public marketing layout", () => {
  const marketing = readFileSync("app/(marketing)/layout.tsx", "utf8");
  assert.match(marketing, /ClarityTag/);
  assert.match(marketing, /AnalyticsConsentBanner/);
  const root = readFileSync("app/layout.tsx", "utf8");
  assert.doesNotMatch(root, /clarity\.ms/, "root layout must stay Clarity-free");
  const appShell = readFileSync("app/(app)/layout.tsx", "utf8");
  assert.doesNotMatch(appShell, /ClarityTag/, "logged-in shell must never mount the tag");
});

test("the tag injects only through the consent gate and can stop on revoke", () => {
  const tag = readFileSync("components/marketing/ClarityTag.tsx", "utf8");
  assert.match(tag, /applyClarityState\(/, "every effect goes through the tested state machine");
  assert.doesNotMatch(tag, /clarity\.ms/, "no direct script URL in the component");
  const consent = readFileSync("lib/analytics/clarity-consent.ts", "utf8");
  assert.match(consent, new RegExp(`CLARITY_PROJECT_ID = "${CLARITY_PROJECT_ID}"`));
  assert.match(consent, /clarity\.ms\/tag\//);
  assert.match(consent, /\("stop"\)/, "revoke and excluded routes must stop an active session");
  assert.match(consent, /_clck/, "revoke clears Clarity cookies");
});

test("the banner offers accept and decline, persists the choice, and broadcasts it", () => {
  const banner = readFileSync("components/marketing/AnalyticsConsentBanner.tsx", "utf8");
  assert.match(banner, /choose\("granted"\)/);
  assert.match(banner, /choose\("denied"\)/);
  assert.match(banner, /setAnalyticsConsent\(window\.localStorage, value\)/);
  assert.match(banner, /CONSENT_EVENT/);
  const footer = readFileSync("components/marketing/SiteFooter.tsx", "utf8");
  assert.match(footer, /CookieSettingsLink/, "revoke path must be reachable from the footer");
});

test("every text field on marketing pages is masked from session replay", () => {
  const { execSync } = require("node:child_process");
  const out: string = execSync(
    'grep -rEl "<input|<textarea" "app/(marketing)" components/marketing || true',
    { encoding: "utf8" },
  );
  const files = out.split("\n").filter(Boolean);
  assert.ok(files.length > 0, "expected marketing inputs to audit");
  for (const f of files) {
    const src = readFileSync(f, "utf8");
    const fields = src.match(/<(?:input|textarea)[\s\S]*?(?=\/>|>)/g) ?? [];
    for (const field of fields) {
      assert.ok(field.includes('data-clarity-mask="true"'), `${f}: unmasked field: ${field.slice(0, 80)}`);
    }
  }
});

// ------------------------------------------- runtime state machine (fakes)

function fakeDom() {
  const calls = { clarity: [] as unknown[][], appended: [] as string[], cookies: [] as string[] };
  const els = new Set<string>();
  const win: ClarityWin = {
    clarity: ((...a: unknown[]) => {
      calls.clarity.push(a);
    }) as ClarityWin["clarity"],
  };
  const doc: ClarityDoc = {
    getElementById: (id) => (els.has(id) ? {} : null),
    createElement: () => {
      const el = { id: "", async: false, src: "" };
      return el;
    },
    head: {
      appendChild: (n) => {
        const el = n as { id: string; src: string };
        els.add(el.id);
        calls.appended.push(el.src);
      },
    },
    set cookie(v: string) {
      calls.cookies.push(v);
    },
    get cookie() {
      return "";
    },
  };
  return { calls, win, doc };
}

test("no Clarity request fires before the visitor chooses", () => {
  const { calls, win, doc } = fakeDom();
  assert.equal(applyClarityState(win, doc, "/pricing", null), "idle");
  assert.equal(calls.appended.length, 0, "nothing injected");
  assert.equal(calls.clarity.length, 0, "no Clarity calls");
});

test("decline never loads the tag, even on a public page", () => {
  const { calls, win, doc } = fakeDom();
  assert.equal(applyClarityState(win, doc, "/pricing", "denied"), "stopped");
  assert.equal(calls.appended.length, 0, "decline must not inject");
  assert.deepEqual(calls.clarity, [["stop"]]);
  assert.equal(calls.cookies.length, 2, "decline clears any prior Clarity cookies");
});

test("grant on a public page injects once and starts", () => {
  const { calls, win, doc } = fakeDom();
  assert.equal(applyClarityState(win, doc, "/pricing", "granted"), "started");
  assert.deepEqual(calls.appended, [`https://www.clarity.ms/tag/${CLARITY_PROJECT_ID}`]);
  assert.equal(applyClarityState(win, doc, "/about", "granted"), "resumed", "SPA navigation re-uses the tag");
  assert.equal(calls.appended.length, 1, "still only one script");
});

test("navigating to a private route stops Clarity so nothing fires there", () => {
  const { calls, win, doc } = fakeDom();
  applyClarityState(win, doc, "/pricing", "granted");
  calls.clarity.length = 0;
  assert.equal(applyClarityState(win, doc, "/billing/success", "granted"), "stopped");
  assert.deepEqual(calls.clarity, [["stop"]], "stop is the only call on the private route");
  assert.equal(calls.cookies.length, 2, "session cookies cleared on the private route");
  assert.equal(applyClarityState(win, doc, "/app/home", "granted"), "stopped");
  assert.equal(calls.appended.length, 1, "no new injection from a private route");
});

test("revoke after grant stops the session and clears cookies", () => {
  const { calls, win, doc } = fakeDom();
  applyClarityState(win, doc, "/", "granted");
  calls.clarity.length = 0;
  assert.equal(applyClarityState(win, doc, "/", "denied"), "stopped");
  assert.deepEqual(calls.clarity, [["stop"]]);
  assert.equal(calls.cookies.length, 2);
});

// ------------------------------------ mobile chat viewport regression locks

test("mobile chat: keyboard resizes the layout viewport and the page cannot pan sideways", () => {
  const layout = readFileSync("app/layout.tsx", "utf8");
  assert.match(layout, /interactiveWidget: "resizes-content"/, "keyboard must shrink the layout viewport, not pan the page");
  const css = readFileSync("app/globals.css", "utf8");
  assert.match(css, /overflow-x: clip/, "body must be immune to horizontal pan (left-edge clipping on iOS)");
  const thread = readFileSync("components/agent/ArtispreneurThread.tsx", "utf8");
  assert.match(thread, /overflow-x-clip/, "the message viewport clips sideways content");
  assert.match(thread, /scroll-pb-20/, "scroll padding keeps the last message clear of the composer");
});

test("an unresolved route fails closed (hydration race on /login leaked the tag before)", () => {
  assert.equal(clarityAllowed(null, "granted"), false, "null pathname: no Clarity, even with consent");
  const { calls, win, doc } = fakeDom();
  assert.equal(applyClarityState(win, doc, null, "granted"), "stopped");
  assert.equal(calls.appended.length, 0, "no injection while the route is unknown");
});

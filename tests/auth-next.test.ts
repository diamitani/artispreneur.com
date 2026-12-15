/**
 * Login-intent preservation + open-redirect guard for post-auth `next`.
 *
 * Regression: anonymous visits to /app/epk, /app/vault,
 * /app/shop/directory and /app/vault/contracts/new?template=split-sheet all
 * bounced to /login?next=/app/home, dropping where the artist was going.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NextRequest } from "next/server";
import {
  DEFAULT_NEXT,
  ORIGINAL_PATH_HEADER,
  loginHrefFor,
  nextFromPathAndSearch,
  safeNext,
} from "../lib/auth/safe-next";
import { middleware } from "../middleware";

const PROTECTED = [
  "/app/epk",
  "/app/vault",
  "/app/shop/directory",
  "/app/vault/contracts/new?template=split-sheet",
];

test("safeNext keeps same-site paths with their query and hash", () => {
  for (const p of PROTECTED) assert.equal(safeNext(p), p);
  assert.equal(safeNext("/intake"), "/intake");
  assert.equal(safeNext("/marketplace?tab=downloads"), "/marketplace?tab=downloads");
  assert.equal(safeNext("/oauth/consent?authorization_id=abc-123"), "/oauth/consent?authorization_id=abc-123");
  assert.equal(safeNext("/app/vault#contracts"), "/app/vault#contracts");
  assert.equal(safeNext("/app/vault?x=https://evil.com"), "/app/vault?x=https://evil.com");
  assert.equal(safeNext("/"), "/");
});

test("safeNext rejects external, protocol-relative and scheme redirects", () => {
  const bad = [
    "https://evil.com",
    "http://evil.com/app/home",
    "//evil.com",
    "//evil.com/app/home",
    "///evil.com",
    "/\\evil.com",
    "\\\\evil.com",
    "/app\\..\\..\\evil.com",
    "javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "evil.com",
    "app/home",
    "/\t/evil.com",
    "/\n/evil.com",
    "/\r\n//evil.com",
    " /app/home",
    "/app/home\u0000",
    "/\u2028/evil.com",
    "",
    "/" + "a".repeat(600),
  ];
  for (const b of bad) assert.equal(safeNext(b), DEFAULT_NEXT, `should reject ${JSON.stringify(b)}`);
  assert.equal(safeNext(undefined), DEFAULT_NEXT);
  assert.equal(safeNext(null), DEFAULT_NEXT);
  assert.equal(safeNext(42), DEFAULT_NEXT);
  assert.equal(safeNext(["/app/epk"]), DEFAULT_NEXT);
  assert.equal(safeNext("//evil.com", "/intake"), "/intake");
});

test("safeNext normalizes dot segments without escaping the origin", () => {
  assert.equal(safeNext("/app/../intake"), "/intake");
  assert.equal(safeNext("/./app/epk"), "/app/epk");
  assert.equal(safeNext("/%2F%2Fevil.com"), "/%2F%2Fevil.com"); // stays a same-site path
  assert.equal(safeNext("/..//evil.com"), DEFAULT_NEXT);
});

test("loginHrefFor / nextFromPathAndSearch build an encoded same-site next", () => {
  assert.equal(
    loginHrefFor("/app/vault/contracts/new?template=split-sheet"),
    "/login?next=%2Fapp%2Fvault%2Fcontracts%2Fnew%3Ftemplate%3Dsplit-sheet",
  );
  assert.equal(loginHrefFor("/app/epk"), "/login?next=%2Fapp%2Fepk");
  assert.equal(loginHrefFor("//evil.com"), "/login?next=%2Fapp%2Fhome");
  assert.equal(loginHrefFor(null), "/login?next=%2Fapp%2Fhome");
  assert.equal(nextFromPathAndSearch("/app/vault/contracts/new", "?template=split-sheet"), "/app/vault/contracts/new?template=split-sheet");
  assert.equal(nextFromPathAndSearch("/app/epk", ""), "/app/epk");
  assert.equal(nextFromPathAndSearch("/app/epk", "?"), "/app/epk");
  assert.equal(nextFromPathAndSearch(null, "?x=1"), DEFAULT_NEXT);
});

function forwardedHeader(res: Response): string | null {
  return res.headers.get(`x-middleware-request-${ORIGINAL_PATH_HEADER}`);
}

test("middleware forwards the original /app path + query for the login redirect", async () => {
  const saved = { url: process.env.SUPABASE_URL, key: process.env.SUPABASE_ANON_KEY };
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_ANON_KEY;
  try {
    for (const p of PROTECTED) {
      const res = await middleware(new NextRequest(`https://www.artispreneur.com${p}`));
      assert.equal(forwardedHeader(res), p, `forwards ${p}`);
      assert.equal(loginHrefFor(forwardedHeader(res)), `/login?next=${encodeURIComponent(p)}`);
    }
    // A spoofed header on a non-app path is stripped, never forwarded.
    const spoof = await middleware(
      new NextRequest("https://www.artispreneur.com/login", { headers: { [ORIGINAL_PATH_HEADER]: "//evil.com" } }),
    );
    assert.equal(forwardedHeader(spoof), null);
    // A spoofed header on an /app path is overwritten with the real path.
    const over = await middleware(
      new NextRequest("https://www.artispreneur.com/app/epk", { headers: { [ORIGINAL_PATH_HEADER]: "https://evil.com" } }),
    );
    assert.equal(forwardedHeader(over), "/app/epk");
  } finally {
    if (saved.url !== undefined) process.env.SUPABASE_URL = saved.url;
    if (saved.key !== undefined) process.env.SUPABASE_ANON_KEY = saved.key;
  }
});

test("every post-auth redirect uses the shared safeNext guard", () => {
  const layout = readFileSync("app/(app)/layout.tsx", "utf8");
  assert.doesNotMatch(layout, /redirect\("\/login\?next=\/app\/home"\)/);
  assert.match(layout, /loginHrefFor\(headers\(\)\.get\(ORIGINAL_PATH_HEADER\)\)/);
  for (const f of [
    "lib/auth/confirm.ts",
    "app/api/auth/password/route.ts",
    "app/api/auth/google/route.ts",
    "app/(marketing)/login/LoginForm.tsx",
  ]) {
    const src = readFileSync(f, "utf8");
    assert.match(src, /from "@\/lib\/auth\/safe-next"/, `${f} imports safe-next`);
    assert.doesNotMatch(src, /function safeNext\(/, `${f} has no local copy`);
  }
});

test("homepage Start free CTAs and the hero Get Started all go to /intake", () => {
  // /intake now creates the account in-flow (four basics, then email +
  // password), so the hero and the header share one starting point.
  const home = readFileSync("app/(marketing)/page.tsx", "utf8");
  assert.doesNotMatch(home, /href[=:]\s*"\/quiz"/);
  assert.ok((home.match(/href[=:]\s*"\/intake"/g) ?? []).length >= 2);
  // The redesigned homepage words its buttons differently; what matters is that a Start free CTA exists and every CTA goes to /intake.
  assert.match(home, /Start free/);
  assert.doesNotMatch(home, /href="\/signup"/);
});

test("login <-> signup switch links carry a safe next", () => {
  const sw = readFileSync("components/auth/AuthSwitchLink.tsx", "utf8");
  assert.match(sw, /safeNext\(raw, ""\)/);
  assert.match(readFileSync("app/(marketing)/login/page.tsx", "utf8"), /<AuthSwitchLink to="\/signup"/);
  // /signup renders the dark onboarding; its "Sign in" link lives there.
  assert.match(readFileSync("app/(marketing)/signup/page.tsx", "utf8"), /<DarkSignupOnboarding \/>/);
  const onboarding = readFileSync("components/auth/DarkSignupOnboarding.tsx", "utf8");
  assert.match(onboarding, /<AuthSwitchLink to="\/login"/);
  assert.match(onboarding, /from "@\/lib\/auth\/safe-next"/);
});

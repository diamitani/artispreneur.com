import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  isPrivateOrReservedHost,
  isPrivateIpv4,
  parseIpv4,
  validateByokBaseUrl,
} from "../../lib/byok-url";

// F6: /api/byok/test must not be a blind-SSRF status oracle. The policy
// lives in the pure validator (lib/byok-url.ts) so these tests need no
// network. API responses stay generic; `reason` is asserted here only.

function rejected(raw: string, provider = "openai") {
  const v = validateByokBaseUrl(raw, provider);
  assert.equal(v.ok, false, `expected rejection: ${raw} (${provider})`);
  return v;
}

function accepted(raw: string, provider = "openai") {
  const v = validateByokBaseUrl(raw, provider);
  assert.equal(v.ok, true, `expected acceptance: ${raw} (${provider})`);
  return v;
}

test("private IPv4 literals are rejected even over https", () => {
  for (const raw of [
    "https://10.0.0.5/v1",
    "https://10.255.255.1:8443/v1",
    "https://172.16.0.10/v1",
    "https://172.31.255.255/v1",
    "https://192.168.1.1/v1",
    "https://192.168.0.254:11434/v1",
  ]) {
    assert.equal(rejected(raw).ok, false);
  }
  // 172.15 / 172.32 sit outside 172.16/12 and stay allowed.
  accepted("https://172.15.0.10/v1");
  accepted("https://172.32.0.10/v1");
});

test("cloud metadata and link-local addresses are rejected", () => {
  rejected("https://169.254.169.254/latest/meta-data");
  rejected("http://169.254.169.254/");
  rejected("https://169.254.0.1/v1", "ollama");
});

test("loopback is rejected for every non-Ollama provider", () => {
  rejected("https://127.0.0.1/v1");
  rejected("http://127.0.0.1:11434/v1");
  rejected("https://localhost/v1");
  rejected("http://localhost:11434/v1");
  rejected("https://[::1]/v1");
  rejected("http://[::1]:11434/v1", "gemini");
});

test("Ollama localhost exception: http loopback allowed, documented and narrow", () => {
  // The intentional case: the artist's own machine.
  accepted("http://localhost:11434/v1", "ollama");
  accepted("http://127.0.0.1:11434/v1", "ollama");
  accepted("http://[::1]:11434/v1", "ollama");
  accepted("https://localhost:11434/v1", "ollama");
  // The exception is loopback-only: remote http and remote private stay out.
  rejected("http://api.example.com/v1", "ollama");
  rejected("https://192.168.1.20:11434/v1", "ollama");
  rejected("http://10.0.0.2:11434/v1", "ollama");
  // 0.0.0.0 reaches the local machine on Linux but is never an exception.
  rejected("http://0.0.0.0:11434/v1", "ollama");
  rejected("https://0.0.0.0/v1");
  // The exception is port-narrow too: only the standard Ollama port, so
  // the test endpoint cannot be aimed at other loopback services.
  rejected("http://127.0.0.1:8501/v1", "ollama");
  rejected("http://localhost:8080/v1", "ollama");
  rejected("http://localhost/v1", "ollama");
});

test("http is rejected for remote hosts", () => {
  rejected("http://api.openai.com/v1");
  rejected("http://openrouter.ai/api/v1", "openrouter");
  rejected("http://203.0.113.10/v1");
});

test("normal public https providers pass validation", () => {
  accepted("https://api.openai.com/v1");
  accepted("https://generativelanguage.googleapis.com/v1beta/openai/", "gemini");
  accepted("https://openrouter.ai/api/v1", "openrouter");
  accepted("https://api.groq.com/openai/v1", "groq");
  // An Ollama tunnel URL is public https, so it passes like any provider.
  accepted("https://my-tunnel.example.com/v1", "ollama");
});

test("IPv6 private, ULA, and link-local literals are rejected", () => {
  rejected("https://[::1]/v1");
  rejected("https://[::]/v1");
  rejected("https://[fc00::1]/v1");
  rejected("https://[fd12:3456::1]/v1");
  rejected("https://[fe80::1]/v1");
  rejected("https://[fe80::1%25eth0]/v1");
  // IPv4-mapped forms inherit the embedded address's verdict.
  rejected("https://[::ffff:127.0.0.1]/v1");
  rejected("https://[::ffff:7f00:1]/v1");
  rejected("https://[::ffff:10.0.0.1]/v1");
  accepted("https://[::ffff:8.8.8.8]/v1");
  accepted("https://[2606:4700:4700::1111]/v1");
});

test("inet_aton shorthand and obfuscated IPv4 forms are rejected", () => {
  rejected("https://127.1/v1");
  rejected("https://2130706433/v1"); // 127.0.0.1 as one decimal number
  rejected("https://0x7f000001/v1"); // 127.0.0.1 in hex
  rejected("https://0177.0.0.1/v1"); // octal first octet
  rejected("https://127.0.0.1./v1"); // trailing dot
  rejected("https://2852039166/latest"); // 169.254.169.254 as one number
});

test("local hostnames are rejected for remote providers", () => {
  rejected("https://printer.local/v1");
  rejected("https://nas.internal/v1");
  rejected("https://service.localhost/v1");
  rejected("https://box.home.arpa/v1");
});

test("malformed and credentialed URLs are rejected", () => {
  rejected("not a url");
  rejected("ftp://api.openai.com/v1");
  rejected("https://user:pass@api.openai.com/v1");
  rejected("https://:pass@api.openai.com/v1");
  rejected("");
  rejected("https://");
});

test("host helpers agree with the URL policy", () => {
  assert.deepEqual(parseIpv4("127.0.0.1"), [127, 0, 0, 1]);
  assert.deepEqual(parseIpv4("2130706433"), [127, 0, 0, 1]);
  assert.equal(parseIpv4("example.com"), null);
  assert.equal(parseIpv4("999.1.1.1"), null);
  assert.equal(isPrivateIpv4([169, 254, 169, 254]), true);
  assert.equal(isPrivateIpv4([8, 8, 8, 8]), false);
  assert.equal(isPrivateOrReservedHost("10.1.2.3"), true);
  assert.equal(isPrivateOrReservedHost("api.openai.com"), false);
  assert.equal(isPrivateOrReservedHost("localhost"), true);
});

test("testByokKey fetch posture: no redirects, timeout, no status leak", () => {
  const lib = readFileSync("lib/byok.ts", "utf8");
  const fn = lib.slice(lib.indexOf("export async function testByokKey"));
  assert.match(fn, /redirect: "manual"/);
  assert.match(fn, /AbortSignal\.timeout\(8000\)/);
  assert.match(fn, /validateByokBaseUrl/);
  // The status oracle is closed: no upstream status or body in the verdict.
  assert.doesNotMatch(fn, /res\.status/);
  assert.doesNotMatch(fn, /res\.text\(\)|res\.json\(\)|await res\.body/);
  assert.doesNotMatch(fn, /answered \$\{res/);
});

test("routes validate baseUrl with the shared guard", () => {
  const testRoute = readFileSync("app/api/byok/test/route.ts", "utf8");
  assert.match(testRoute, /validateByokBaseUrl/);
  // The old permissive scheme-only regex must be gone from both routes.
  assert.equal(testRoute.includes("/^https?:"), false);
  const save = readFileSync("app/api/byok/route.ts", "utf8");
  assert.match(save, /validateByokBaseUrl/);
  assert.equal(save.includes("/^https?:"), false);
});

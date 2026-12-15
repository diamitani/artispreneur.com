import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { unzipSync, strFromU8 } from "fflate";
import { DOWNLOADS, getDownload, purchaseCovers, SKILL_DOWNLOAD_CENTS, LIBRARY_CENTS } from "../lib/downloads/catalog";
import { buildDownloadZip, shouldPack } from "../lib/downloads/package";

test("catalog: unique skus and lookup keys, flagship first, sane prices", () => {
  const skus = new Set(DOWNLOADS.map((d) => d.sku));
  const keys = new Set(DOWNLOADS.map((d) => d.lookupKey));
  assert.equal(skus.size, DOWNLOADS.length);
  assert.equal(keys.size, DOWNLOADS.length);
  assert.ok(DOWNLOADS[0].flagship);
  assert.ok(DOWNLOADS.filter((d) => d.kind === "skill").every((d) => d.priceCents === SKILL_DOWNLOAD_CENTS));
  const sumOfParts = DOWNLOADS.filter((d) => d.kind !== "bundle").reduce((n, d) => n + d.priceCents, 0);
  assert.equal(LIBRARY_CENTS, 1999, "the lifetime library is $19.99 once");
  assert.ok(LIBRARY_CENTS < sumOfParts / 3, "the library is a real discount");
  assert.equal(getDownload("nope"), undefined);
});

test("the library covers everything; a single purchase covers only itself", () => {
  assert.ok(purchaseCovers(["bundle:complete-library"], "agent:pr-manager"));
  assert.ok(purchaseCovers(["agent:pr-manager"], "agent:pr-manager"));
  assert.ok(!purchaseCovers(["agent:pr-manager"], "agent:booking-manager"));
});

test("real secrets never ship; templates do", () => {
  assert.equal(shouldPack(".env", 10), false);
  assert.equal(shouldPack(".env.local", 10), false);
  assert.equal(shouldPack(".env.example", 10), true);
  assert.equal(shouldPack("server.pem", 10), false);
  assert.equal(shouldPack("big.bin", 2_000_000), false);
});

test("flagship zip carries the agent, an install guide and a license stamped with the buyer", () => {
  const item = getDownload("agent:epk-agent-pro")!;
  const files = unzipSync(buildDownloadZip(item, "buyer@example.com", "2026-10-17"));
  const names = Object.keys(files);
  const top = "artispreneur-agent-epk-agent-pro";
  assert.ok(names.includes(`${top}/INSTALL.md`));
  assert.ok(names.includes(`${top}/covenant.md`));
  assert.ok(names.some((n) => n.startsWith(`${top}/sub-agents/`)));
  assert.match(strFromU8(files[`${top}/LICENSE.txt`]), /Licensed to: buyer@example\.com/);
  assert.ok(!names.some((n) => /\/\.env$/.test(n)));
});

test("skill zip is a Claude plugin with the SKILL.md", () => {
  const item = getDownload("skill:create-an-epk")!;
  const names = Object.keys(unzipSync(buildDownloadZip(item, "b@example.com", "2026-10-17")));
  assert.ok(names.some((n) => n.endsWith("/skills/create-an-epk/SKILL.md")));
  assert.ok(names.some((n) => n.endsWith("/.claude-plugin/plugin.json")));
});

test("downloads are fulfilled before webhook dedupe, only when paid; old free routes now gate", () => {
  const hook = readFileSync("app/api/billing/webhook/route.ts", "utf8");
  assert.ok(hook.indexOf("fulfillDownload(") < hook.indexOf('.from("stripe_events")'));
  assert.equal((hook.match(/payment_status !== "paid"/g) ?? []).length, 2);
  const exportAll = readFileSync("app/api/skills/export-all/route.ts", "utf8");
  assert.match(exportAll, /tierAtLeast\(.*"all_access"\)/);
  assert.match(exportAll, /status: 402/);
  const pkg = readFileSync("app/api/skills/[slug]/package/route.ts", "utf8");
  assert.match(pkg, /\/api\/downloads\//);
  const config = readFileSync("next.config.mjs", "utf8");
  assert.match(config, /"\/api\/downloads\/\[sku\]": \[/);
});

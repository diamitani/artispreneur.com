#!/usr/bin/env node
/**
 * Run every step of `npm test`, even after one fails, then report them all.
 *
 * `npm test` is one long `a && b && c` chain: the first failing step stops it,
 * so every later step goes unchecked until that one is fixed. CI runs this
 * script instead. It reads the same `test` script from package.json (one list
 * of tests, no copy to drift), runs each `&&` step on its own, prints a
 * summary, and exits 1 if any step failed.
 *
 *   npm run test:each
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { delimiter, join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const steps = String(pkg.scripts?.test ?? "").split("&&").map((s) => s.trim()).filter(Boolean);
if (!steps.length) {
  console.error("test-each: package.json has no test script");
  process.exit(1);
}

const env = { ...process.env, PATH: [join(root, "node_modules", ".bin"), process.env.PATH ?? ""].join(delimiter) };
const results = [];
steps.forEach((step, i) => {
  const label = `[${i + 1}/${steps.length}]`;
  console.log(`\n${label} ${step}`);
  const started = Date.now();
  const run = spawnSync(step, { cwd: root, env, shell: true, stdio: "inherit" });
  const ok = run.status === 0;
  results.push({ step, ok, code: run.status ?? run.signal, seconds: ((Date.now() - started) / 1000).toFixed(1) });
  console.log(`${label} ${ok ? "PASS" : `FAIL (exit ${run.status ?? run.signal})`} in ${results.at(-1).seconds}s`);
});

const failed = results.filter((r) => !r.ok);
console.log(`\ntest-each: ${results.length - failed.length} of ${results.length} steps passed`);
for (const r of failed) console.log(`  FAIL (exit ${r.code}): ${r.step.length > 160 ? `${r.step.slice(0, 157)}...` : r.step}`);
process.exit(failed.length ? 1 : 0);

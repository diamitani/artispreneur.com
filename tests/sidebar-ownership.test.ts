/**
 * Sidebar consistency: every signed-in route under /app must belong to an IA
 * section, so the shared shell always has an active item. A route with no
 * owner renders the sidebar with nothing lit - the inconsistency this guards.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { sectionForPath } from "../lib/ia";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const appDir = join(root, "app", "(app)", "app");

function pageRoutes(dir: string, prefix: string): string[] {
  const routes: string[] = [];
  for (const entry of readdirSync(dir)) {
    if (entry.startsWith("_") || entry.startsWith(".")) continue;
    const full = join(dir, entry);
    if (!statSync(full).isDirectory()) continue;
    // Dynamic segments ([id]) keep their literal shape; section prefixes own them either way.
    routes.push(...pageRoutes(full, `${prefix}/${entry.replace(/^\[(.+)\]$/, "x")}`));
  }
  try {
    statSync(join(dir, "page.tsx"));
    routes.push(prefix);
  } catch {
    /* no page here */
  }
  return routes;
}

test("every /app page route is owned by exactly one sidebar section", () => {
  const routes = pageRoutes(appDir, "/app");
  assert.ok(routes.length > 20, "route scan found the dashboard pages");
  const orphans = routes.filter((r) => sectionForPath(r) === null);
  assert.deepEqual(orphans, [], `routes with no owning section: ${orphans.join(", ")}`);
});

test("the formerly orphaned routes resolve to their sections", () => {
  assert.equal(sectionForPath("/app/crm"), "directory");
  assert.equal(sectionForPath("/app/outreach"), "directory");
  assert.equal(sectionForPath("/app/connect-ai"), "settings");
  assert.equal(sectionForPath("/app/label-os"), "more");
  assert.equal(sectionForPath("/app/roster/join/x"), "more");
});

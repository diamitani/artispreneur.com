/**
 * Workspace tool installations (migration 037 + lib/skills/installations):
 * installs are validated against the live catalog, joined rows drop dead
 * slugs, and the migration file keeps the same additive/idempotent
 * service-role-only posture as 030/032/036.
 *
 * Run: node --experimental-test-module-mocks --conditions=react-server --import tsx --test tests/tool-installations.test.mts
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { isInstallable, joinInstallations } from "../lib/skills/installations.ts";
import { getSkills } from "../lib/skills/catalog.ts";

const ROW = (slug: string, installedAt: string, lastUsedAt: string | null = null) => ({
  skill_slug: slug,
  installed_at: installedAt,
  last_used_at: lastUsedAt,
});

test("every catalog skill is installable; made-up slugs are not", () => {
  const skills = getSkills();
  assert.ok(skills.length >= 48, "catalog should still carry the full 48 tools");
  for (const s of skills) assert.ok(isInstallable(s.slug), `"${s.slug}" must be installable`);
  assert.equal(isInstallable("not-a-real-tool"), false);
  assert.equal(isInstallable(""), false);
});

test("joinInstallations joins with catalog data, newest first", () => {
  const [a, b] = getSkills();
  const joined = joinInstallations([
    ROW(a.slug, "2026-10-20T10:00:00Z"),
    ROW(b.slug, "2026-10-23T10:00:00Z", "2026-10-23T12:00:00Z"),
  ]);
  assert.equal(joined.length, 2);
  assert.equal(joined[0].skill.slug, b.slug, "newest install first");
  assert.equal(joined[0].skill.name, b.name);
  assert.equal(joined[0].lastUsedAt, "2026-10-23T12:00:00Z");
  assert.equal(joined[1].lastUsedAt, null);
});

test("joinInstallations drops rows whose slug left the catalog", () => {
  const [a] = getSkills();
  const joined = joinInstallations([ROW("retired-tool", "2026-10-23T10:00:00Z"), ROW(a.slug, "2026-10-22T10:00:00Z")]);
  assert.equal(joined.length, 1);
  assert.equal(joined[0].skill.slug, a.slug);
});

test("migration 037 is additive, idempotent, and service-role only", () => {
  const sql = readFileSync(new URL("../supabase/migrations/037_tool_installations.sql", import.meta.url), "utf8");
  assert.match(sql, /create table if not exists public\.tool_installations/i);
  assert.match(sql, /primary key \(user_id, skill_slug\)/i);
  assert.match(sql, /enable row level security/i);
  assert.match(sql, /revoke all on public\.tool_installations from public, anon, authenticated/i);
  assert.match(sql, /grant all on public\.tool_installations to service_role/i);
  assert.doesNotMatch(sql, /drop table/i);
});

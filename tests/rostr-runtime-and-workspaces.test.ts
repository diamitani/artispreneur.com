import test from "node:test";
import assert from "node:assert/strict";
import { CreateWorkspaceSchema, UpdateWorkspaceSchema } from "../lib/rostr/workspaces";
import { RegisterSkillSchema, ToggleSkillSchema, listCatalogSkillsReadOnly } from "../lib/rostr/runtime-skills";
import { dispatchCloudflareAgent, getCloudflareAgentStatus } from "../lib/rostr/cloudflare";

test("ROSTR runtime skill registry loads all 48+ skills with valid contracts", () => {
  const skills = listCatalogSkillsReadOnly();
  assert.ok(skills.length >= 48, `Expected >= 48 skills, got ${skills.length}`);
  assert.ok(skills.some((s) => s.slug === "create-an-epk" && s.active));
  assert.ok(skills.some((s) => s.slug === "create-split-sheet-agreement" && s.active));
});

test("RegisterSkillSchema and ToggleSkillSchema enforce valid kebab slugs and fields", () => {
  assert.equal(
    RegisterSkillSchema.safeParse({
      slug: "sync-brief-reviewer",
      name: "Sync Brief Reviewer",
      desk: "business",
      tagline: "Audit sync briefs before pitching.",
      playbook: "1. Check stems and one-stop clearance.\n2. Confirm deadlines.",
    }).success,
    true,
  );
  assert.equal(
    RegisterSkillSchema.safeParse({
      slug: "BAD SLUG!",
      name: "Invalid",
      tagline: "bad",
      playbook: "short",
    }).success,
    false,
  );
  assert.equal(ToggleSkillSchema.safeParse({ slug: "create-an-epk", active: true }).success, true);
});

test("Workspace schemas support independent and enterprise multi-seat modes", () => {
  const indie = CreateWorkspaceSchema.safeParse({ name: "Luna Ray Solo", mode: "independent" });
  assert.equal(indie.success, true);

  const enterprise = CreateWorkspaceSchema.safeParse({
    name: "Diamitani Records",
    mode: "enterprise",
    rosterSeats: 12,
    rosterArtists: ["Artist A", "Artist B"],
  });
  assert.equal(enterprise.success, true);

  const taskUpdate = UpdateWorkspaceSchema.safeParse({
    workspaceId: "default-artist-os",
    tasks: [{ id: "t1", title: "Register single with ASCAP", description: "Writer + publisher", status: "todo" }],
  });
  assert.equal(taskUpdate.success, true);
});

test("Cloudflare backend agent client reports honest status and executes local DAG fallback cleanly", async () => {
  const status = await getCloudflareAgentStatus();
  assert.equal(typeof status.configured, "boolean");

  const result = await dispatchCloudflareAgent({
    userId: "00000000-0000-4000-8000-000000000001",
    workspaceId: "default-artist-os",
    taskType: "catalog_audit",
    goal: "Audit splits and ISRC completeness for release",
  });
  assert.equal(result.ok, true);
  assert.equal(result.status, "completed");
  assert.ok(result.steps.length >= 3);
});

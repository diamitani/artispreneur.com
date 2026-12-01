import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { existsSync } from "node:fs";
import { AGENT_SOUL_SLUGS, DESK_KINDS, DESKS, agentDisplayName } from "../lib/desks/config";
import { DESK_SOULS } from "../lib/desks/souls.generated";
import { buildDeskBrief, deskSoul, MAX_SOUL_CHARS } from "../lib/desks/soul";

// Agent Standard v1: every agent on the artist's AI team runs on its own soul, layered on the shared prompt.

test("every built-in agent has a compiled soul with the standard sections", () => {
  assert.deepEqual(Object.keys(DESK_SOULS).sort(), [...DESK_KINDS].sort());
  for (const kind of DESK_KINDS) {
    const soul = DESK_SOULS[kind];
    assert.ok(soul.length <= MAX_SOUL_CHARS, `${kind} soul fits the prompt budget`);
    assert.ok(soul.includes(`(\`${kind}\`)`), `${kind} soul names its desk`);
    for (const heading of ["## 1. Identity", "## 2. Mission", "## 4. Voice", "## 5. Operating loop", "## 6. Boundaries", "## 7. Skills", "## 8. Tools", "## 10. Definition of good"]) {
      assert.ok(soul.includes(heading), `${kind} soul has ${heading}`);
    }
    assert.ok(soul.includes(DESKS[kind].name), `${kind} soul uses the desk's display name`);
  }
});

test("unknown or custom kinds fall back to the Manager soul", () => {
  assert.equal(deskSoul("custom"), DESK_SOULS.main);
  assert.equal(deskSoul(undefined), DESK_SOULS.main);
  assert.equal(deskSoul("press"), DESK_SOULS.press);
});

test("the desk prompt carries the soul plus the shared team rules, not the old one-line brief", () => {
  const prompt = buildDeskBrief("Glass Hours PR", "press");
  assert.ok(prompt.includes(DESK_SOULS.press));
  assert.ok(prompt.includes('You are "Glass Hours PR" on the artist\'s AI agent team (role: Publicist)'));
  assert.match(buildDeskBrief("Publicist", "press"), /You are "Publicist" on the artist's AI agent team\./);
  assert.match(prompt, /Draft-first/);
  assert.match(prompt, /core rules above still win/);
  assert.ok(!prompt.includes(DESKS.press.brief), "the one-paragraph brief is no longer the prompt");
});

test("every tool a soul lists in its Tools section is registered in /api/chat", () => {
  const chatDir = new URL("../app/api/chat/", import.meta.url);
  const nameToConst = new Map<string, string>();
  for (const file of readdirSync(chatDir).filter((f) => f.endsWith(".ts"))) {
    const src = readFileSync(new URL(file, chatDir), "utf8");
    const re = /export const (\w+_TOOL_NAME) = "([a-z_]+)"/g;
    for (let m = re.exec(src); m; m = re.exec(src)) nameToConst.set(m[2], m[1]);
  }
  const route = readFileSync(new URL("route.ts", chatDir), "utf8");
  for (const kind of DESK_KINDS) {
    const section = DESK_SOULS[kind].split("## 8. Tools")[1].split("\n## ")[0];
    const tools = section.match(/\b[a-z]+(?:_[a-z]+)+\b/g) ?? [];
    assert.ok(tools.length > 0, `${kind} lists tools`);
    for (const tool of tools) {
      const constName = nameToConst.get(tool);
      assert.ok(constName, `${kind} soul lists ${tool}, which has no *_TOOL_NAME constant`);
      assert.ok(route.includes(`[${constName}]`), `${kind} soul lists ${tool}, which /api/chat never registers`);
    }
  }
});

test("agents carry role names, soul files are named per agent, ids are unchanged", () => {
  assert.deepEqual([...DESK_KINDS], ["main", "business", "press", "release", "booking", "content", "outreach"]);
  assert.deepEqual(DESK_KINDS.map((k) => DESKS[k].name), [
    "Manager", "Business Manager", "Publicist", "Release Manager", "Booking Agent", "Content Director", "Outreach Manager",
  ]);
  for (const k of DESK_KINDS) {
    assert.ok(existsSync(`agents/team/${AGENT_SOUL_SLUGS[k]}.soul.md`), `${k} soul file`);
    assert.doesNotMatch(DESK_SOULS[k], /\bdesks?\b/i, `${k} soul never says desk`);
  }
  // Saved accounts keep working: legacy default names display as the new role name; custom names are untouched.
  assert.equal(agentDisplayName("Press Team", "press"), "Publicist");
  assert.equal(agentDisplayName("Main Desk", "main"), "Manager");
  assert.equal(agentDisplayName("Glass Hours PR", "press"), "Glass Hours PR");
  assert.equal(agentDisplayName("Press Team", "custom"), "Press Team");
});


test("chat has one stable host across mobile and desktop instead of remounting its runtime",()=>{
 const workspace=readFileSync("components/desks/DeskWorkspace.tsx","utf8");
 assert.equal((workspace.match(/\{chatPanel\}/g)??[]).length,1);
 assert.match(workspace,/aria-label="Agent chat"/);
 assert.match(workspace,/wide \? "w-\[440px\] shrink-0 border-l border-line" : "flex-1"/);
});

test("inline specialist brief frames any agent's soul for the one chat", async () => {
  const { buildInlineSpecialistBrief } = await import("../lib/desks/soul");
  for (const kind of DESK_KINDS) {
    const brief = buildInlineSpecialistBrief(kind);
    assert.ok(brief.includes("AGENT SOUL"), `${kind} brief layers the soul`);
    assert.ok(brief.includes(DESKS[kind].name), `${kind} brief names ${DESKS[kind].name}`);
    assert.ok(brief.includes("the + menu"), `${kind} brief notes the inline attach`);
  }
});

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DESK_KINDS, DESKS } from "../lib/desks/config";
import { DESK_SOULS } from "../lib/desks/souls.generated";
import { buildDeskBrief, deskSoul, MAX_SOUL_CHARS } from "../lib/desks/soul";

// Agent Standard v1: every desk runs on its own soul.md, layered on the shared prompt.

test("every built-in desk has a compiled soul with the standard sections", () => {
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

test("unknown or custom kinds fall back to the Home Base soul", () => {
  assert.equal(deskSoul("custom"), DESK_SOULS.main);
  assert.equal(deskSoul(undefined), DESK_SOULS.main);
  assert.equal(deskSoul("press"), DESK_SOULS.press);
});

test("the desk prompt carries the soul plus the shared team rules, not the old one-line brief", () => {
  const prompt = buildDeskBrief("My Press Desk", "press");
  assert.ok(prompt.includes(DESK_SOULS.press));
  assert.ok(prompt.includes('Team name: "My Press Desk"'));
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

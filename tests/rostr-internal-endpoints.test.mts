// Harness self-test endpoints are operators-only; planning drafts need an
// account and the artist's own brief.
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { NextRequest, NextResponse } from "next/server";

let admin = false;
let user: { id: string; email: string } | null = null;
mock.module("../lib/admin.ts", {
  namedExports: {
    requireAdmin: async () => (admin ? null : NextResponse.json({ error: "Forbidden" }, { status: 403 })),
    isAdmin: async () => admin,
  },
});
mock.module("../lib/supabase/server.ts", { namedExports: { getRequestUser: async () => user } });

const qa = await import("../app/api/rostr/qa/route.ts");
const compress = await import("../app/api/rostr/compress/route.ts");
const pop = await import("../app/api/rostr/pop/route.ts");

function post(url: string, body: unknown) {
  return new NextRequest(url, { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } });
}

test("anonymous and artist callers cannot run the internal QA or compressor", async () => {
  admin = false;
  assert.equal((await qa.GET()).status, 403);
  assert.equal((await qa.POST()).status, 403);
  assert.equal((await compress.POST(post("https://x.test/api/rostr/compress", {}))).status, 403);
});

test("planning drafts need sign-in and a real brief", async () => {
  user = null;
  assert.equal((await pop.POST(post("https://x.test/api/rostr/pop", { projectName: "A", rawAsk: "B" }))).status, 401);
  user = { id: "u1", email: "artist@example.test" };
  assert.equal((await pop.POST(post("https://x.test/api/rostr/pop", {}))).status, 422);
  const ok = await pop.POST(post("https://x.test/api/rostr/pop", { projectName: "Spring single", rawAsk: "Release my single in May" }));
  assert.equal(ok.status, 200);
  const body = await ok.json();
  assert.ok(!JSON.stringify(body).includes("Lead Owner:** Patrick"));
});

test("the Paperclip mock stub is gone", () => {
  assert.equal(existsSync("app/api/paperclip/[...slug]/route.ts"), false);
});

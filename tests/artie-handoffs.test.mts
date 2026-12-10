import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { fakeSupabase } from "./helpers/fake-supabase.ts";

const USER = "22222222-2222-4222-8222-222222222222";
let user: string | null = USER;
let failPass = false;
const uploads = new Map<string, Uint8Array>();
const passes: Array<{ system: string; prompt: string; maxRetries: number }> = [];
const db = fakeSupabase({
  agent_skills: [{ id: "epk", slug: "create-an-epk", name: "Electronic press kit", enabled: true, spec: { format: "docx" } }],
  artist_memory: [{ user_id: USER, key: "genre", value: "indie", kind: "fact" }, { user_id: "other", key: "secret", value: "UNRELATED_ACCOUNT", kind: "fact" }],
});
Object.assign(db.client, { storage: { from: () => ({
  upload: async (path: string, bytes: Uint8Array) => { uploads.set(path, bytes); return { error: null }; },
  createSignedUrl: async (path: string) => ({ data: uploads.has(path) ? { signedUrl: "https://fixture.invalid/owner-download" } : null, error: null }),
}) } });
mock.module("../lib/supabase/server.ts", { namedExports: { getRequestUser: async () => user ? { id: user } : null, createServiceClient: () => db.client, isSupabaseConfigured: () => true } });
mock.module("../lib/rate-limit.ts", { namedExports: { checkEndpointRateLimit: async () => ({ allowed: true }) } });
mock.module("../lib/ai/user-key.ts", { namedExports: { getUserKey: async () => { throw new Error("Team preview must not use BYOK"); } } });
mock.module("ai", { namedExports: { generateText: async (opts: typeof passes[number]) => {
  passes.push(opts);
  if (failPass && /Independently review/.test(opts.system)) throw new Error("fixture review unavailable");
  const text = /Independently review/.test(opts.system) ? "REVIEW: mark venue evidence missing" : /Write the final/.test(opts.system) ? "# Booking draft\nVenue evidence missing." : "LEAD: draft for artist Nova";
  return { text, usage: { inputTokens: 11, outputTokens: 7 } };
} } });
const { POST } = await import("../app/api/artie/run/route.ts");
const { GET } = await import("../app/api/files/[id]/route.ts");
const request = () => new NextRequest("https://fixture.invalid/api/artie/run", { method: "POST", body: JSON.stringify({ message: "Build a booking EPK for Nova", skill: "create-an-epk", teamHandoffs: true }) });

process.env.ARTIE_TEAM_HANDOFFS_ENABLED = "true";
process.env.ARTIE_HOUSE_MODEL_ENABLED = "true";
process.env.ARTIE_HOUSE_MODEL_URL = "https://fixture.invalid";

test("live route code executes independent draft, review and delivery, saves file/receipts, and enforces download ownership", async () => {
  const response = await POST(request());
  assert.equal(response.status, 201);
  const result = await response.json();
  assert.deepEqual(result.handoffs.map(({ stage, specialistId, from }: { stage: string; specialistId: string; from: string[] }) => [stage, specialistId, from]), [
    ["lead", "epk-builder-agent", []], ["review", "outreach-agent", ["lead"]], ["delivery", "day-to-day-manager", ["lead", "review"]],
  ]);
  assert.equal(passes.length, 3);
  assert.ok(passes.every(p => p.maxRetries === 0));
  assert.match(passes[0].system, /indie/);
  assert.doesNotMatch(JSON.stringify(passes), /UNRELATED_ACCOUNT/);
  assert.match(passes[1].prompt, /LEAD: draft/);
  assert.match(passes[2].prompt, /REVIEW: mark venue evidence missing/);
  assert.deepEqual(result.tokens, { input: 33, output: 21 });
  assert.deepEqual((db.tables.agent_runs[0].output as { handoffs: unknown }).handoffs, result.handoffs);
  assert.equal(db.tables.ledger[0].amount, 0);
  assert.equal(db.tables.desk_messages.length, 2);
  assert.match(String(db.tables.desk_messages[1].content), /Your file is ready/);
  assert.ok([...uploads.values()][0].length > 1000, "actual DOCX bytes stored");
  const download = () => GET(new NextRequest(`https://fixture.invalid${result.document.download_url}`), { params: { id: result.document.file_id } });
  assert.equal((await download()).headers.get("location"), "https://fixture.invalid/owner-download");
  user = "different-owner";
  assert.equal((await download()).status, 404);
  user = null;
  assert.equal((await POST(request())).status, 401);
  user = USER;
});

test("review failure stops before synthesis, saving, charging or model fallback", async () => {
  failPass = true;
  const previousPasses = passes.length;
  const previousFiles = uploads.size;
  const response = await POST(request());
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error, "artie_team_draft_failed");
  assert.equal(passes.length - previousPasses, 2);
  assert.equal(uploads.size, previousFiles);
  assert.equal(db.tables.ledger.length, 1);
  failPass = false;
});

test("production gate cannot be turned on with the preview flags", async () => {
  const previousPasses = passes.length;
  process.env.VERCEL_ENV = "production";
  const response = await POST(request());
  delete process.env.VERCEL_ENV;
  assert.equal(response.status, 409);
  assert.equal(passes.length, previousPasses);
});

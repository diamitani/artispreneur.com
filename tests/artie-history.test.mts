/**
 * Fix 3: Ask Artie chats persist. Runs the REAL history route, rename route
 * and desk persistence against an in-memory database.
 *
 * Run: node --experimental-test-module-mocks --conditions=react-server \
 *        --import tsx --test tests/artie-history.test.mts
 */
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fakeSupabase } from "./helpers/fake-supabase.ts";
import { HISTORY_LIMIT, cleanTitle, recentHistory, sortChats, titleFrom } from "../lib/agent/history.ts";

const USER = "22222222-2222-4222-8222-222222222222";
const db = fakeSupabase();
let signedIn = true;

mock.module("../lib/supabase/server.ts", { namedExports: {
  getRequestUser: async () => (signedIn ? { id: USER } : null),
  createServiceClient: () => db.client,
  isSupabaseConfigured: () => true,
} });
mock.module("../lib/analytics/posthog-server.ts", { namedExports: { trackAndFlush: async () => undefined } });

const { GET: listChats } = await import("../app/api/chat/history/route.ts");
const convRoute = await import("../app/api/desks/[id]/conversations/[conversationId]/route.ts");
const { recordUserTurn, recordAssistantTurn } = await import("../lib/desks/server.ts");

test("history list: creates Home Base, starts empty", async () => {
  const res = await listChats();
  const body = await res.json();
  assert.equal(body.available, true);
  assert.ok(body.deskId);
  assert.deepEqual(body.conversations, []);
  const main = db.tables.desks.find((d) => d.kind === "main");
  assert.equal(main?.id, body.deskId, "chats live in the artist's Home Base desk");
});

test("a chat is saved with its first message as title, and reloads in order", async () => {
  const { deskId } = await (await listChats()).json();
  const id = await recordUserTurn(db.client, USER, deskId, null, "  How do I   register with ASCAP as a writer and publisher?  ");
  await recordAssistantTurn(db.client, USER, id, "Here's how…");
  const again = await recordUserTurn(db.client, USER, deskId, id, "And BMI?");
  assert.equal(again, id, "follow-ups stay in the same chat");
  const conv = db.tables.desk_conversations.find((c) => c.id === id)!;
  assert.equal(conv.title, "How do I register with ASCAP as a writer and publisher?");
  assert.equal(conv.message_count, 3);

  const res = await convRoute.GET(new Request("http://x") as never, { params: { id: deskId, conversationId: id } });
  const { messages } = await res.json();
  assert.deepEqual(messages.map((m: { role: string }) => m.role), ["user", "assistant", "user"]);
});

test("rename and delete; other users' chats are untouchable", async () => {
  const { deskId, conversations } = await (await listChats()).json();
  const id = conversations[0].id;
  const patch = (title: unknown, convId = id) =>
    convRoute.PATCH(new Request("http://x", { method: "PATCH", body: JSON.stringify({ title }) }) as never, { params: { id: deskId, conversationId: convId } });

  assert.equal((await patch("   ")).status, 400);
  const ok = await (await patch("ASCAP setup")).json();
  assert.equal(ok.conversation.title, "ASCAP setup");
  assert.equal((await patch("x", "33333333-3333-4333-8333-333333333333")).status, 404);

  db.tables.desk_conversations.push({ id: "44444444-4444-4444-8444-444444444444", user_id: "someone-else", desk_id: deskId, title: "theirs", message_count: 0, updated_at: new Date().toISOString() });
  assert.equal((await patch("mine now", "44444444-4444-4444-8444-444444444444")).status, 404);

  await convRoute.DELETE(new Request("http://x") as never, { params: { id: deskId, conversationId: id } });
  const after = await (await listChats()).json();
  assert.equal(after.conversations.length, 0, "deleted chat is gone; the other user's never listed");
});

test("history list is newest first", async () => {
  const { deskId } = await (await listChats()).json();
  const a = await recordUserTurn(db.client, USER, deskId, null, "first chat");
  await new Promise((r) => setTimeout(r, 5));
  const b = await recordUserTurn(db.client, USER, deskId, null, "second chat");
  const { conversations } = await (await listChats()).json();
  assert.deepEqual(conversations.map((c: { id: string }) => c.id), [b, a]);
});

test("signed out: no history", async () => {
  signedIn = false;
  assert.equal((await listChats()).status, 401);
  signedIn = true;
});

test("the model sees recent history only, starting on a user turn", () => {
  const msgs = Array.from({ length: 41 }, (_, i) => ({ role: i % 2 === 0 ? "user" : "assistant", content: String(i) }));
  const recent = recentHistory(msgs);
  assert.ok(recent.length <= HISTORY_LIMIT);
  assert.equal(recent[0].role, "user");
  assert.equal(recent.at(-1)!.content, "40");
  assert.equal(recentHistory(msgs.slice(0, 4)).length, 4);
});

test("title helpers", () => {
  assert.equal(titleFrom("a".repeat(80)).length, 61);
  assert.equal(titleFrom("   "), "New chat");
  assert.equal(cleanTitle("  Release \n plan "), "Release plan");
  assert.equal(cleanTitle(42), null);
  assert.equal(cleanTitle("x".repeat(200))!.length, 80);
  assert.deepEqual(sortChats([
    { id: "a", title: "", message_count: 0, updated_at: "2026-10-01" },
    { id: "b", title: "", message_count: 0, updated_at: "2026-10-18" },
  ]).map((c) => c.id), ["b", "a"]);
});

test("wiring: /app restores ?c=, saves to Home Base, chat route caps history", () => {
  const page = readFileSync(new URL("../app/(app)/app/page.tsx", import.meta.url), "utf8");
  assert.match(page, /conversationId=\{conversationId\}/);
  const client = readFileSync(new URL("../components/agent/AgentHomeClient.tsx", import.meta.url), "utf8");
  assert.match(client, /\/api\/chat\/history/);
  assert.match(client, /searchParams\.set\("c", id\)/);
  assert.match(client, /aria-label="New chat"/);
  assert.match(client, /method: "PATCH"/);
  assert.match(client, /method: "DELETE"/);
  const route = readFileSync(new URL("../app/api/chat/route.ts", import.meta.url), "utf8");
  assert.match(route, /const messages = recentHistory\(/);
});

test("reopening restores only this owner's conversation drafts without tool replay", async () => {
  const { deskId } = await (await listChats()).json();
  const id = await recordUserTurn(db.client, USER, deskId, null, "Create a draft");
  await recordAssistantTurn(db.client, USER, id, "Saved a draft");
  db.tables.desk_items ??= [];
  db.tables.desk_items.push(
    { id: "draft-mine", user_id: USER, desk_id: deskId, conversation_id: id, title: "My draft", body: "Source-bound content", type: "plan", status: "draft", created_at: "2026-11-19T00:00:00Z" },
    { id: "draft-other-owner", user_id: "someone-else", desk_id: deskId, conversation_id: id, title: "Private", body: "Must not load", created_at: "2026-11-19T00:00:00Z" },
    { id: "draft-other-chat", user_id: USER, desk_id: deskId, conversation_id: "other-chat", title: "Different chat", body: "Must not load", created_at: "2026-11-19T00:00:00Z" },
    { id: "draft-other-desk", user_id: USER, desk_id: "other-desk", conversation_id: id, title: "Different team", body: "Must not load", created_at: "2026-11-19T00:00:00Z" },
  );
  const result = await (await convRoute.GET(new Request("http://x") as never, { params: { id: deskId, conversationId: id } })).json();
  assert.deepEqual(result.items.map((item: {id:string}) => item.id), ["draft-mine"]);
  assert.equal(result.items[0].body, "Source-bound content");
  assert.deepEqual(result.messages.map((m: {role:string}) => m.role), ["user", "assistant"]);
  const ui = readFileSync(new URL("../components/agent/SavedConversationDrafts.tsx", import.meta.url), "utf8");
  assert.match(ui, /Saved drafts/);
  assert.match(ui, /DocumentCard/);
  assert.doesNotMatch(ui, /run_app_action|plan_royalty_registration/);
});

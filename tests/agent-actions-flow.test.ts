/**
 * The approval flow end to end, against an in-memory stand-in for Supabase
 * and a stubbed Composio API. Proves the safety properties:
 *   - nothing runs until approved
 *   - an approved action runs exactly once, even if Approve is pressed twice
 *   - another artist can't see or approve it
 *   - a successful pitch moves the linked contact to "pitched" + follow-up
 *
 * Run with --conditions=react-server (the server module imports "server-only").
 */
import test from "node:test";
import assert from "node:assert/strict";

process.env.COMPOSIO_API_KEY = "test-key";

type Row = Record<string, unknown>;

/** Minimal chainable query builder covering what lib/integrations/server uses. */
function fakeDb(tables: Record<string, Row[]>) {
  let nextId = 1;
  function from(table: string) {
    const rows = (tables[table] ??= []);
    let op: "select" | "update" | "insert" = "select";
    let patch: Row = {};
    let inserted: Row | null = null;
    const filters: Array<(r: Row) => boolean> = [];
    const matches = () => rows.filter((r) => filters.every((f) => f(r)));
    const builder = {
      select() {
        return builder;
      },
      eq(col: string, val: unknown) {
        filters.push((r) => r[col] === val);
        return builder;
      },
      update(p: Row) {
        op = "update";
        patch = p;
        return builder;
      },
      insert(r: Row) {
        op = "insert";
        inserted = { id: `00000000-0000-4000-8000-${String(nextId++).padStart(12, "0")}`, created_at: new Date().toISOString(), status: "pending", ...r };
        rows.push(inserted);
        return builder;
      },
      run(): Row[] {
        if (op === "insert") return inserted ? [inserted] : [];
        const hit = matches();
        if (op === "update") hit.forEach((r) => Object.assign(r, patch));
        return hit;
      },
      async maybeSingle() {
        const hit = builder.run();
        return { data: hit[0] ?? null, error: null };
      },
      async single() {
        const hit = builder.run();
        return hit[0] ? { data: hit[0], error: null } : { data: null, error: { code: "PGRST116" } };
      },
      then(resolve: (v: { data: Row[]; error: null }) => void) {
        resolve({ data: builder.run(), error: null });
      },
    };
    return builder;
  }
  return { from } as unknown as import("@supabase/supabase-js").SupabaseClient;
}

const ARTIST = "11111111-1111-4111-8111-111111111111";
const STRANGER = "22222222-2222-4222-8222-222222222222";

function stubComposio() {
  const calls: Array<{ url: string; body: unknown }> = [];
  globalThis.fetch = (async (url: string | URL, init?: RequestInit) => {
    if (String(url).includes("/connected_accounts?")) return new Response(JSON.stringify({items:[{id:"account-1",user_id:ARTIST,toolkit:{slug:"gmail"},status:"ACTIVE"}]}));
    calls.push({ url: String(url), body: init?.body ? JSON.parse(String(init.body)) : null });
    return new Response(JSON.stringify({ successful: true, data: { id: "msg-1" }, error: null }), { status: 200 });
  }) as typeof fetch;
  return calls;
}

test("an approved action runs exactly once and updates the contact", async () => {
  const { createPendingAction, decideAction } = await import("../lib/integrations/server");
  const contactId = "33333333-3333-4333-8333-333333333333";
  const tables: Record<string, Row[]> = {
    agent_actions: [],
    artist_contacts: [{ id: contactId, user_id: ARTIST, stage: "to_contact", next_follow_up: null }],
  };
  const sb = fakeDb(tables);
  const calls = stubComposio();

  const queued = await createPendingAction(sb, {
    userId: ARTIST,
    connectedAccountId: "account-1",
    toolSlug: "GMAIL_SEND_EMAIL",
    toolkitSlug: "gmail",
    summary: "Email booking pitch to Sam",
    args: { recipient_email: "sam@hideout.example", subject: "Booking", body: "Hi Sam" },
    contactId,
  });
  assert.ok(queued.ok);
  const id = (queued as { id: string }).id;
  assert.equal(calls.length, 0, "queuing must not send anything");

  // Someone else can't approve it.
  const foreign = await decideAction(sb, STRANGER, id, "approve");
  assert.deepEqual(foreign, { ok: false, status: 404, error: "Action not found." });
  assert.equal(calls.length, 0);

  // The owner approves: it runs once.
  const first = await decideAction(sb, ARTIST, id, "approve");
  assert.ok(first.ok);
  assert.equal((first as unknown as { row: Row }).row.status, "done");
  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /\/tools\/execute\/GMAIL_SEND_EMAIL$/);
  assert.equal((calls[0].body as Row).user_id, ARTIST);
  assert.equal((calls[0].body as Row).connected_account_id, "account-1");
  assert.equal("__approval" in ((calls[0].body as Row).arguments as Row), false);

  // A second press (double click, replayed request) is refused and sends nothing.
  const second = await decideAction(sb, ARTIST, id, "approve");
  assert.equal(second.ok, false);
  assert.equal((second as { status: number }).status, 409);
  assert.equal(calls.length, 1, "must never send twice");

  // CRM: the contact is now pitched with a follow-up date.
  const contact = tables.artist_contacts[0];
  assert.equal(contact.stage, "pitched");
  assert.match(String(contact.next_follow_up), /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(contact.last_contacted_at);
});

test("a cancelled action never runs", async () => {
  const { createPendingAction, decideAction } = await import("../lib/integrations/server");
  const tables: Record<string, Row[]> = { agent_actions: [] };
  const sb = fakeDb(tables);
  const calls = stubComposio();
  const queued = await createPendingAction(sb, {
    userId: ARTIST,
    connectedAccountId: "account-1",
    toolSlug: "INSTAGRAM_CREATE_POST",
    toolkitSlug: "instagram",
    summary: "Post release announcement",
    args: { caption: "Out now" },
  });
  const id = (queued as { id: string }).id;
  const cancelled = await decideAction(sb, ARTIST, id, "cancel");
  assert.ok(cancelled.ok);
  assert.equal((cancelled as unknown as { row: Row }).row.status, "cancelled");
  const late = await decideAction(sb, ARTIST, id, "approve");
  assert.equal(late.ok, false);
  assert.equal(calls.length, 0);
});

test("a failed send is recorded as failed, not done", async () => {
  const { createPendingAction, decideAction } = await import("../lib/integrations/server");
  const tables: Record<string, Row[]> = { agent_actions: [] };
  const sb = fakeDb(tables);
  globalThis.fetch = (async (url: string | URL) => String(url).includes("/connected_accounts?") ? new Response(JSON.stringify({items:[{id:"account-1", user_id:ARTIST,toolkit:{slug:"gmail"},status:"ACTIVE"}]})) :
    new Response(JSON.stringify({ successful: false, data: null, error: "Recipient address rejected" }), { status: 200 })) as typeof fetch;
  const queued = await createPendingAction(sb, {
    userId: ARTIST,
    connectedAccountId: "account-1",
    toolSlug: "GMAIL_SEND_EMAIL",
    toolkitSlug: "gmail",
    summary: "Email pitch",
    args: { recipient_email: "bad" },
  });
  const res = await decideAction(sb, ARTIST, (queued as { id: string }).id, "approve");
  assert.ok(res.ok);
  const row = (res as unknown as { row: Row }).row;
  assert.equal(row.status, "failed");
  assert.equal(row.error, "Recipient address rejected");
});


test("old unbound requests and revoked accounts never execute", async () => {
 const {decideAction, createPendingAction}=await import("../lib/integrations/server");
 const tables: Record<string,Row[]>={agent_actions:[{id:"old",user_id:ARTIST,status:"pending",created_at:new Date().toISOString(),arguments:{body:"old"}}]};
 const sb=fakeDb(tables);const calls=stubComposio();
 const old=await decideAction(sb,ARTIST,"old","approve");assert.equal(old.ok,false);assert.equal(calls.length,0);
 const queued=await createPendingAction(sb,{userId:ARTIST,connectedAccountId:"revoked",toolSlug:"GMAIL_SEND_EMAIL",toolkitSlug:"gmail",summary:"Draft",args:{body:"reviewed"}});
 assert.ok(queued.ok);if(!queued.ok)return;
 assert.equal((await decideAction(sb,ARTIST,queued.id,"approve")).ok,false);assert.equal(calls.length,0);
 assert.equal((await decideAction(sb,ARTIST,"old","cancel")).ok,true);
});

test("reserved binding and oversized input cannot enter the approval queue",async()=>{
 const {createPendingAction}=await import("../lib/integrations/server");const sb=fakeDb({agent_actions:[]});
 for(const args of [{__approval:{accountId:"other"}},{body:"x".repeat(20001)}]) {
 const result=await createPendingAction(sb,{userId:ARTIST,connectedAccountId:"account-1",toolSlug:"GMAIL_SEND_EMAIL",toolkitSlug:"gmail",summary:"Draft",args});assert.equal(result.ok,false);
 }
});

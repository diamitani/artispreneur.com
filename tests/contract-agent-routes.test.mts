process.env.SHARED_PRIVATE_HOLD = "off"; // this suite covers the AI path; the hold has its own tests
import test, { after, mock } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { PDFDocument, StandardFonts } from "pdf-lib";

/* ---- in-memory database with just enough of the Supabase query builder ---- */
type Row = Record<string, any>;
const db: Record<string, Row[]> = { artist_contracts: [], artist_folders: [], artist_contract_events: [], profiles: [], catalog_tracks: [] };
// The artist's saved business details: the only source of "Jordan Lee" the draft checker will accept.
db.profiles.push({ user_id: "11111111-1111-4111-8111-111111111111", business_identity: { legalName: "Jordan Lee", stageName: "J. Lee", state: "Georgia", email: "jordan@example.com" } });
const stored = new Map<string, { bytes: Uint8Array; type: string }>();

function table(name: string) {
  let op: "select" | "insert" | "update" | "delete" = "select";
  let payload: Row = {};
  const filters: [string, unknown][] = [];
  const rows = () => db[name];
  const match = (r: Row) => filters.every(([k, v]) => r[k] === v);
  async function run(mode: "single" | "maybe" | "many") {
    if (!rows()) return { data: null, error: { message: "no such table" } };
    if (op === "insert") {
      const row = { id: crypto.randomUUID(), created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...payload };
      rows().push(row);
      return { data: mode === "many" ? [row] : row, error: null };
    }
    const hit = rows().filter(match);
    if (op === "update") { hit.forEach((r) => Object.assign(r, payload)); return { data: hit, error: null }; }
    if (op === "delete") { db[name] = rows().filter((r) => !match(r)); return { data: hit, error: null }; }
    if (mode === "single") return hit[0] ? { data: hit[0], error: null } : { data: null, error: { message: "none" } };
    if (mode === "maybe") return { data: hit[0] ?? null, error: null };
    return { data: hit, error: null };
  }
  const q: any = {
    select() { return q; },
    insert(p: Row) { op = "insert"; payload = p; return q; },
    update(p: Row) { op = "update"; payload = p; return q; },
    delete() { op = "delete"; return q; },
    eq(k: string, v: unknown) { filters.push([k, v]); return q; },
    in() { return q; }, order() { return q; }, limit() { return q; }, not() { return q; },
    single: () => run("single"),
    maybeSingle: () => run("maybe"),
    then: (res: any, rej: any) => run("many").then(res, rej),
  };
  return q;
}
const sb = {
  from: (name: string) => table(name),
  storage: {
    from: () => ({
      async download(path: string) { const f = stored.get(path); return f ? { data: new Blob([f.bytes], { type: f.type }), error: null } : { data: null, error: { message: "missing" } }; },
      async upload() { return { error: null }; },
      async remove() { return { error: null }; },
    }),
  },
};

let signedIn = true;
const ME = "11111111-1111-4111-8111-111111111111";
mock.module("../lib/supabase/server.ts", { namedExports: { createServiceClient: () => sb, getRequestUser: async () => (signedIn ? { id: ME } : null), isSupabaseConfigured: () => true } });
mock.module("../lib/rate-limit.ts", { namedExports: { checkEndpointRateLimit: async () => ({ allowed: true, retryAfterSeconds: 0, window: null }) } });
mock.module("../lib/record-page.ts", { namedExports: { loadRecordForPage: async () => ({ record: null, userId: ME, email: "jordan@example.com" }) } });

/* ---- fake model: the pick/draft/analysis answers the real model would give ---- */
const modelCalls: { fn: string; system: string; prompt: string }[] = [];
let draftText = "";
let analysisOverride: Row = {};
const CONTRACT = `PRODUCER AGREEMENT. This Producer Agreement is made on December 2, 2026 between Jordan Lee ("Artist") and Sam Beats ("Producer"). 1. Fee. Artist shall pay Producer a flat fee of $500 for the track "Night Drive". 2. Ownership. Producer hereby assigns all right, title and interest in the master recording to Artist in perpetuity. 3. Governing law. This Agreement is governed by the laws of Georgia. Both parties have read and understood this entire agreement before signing.`;
mock.module("ai", {
  namedExports: {
    generateText: async (a: any) => { if (a.prompt === "Reply with: ok") return { text: "ok" }; modelCalls.push({ fn: "text", system: a.system, prompt: a.prompt }); return { text: draftText }; },
    generateObject: async (a: any) => {
      modelCalls.push({ fn: "object", system: a.system, prompt: a.prompt });
      if (/Pick the closest template/.test(a.system)) return { object: { templateId: "producer-composer-agreement", title: "Producer agreement with Sam Beats", counterparty: "Sam Beats" } };
      return { object: { documentType: "Producer agreement", summary: "Artist pays a flat fee.", parties: [{ name: "Jordan Lee", role: "Artist" }], term: null, money: [{ item: "Flat fee", amount: "$500", quote: 'Artist shall pay Producer a flat fee of $500 for the track "Night Drive"' }], rights: [], risks: [{ level: "red", title: "Perpetual", why: "Never reverts.", askFor: "A term.", quote: "assigns all right, title and interest in the master recording to Artist in perpetuity" }], missing: ["Credit clause"], questions: ["Who pays for mixing?"], ...analysisOverride } };
    },
  },
});
// Free-plan routes now use OpenRouter's allowlisted pool. Supply an offline
// fixture key and exercise the real router with mocked model calls above.
const priorOpenRouterKey = process.env.OPENROUTER_API_KEY;
const priorGatewayKey = process.env.AI_GATEWAY_API_KEY;
delete process.env.OPENROUTER_API_KEY;
after(() => {
  if (priorOpenRouterKey === undefined) delete process.env.OPENROUTER_API_KEY;
  else process.env.OPENROUTER_API_KEY = priorOpenRouterKey;
  if (priorGatewayKey === undefined) delete process.env.AI_GATEWAY_API_KEY;
  else process.env.AI_GATEWAY_API_KEY = priorGatewayKey;
});
let gatewayCalls = 0;
mock.module("@ai-sdk/gateway", {
  namedExports: { createGateway: () => { gatewayCalls++; return (id: string) => ({ id }); } },
});

// Keep free-tier routing real, but use inert credentials with the mocked SDK above.
// The existing configuration-failure test must clear both providers.
process.env.OPENROUTER_API_KEY = "fixture-openrouter-no-network";

const gen = await import("../app/api/vault/contracts/generate/route.ts");
const ana = await import("../app/api/vault/contracts/analyze/route.ts");

const GOOD = `# Producer Agreement

This agreement is made on 2026-12-02 between Jordan Lee ("Artist") and [TO CONFIRM: Producer's legal name] ("Producer") for the track "Night Drive".

## 1. Fee
Artist will pay [TO CONFIRM: fee] on delivery of the final mix, as the parties agree in writing.

## 2. Ownership
Artist owns the master recording, and Producer assigns any rights in it to Artist on payment.

## 3. Termination
Either party may end this agreement by written notice if the other materially breaches it and does not fix the breach in a reasonable time.

## 4. Governing law
This agreement is governed by the laws of Georgia.

Signature: ____________________
`;

function post(handler: (r: NextRequest) => Promise<Response>, url: string, body: FormData | Row) {
  const isForm = body instanceof FormData;
  return handler(new NextRequest(`https://example.com${url}`, { method: "POST", ...(isForm ? { body } : { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }) }));
}
const form = (fields: Record<string, string | File>) => { const f = new FormData(); for (const [k, v] of Object.entries(fields)) f.append(k, v); return f; };

test("generate: needs sign-in, AI configured and a real request", async () => {
  process.env.AI_GATEWAY_API_KEY = "test-key";
  signedIn = false;
  assert.equal((await post(gen.POST, "/api/vault/contracts/generate", form({ prompt: "A producer agreement with Sam Beats for Night Drive." }))).status, 401);
  signedIn = true;
  const short = await post(gen.POST, "/api/vault/contracts/generate", form({ prompt: "contract" }));
  assert.equal(short.status, 422);
  delete process.env.AI_GATEWAY_API_KEY;
  delete process.env.OPENROUTER_API_KEY;
  assert.equal((await post(gen.POST, "/api/vault/contracts/generate", form({ prompt: "A producer agreement with Sam Beats for Night Drive." }))).status, 503);
  process.env.AI_GATEWAY_API_KEY = "test-key";
  process.env.OPENROUTER_API_KEY = "fixture-openrouter-no-network";
  assert.equal(db.artist_contracts.length, 0, "nothing is saved when it can't run");
});

test("free plan: unavailable free pool never falls back to the paid gateway", async () => {
  const modelCallsBefore = modelCalls.length;
  const gatewayCallsBefore = gatewayCalls;
  const draftsBefore = db.artist_contracts.length;
  delete process.env.OPENROUTER_API_KEY;
  try {
    const result = await post(gen.POST, "/api/vault/contracts/generate", form({ prompt: "A producer agreement with Sam Beats for Night Drive." }));
    assert.equal(result.status, 503);
    assert.equal(modelCalls.length, modelCallsBefore);
    assert.equal(gatewayCalls, gatewayCallsBefore);
    assert.equal(db.artist_contracts.length, draftsBefore);
  } finally {
    process.env.OPENROUTER_API_KEY = "test-free-pool-key";
  }
});

test("generate: a prompt becomes a saved DRAFT with its PAL manifest and checks, owned by the artist", async () => {
  draftText = GOOD;
  modelCalls.length = 0;
  const res = await post(gen.POST, "/api/vault/contracts/generate", form({ prompt: "A producer agreement with Sam Beats for my song Night Drive. I keep the masters." }));
  assert.equal(res.status, 201);
  const body = (await res.json()) as any;
  const row = db.artist_contracts.find((r) => r.id === body.id)!;
  assert.equal(row.user_id, ME);
  assert.equal(row.status, "draft", "a draft until the artist approves it");
  assert.equal(row.template_id, "producer-composer-agreement");
  assert.equal(row.counterparty_name, "Sam Beats");
  assert.match(row.body, /Producer Agreement/);
  assert.match(row.body, /not legal advice/i);
  assert.equal(row.inputs.generated, true);
  assert.deepEqual(row.inputs.pal.allowedTools, []);
  assert.ok(row.inputs.pal.criteria.includes("Artist reviews and approves the draft before using it"));
  assert.equal(body.openBlanks, 2);
  assert.deepEqual(body.warnings, []);
  assert.ok(db.artist_contract_events.some((e) => e.contract_id === row.id && e.action === "ai_drafted"));
  // Two model calls: pick a template, then draft. The facts the model saw included only the artist's own.
  assert.deepEqual(modelCalls.map((c) => c.fn), ["object", "text"]);
  assert.match(modelCalls[1].prompt, /Today's date: \d{4}-\d{2}-\d{2}/);
});

test("generate: invented numbers and names are saved as warnings on the draft", async () => {
  draftText = GOOD.replace("[TO CONFIRM: fee]", "$12,000") + "\nThis has been sent to Quincy Marlowe Records.";
  const res = await post(gen.POST, "/api/vault/contracts/generate", form({ prompt: "Producer agreement for Night Drive with Sam Beats, flat fee." }));
  assert.equal(res.status, 201);
  const body = (await res.json()) as any;
  assert.ok(body.warnings.length >= 2);
  const row = db.artist_contracts.find((r) => r.id === body.id)!;
  assert.match(row.inputs.warnings.join(" "), /12,000/);
  assert.match(row.inputs.warnings.join(" "), /Quincy Marlowe/);
});

test("generate: an attached document is read and given to the model as data", async () => {
  draftText = GOOD.replace("[TO CONFIRM: fee]", "$900");
  modelCalls.length = 0;
  const file = new File(["Term sheet. Producer fee: $900 flat, paid on delivery."], "term-sheet.txt", { type: "text/plain" });
  const res = await post(gen.POST, "/api/vault/contracts/generate", form({ prompt: "Turn the attached term sheet into a producer agreement.", file }));
  assert.equal(res.status, 201);
  const body = (await res.json()) as any;
  assert.deepEqual(body.warnings.filter((w: string) => /900/.test(w)), []);
  assert.match(modelCalls[1].prompt, /<document name="term-sheet.txt">[\s\S]*\$900 flat/);
  const row = db.artist_contracts.find((r) => r.id === body.id)!;
  assert.deepEqual(row.inputs.sourceDocument, { name: "term-sheet.txt", read: "text" });
  // A file that can't be read is refused before any model call.
  const before = modelCalls.length;
  const bad = await post(gen.POST, "/api/vault/contracts/generate", form({ prompt: "Turn the attached into a producer agreement.", file: new File(["MZ"], "run.exe", { type: "application/octet-stream" }) }));
  assert.equal(bad.status, 415);
  assert.equal(modelCalls.length, before);
});

test("generate: sections must be the artist's own; a model failure saves nothing", async () => {
  const mine = { id: "22222222-2222-4222-8222-222222222222", user_id: ME, area: "contracts", name: "Business" };
  const theirs = { id: "33333333-3333-4333-8333-333333333333", user_id: "someone-else", area: "contracts", name: "Theirs" };
  const wrongArea = { id: "44444444-4444-4444-8444-444444444444", user_id: ME, area: "files", name: "Pics" };
  db.artist_folders.push(mine, theirs, wrongArea);
  draftText = GOOD;
  const ok = await post(gen.POST, "/api/vault/contracts/generate", form({ prompt: "Producer agreement for Night Drive with Sam Beats.", folderId: mine.id }));
  assert.equal(ok.status, 201);
  const okId = ((await ok.json()) as any).id;
  assert.equal(db.artist_contracts.find((r) => r.id === okId)!.folder_id, mine.id);
  for (const f of [theirs.id, wrongArea.id]) {
    assert.equal((await post(gen.POST, "/api/vault/contracts/generate", form({ prompt: "Producer agreement for Night Drive with Sam Beats.", folderId: f }))).status, 404);
  }
  const count = db.artist_contracts.length;
  draftText = "Sure! Here you go.";
  assert.equal((await post(gen.POST, "/api/vault/contracts/generate", form({ prompt: "Producer agreement for Night Drive with Sam Beats." }))).status, 502);
  assert.equal(db.artist_contracts.length, count);
});

test("analyze: pasted text, file upload and refusals", async () => {
  analysisOverride = {};
  const pasted = await post(ana.POST, "/api/vault/contracts/analyze", { text: CONTRACT });
  assert.equal(pasted.status, 200);
  const a = ((await pasted.json()) as any).analysis;
  assert.equal(a.source, "pasted");
  assert.equal(a.money[0].verified, true);
  assert.equal(a.risks[0].verified, true);
  assert.ok(a.scan.flags.some((f: any) => f.id === "perpetuity"));
  assert.ok(a.attorneyRecommended);

  const tooShort = await post(ana.POST, "/api/vault/contracts/analyze", { text: "Pay me five dollars." });
  assert.equal(tooShort.status, 422);

  const withFile = await post(ana.POST, "/api/vault/contracts/analyze", form({ file: new File([CONTRACT], "deal.txt", { type: "text/plain" }) }));
  assert.equal(withFile.status, 200);
  assert.equal(((await withFile.json()) as any).analysis.source, "text");

  signedIn = false;
  assert.equal((await post(ana.POST, "/api/vault/contracts/analyze", { text: CONTRACT })).status, 401);
  signedIn = true;
});

test("analyze: a made-up quote from the model is marked unverified, not trusted", async () => {
  analysisOverride = { risks: [{ level: "red", title: "Invented", why: "x", askFor: "y", quote: "Artist waives every future royalty for all time and in all media" }] };
  const res = await post(ana.POST, "/api/vault/contracts/analyze", { text: CONTRACT });
  const a = ((await res.json()) as any).analysis;
  assert.equal(a.risks[0].verified, false);
  analysisOverride = {};
});

test("analyze: a saved contract is analyzed from its own text and the result is kept on it; other artists' contracts are off limits", async () => {
  const mine: Row = { id: "55555555-5555-4555-8555-555555555555", user_id: ME, template_id: "producer-composer-agreement", title: "Mine", status: "draft", body: CONTRACT, inputs: { generated: true }, updated_at: new Date().toISOString() };
  const theirs: Row = { ...mine, id: "66666666-6666-4666-8666-666666666666", user_id: "someone-else", title: "Theirs" };
  db.artist_contracts.push(mine, theirs);
  const res = await post(ana.POST, "/api/vault/contracts/analyze", { contractId: mine.id });
  assert.equal(res.status, 200);
  assert.equal(((await res.json()) as any).analysis.source, "contract");
  assert.equal(mine.inputs.generated, true, "existing inputs are kept");
  assert.equal(mine.inputs.analysis.documentType, "Producer agreement");
  assert.equal((await post(ana.POST, "/api/vault/contracts/analyze", { contractId: theirs.id })).status, 404);
  assert.equal(theirs.inputs.analysis, undefined);
  assert.equal((await post(ana.POST, "/api/vault/contracts/analyze", { contractId: "not-a-uuid" })).status, 404);
});

test("analyze: an uploaded PDF contract is read from private storage", async () => {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const page = pdf.addPage([612, 792]);
  CONTRACT.match(/.{1,90}(\s|$)/g)!.forEach((line, i) => page.drawText(line.trim(), { x: 30, y: 750 - i * 15, size: 10, font }));
  const bytes = await pdf.save();
  stored.set("me/uploaded/deal.pdf", { bytes, type: "application/pdf" });
  const row: Row = { id: "77777777-7777-4777-8777-777777777777", user_id: ME, template_id: "uploaded", title: "Deal", status: "signed", body: "", inputs: { uploaded: true }, signed_file_path: "me/uploaded/deal.pdf", signed_file_name: "deal.pdf", updated_at: new Date().toISOString() };
  db.artist_contracts.push(row);
  const res = await post(ana.POST, "/api/vault/contracts/analyze", { contractId: row.id });
  assert.equal(res.status, 200);
  const a = ((await res.json()) as any).analysis;
  assert.equal(a.source, "pdf");
  assert.equal(a.money[0].verified, true, "the quote was found in the text read from the PDF");
  assert.ok(row.inputs.analysis, "saved on the record");
  // No file attached → a clear refusal.
  const empty: Row = { ...row, id: "88888888-8888-4888-8888-888888888888", signed_file_path: null };
  db.artist_contracts.push(empty);
  assert.equal((await post(ana.POST, "/api/vault/contracts/analyze", { contractId: empty.id })).status, 404);
});

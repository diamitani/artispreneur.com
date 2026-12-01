import test from "node:test";
import assert from "node:assert/strict";
import {
  GB, MB, STORAGE_ADDONS, STORAGE_TIER_LIMITS, accountStorageLimit, addonStatusIsActive,
  checkStorageFits, getStorageAddon, storageAddonsEnabled,
} from "../lib/storage/plans";
import { computeStorageBreakdown, getUserStorageQuota } from "../lib/catana/storage";
import { grantStorageAddonFromCheckout, syncStorageAddonSubscription } from "../lib/storage/addons-server";
import { generatedItem, uploadItem } from "../lib/files/library";
import { OCR_HEADER, isOcrText, normalizeOcrText, ocrAttachment, ocrEnabled, wantsOcr } from "../lib/chat/ocr";
import { planAttachmentParts, type ReadyAttachment } from "../lib/chat/attachments";

const USER = "11111111-1111-4111-8111-111111111111";

/** Minimal Supabase double: from(table).select().eq().limit() / maybeSingle(), upsert, update().eq(). */
function fakeDb(tables: Record<string, Record<string, unknown>[] | { error: string }>, profile: Record<string, unknown> | null = null) {
  const writes: { table: string; op: string; row: Record<string, unknown>; opts?: unknown }[] = [];
  const client = {
    writes,
    from(table: string) {
      const t = tables[table];
      const result = t && !Array.isArray(t) ? { data: null, error: { message: t.error } } : { data: t ?? [], error: t ? null : { message: "relation does not exist" } };
      const q = {
        select: () => q, eq: () => q, order: () => q, in: () => q, not: () => q,
        limit: async () => result,
        maybeSingle: async () => ({ data: table === "profiles" ? profile : null, error: null }),
        upsert: async (row: Record<string, unknown>, opts?: unknown) => { writes.push({ table, op: "upsert", row, opts }); return { error: null }; },
        update: (row: Record<string, unknown>) => ({ eq: async () => { writes.push({ table, op: "update", row }); return { error: null }; } }),
      };
      return q;
    },
  };
  return client as never as import("@supabase/supabase-js").SupabaseClient & { writes: typeof writes };
}

test("plan storage is in config, ordered by tier, and add-ons are placeholders off by default", () => {
  assert.equal(STORAGE_TIER_LIMITS.free, 5 * GB);
  assert.ok(STORAGE_TIER_LIMITS.free < STORAGE_TIER_LIMITS.all_access);
  assert.ok(STORAGE_TIER_LIMITS.all_access < STORAGE_TIER_LIMITS.pro);
  assert.ok(STORAGE_TIER_LIMITS.pro < STORAGE_TIER_LIMITS.label);
  assert.equal(storageAddonsEnabled({}), false, "sales stay off until Patrick flips the flag");
  assert.equal(storageAddonsEnabled({ ARTISPRENEUR_STORAGE_ADDONS_ENABLED: "true" }), true);
  assert.equal(new Set(STORAGE_ADDONS.map((a) => a.lookupKey)).size, STORAGE_ADDONS.length);
  assert.equal(getStorageAddon("storage-100gb")?.bytes, 100 * GB);
  assert.equal(getStorageAddon("storage-free-tb"), undefined);
});

test("limit = plan (or a larger admin override) + active add-ons; the 5 GB column default no longer caps paid plans", () => {
  assert.equal(accountStorageLimit({ tier: "all_access", overrideBytes: 5 * GB }), 50 * GB, "the old bug: paid plans read the 5 GB default");
  assert.equal(accountStorageLimit({ tier: "free", overrideBytes: 20 * GB }), 20 * GB, "a comped override still counts");
  assert.equal(accountStorageLimit({ tier: "free", overrideBytes: null, addonBytes: 100 * GB }), 105 * GB);
  assert.equal(accountStorageLimit({ tier: "pro", addonBytes: -5 }), 200 * GB);
  assert.ok(addonStatusIsActive("active") && addonStatusIsActive("past_due") && !addonStatusIsActive("canceled") && !addonStatusIsActive("incomplete"));
});

test("over-limit message names the numbers and the way out", () => {
  assert.deepEqual(checkStorageFits({ usedBytes: 1 * GB, limitBytes: 5 * GB }, 10 * MB), { ok: true });
  const no = checkStorageFits({ usedBytes: 5 * GB - 1 * MB, limitBytes: 5 * GB }, 10 * MB, "press-photo.png");
  assert.equal(no.ok, false);
  assert.match(no.message!, /press-photo\.png \(10 MB\) won't fit/);
  assert.match(no.message!, /of your 5 GB storage, 1 MB left/);
  assert.match(no.message!, /add more storage/);
});

test("usage counts catalogue, uploads (ready only) and generated files; add-ons raise the limit", async () => {
  const sb = fakeDb({
    catalog_tracks: [{ audio_file_url: "u/a.wav", audio_file_size: 3 * MB }],
    catalog_assets: [{ file_url: "u/a.wav", file_size_bytes: 3 * MB }, { file_url: "u/c.pdf", file_size_bytes: 1 * MB }],
    chat_attachments: [{ bytes: 2 * MB, status: "ready" }, { bytes: 9 * MB, status: "rejected" }, { bytes: 4 * MB, status: "pending" }],
    agent_files: [{ bytes: 1 * MB }, { bytes: 1 * MB }],
    storage_addons: [{ bytes: 100 * GB, status: "active" }, { bytes: 500 * GB, status: "canceled" }],
  }, { tier: "all_access", storage_limit_bytes: 5 * GB, storage_used_bytes: 0 });
  assert.deepEqual(await computeStorageBreakdown(sb, USER), { catalogBytes: 4 * MB, uploadBytes: 2 * MB, generatedBytes: 2 * MB });
  const q = await getUserStorageQuota(sb, USER);
  assert.equal(q.usedBytes, 8 * MB);
  assert.equal(q.limitBytes, 150 * GB, "50 GB All-Access + 100 GB active add-on; the canceled one doesn't count");
  assert.equal(q.addonBytes, 100 * GB);
});

test("missing new tables (migration not applied yet) count as zero instead of breaking catalogue uploads", async () => {
  const sb = fakeDb({ catalog_tracks: [{ audio_file_url: "u/a.wav", audio_file_size: 1 * MB }], catalog_assets: [] }, { tier: "free" });
  const q = await getUserStorageQuota(sb, USER);
  assert.equal(q.usedBytes, 1 * MB);
  assert.equal(q.limitBytes, 5 * GB);
});

test("webhook helpers: paid checkout grants once per subscription, unpaid waits, deleted revokes, incomplete never grants", async () => {
  const sb = fakeDb({});
  const session = { id: "cs_1", mode: "subscription", payment_status: "paid", subscription: "sub_1", customer: "cus_1", metadata: { kind: "storage_addon", addon_id: "storage-100gb", user_id: USER } };
  assert.deepEqual(await grantStorageAddonFromCheckout(sb, session as never), { ok: true });
  assert.equal(sb.writes[0].row.bytes, 100 * GB);
  assert.equal(sb.writes[0].row.status, "active");
  assert.deepEqual(sb.writes[0].opts, { onConflict: "stripe_subscription_id" });

  assert.deepEqual(await grantStorageAddonFromCheckout(sb, { ...session, payment_status: "unpaid" } as never), { ok: true, skipped: "unpaid" });
  assert.deepEqual(await grantStorageAddonFromCheckout(sb, { ...session, metadata: { ...session.metadata, addon_id: "storage-99tb" } } as never), { ok: true, skipped: "bad_metadata" });
  assert.equal(sb.writes.length, 1);

  const sub = { id: "sub_1", status: "active", customer: "cus_1", metadata: session.metadata, items: { data: [{ current_period_end: 1_900_000_000 }] } };
  await syncStorageAddonSubscription(sb, { ...sub, status: "incomplete" } as never);
  assert.equal(sb.writes.length, 1, "incomplete is ignored");
  await syncStorageAddonSubscription(sb, sub as never, true);
  assert.equal(sb.writes.at(-1)!.row.status, "canceled");
  await syncStorageAddonSubscription(sb, { ...sub, status: "past_due" } as never);
  assert.equal(sb.writes.at(-1)!.row.status, "past_due");
  assert.ok(String(sb.writes.at(-1)!.row.current_period_end).startsWith("2030-"));
});

test("library items: uploads and generated files get owner-checked download + delete routes", () => {
  const u = uploadItem({ id: "a1", file_name: "cover.png", kind: "image", bytes: 1234, pages: null, ocr_status: "needs_vision", created_at: "2026-11-30T00:00:00Z", ocr: true });
  assert.equal(u.downloadUrl, "/api/chat/attachments/a1");
  assert.equal(u.readable, "ocr");
  const g = generatedItem({ id: "f1", file_name: "pat-dia-epk-general.pdf", format: "pdf", bytes: 99, source: "epk_pdf", title: null, created_at: "2026-11-30T00:00:00Z" });
  assert.equal(g.downloadUrl, "/api/files/f1");
  assert.equal(g.deleteUrl, "/api/files/f1");
  assert.equal(g.kind, "pdf");
});

test("OCR: images and scans only, headed text, NO_TEXT and failures are null, never throws", async () => {
  assert.equal(ocrEnabled({}), false);
  assert.equal(ocrEnabled({ AI_GATEWAY_API_KEY: "x" }), true);
  assert.equal(ocrEnabled({ AI_GATEWAY_API_KEY: "x", ATTACHMENT_OCR_ENABLED: "false" }), false);
  assert.ok(wantsOcr("image", "needs_vision", 1000));
  assert.ok(wantsOcr("pdf", "needs_vision", 1000));
  assert.ok(!wantsOcr("pdf", "text", 1000), "a PDF with a text layer isn't OCR'd");
  assert.ok(!wantsOcr("image", "needs_vision", 25 * MB), "over the model's binary budget");
  assert.equal(normalizeOcrText("NO_TEXT"), null);
  assert.ok(isOcrText(normalizeOcrText("Pat Dia\nLive at the Echo")));

  let seen: { modelId: string; part: { type: string } } | null = null;
  const text = await ocrAttachment(
    { kind: "image", mediaType: "image/png", bytes: new Uint8Array([1, 2, 3]) },
    { modelId: "openai/gpt-4o-mini", generate: async (a) => { seen = a; return "SOLD OUT\nMarch 3 · The Echo"; } },
  );
  assert.equal(text, `${OCR_HEADER}\nSOLD OUT\nMarch 3 · The Echo`);
  assert.equal(seen!.part.type, "image");

  const pdf = await ocrAttachment({ kind: "pdf", mediaType: "application/pdf", bytes: new Uint8Array([1]) }, { modelId: "openai/gpt-4o-mini", generate: async (a) => { seen = a; return "Scanned contract text"; } });
  assert.match(pdf!, /Scanned contract text/);
  assert.equal(seen!.part.type, "file");

  assert.equal(await ocrAttachment({ kind: "image", mediaType: "image/png", bytes: new Uint8Array([1]) }, { modelId: "openai/gpt-4o-mini", generate: async () => { throw new Error("402"); } }), null);
  assert.equal(await ocrAttachment({ kind: "image", mediaType: "image/png", bytes: new Uint8Array([1]) }, { modelId: "openai/gpt-4o-mini", timeoutMs: 20, generate: () => new Promise(() => {}) }), null, "timeout");
  assert.equal(await ocrAttachment({ kind: "image", mediaType: "image/png", bytes: new Uint8Array([1]) }, { modelId: "groq/llama-3.1-8b-instant", generate: async () => "x" }), null, "non-vision model is never asked");
});

test("OCR text fills in when the image itself can't go to the model; the current vision turn still gets the file", () => {
  const img: ReadyAttachment = { id: "11111111-1111-4111-8111-111111111111", name: "flyer.png", kind: "image", mediaType: "image/png", bytes: 1000, pages: null, ocrStatus: "needs_vision", extractedText: `${OCR_HEADER}\nSOLD OUT · The Echo` };
  const now = planAttachmentParts([img], { current: true, canSee: true, canReadPdf: true, binaryBudget: 1e9 });
  assert.deepEqual(now.binaryIds, [img.id], "not worse: the image is still sent");
  const blind = planAttachmentParts([img], { current: true, canSee: false, canReadPdf: false, binaryBudget: 1e9 });
  assert.ok(blind.parts.some((p) => p.type === "text" && p.text.includes("SOLD OUT · The Echo")));
  assert.ok(!blind.parts.some((p) => p.type === "text" && p.text.includes("can't read images")));
  const older = planAttachmentParts([img], { current: false, canSee: true, canReadPdf: true, binaryBudget: 1e9 });
  assert.ok(older.parts.some((p) => p.type === "text" && p.text.includes("SOLD OUT")), "earlier images stay readable");
  const over = planAttachmentParts([{ ...img, bytes: 30 * MB }], { current: true, canSee: true, canReadPdf: true, binaryBudget: 20 * MB });
  assert.ok(over.parts.some((p) => p.type === "text" && p.text.includes("SOLD OUT")));
  assert.ok(over.parts.some((p) => p.type === "text" && /OCR text is included/.test(p.text)));
});

test("webhook handles storage add-ons before the stripe_events dedupe and re-reads Stripe for subscription events", async () => {
  const { readFileSync } = await import("node:fs");
  const hook = readFileSync("app/api/billing/webhook/route.ts", "utf8");
  const dedupe = hook.indexOf('.from("stripe_events")');
  assert.ok(hook.indexOf("grantStorageAddonFromCheckout(") > 0 && hook.indexOf("grantStorageAddonFromCheckout(") < dedupe);
  assert.ok(hook.indexOf("syncStorageAddonSubscription(") > 0 && hook.indexOf("syncStorageAddonSubscription(") < dedupe);
  assert.match(hook, /storage_addon_grant_failed" \}, \{ status: 500 \}/);
  assert.match(hook, /stripe\.subscriptions\.retrieve\(eventSub\.id\)/);
  const sync = readFileSync("scripts/stripe/sync-products.ts", "utf8");
  assert.match(sync, /STORAGE_ADDONS\.map/);
});

process.env.SHARED_PRIVATE_HOLD = "off"; // this suite covers the OCR path itself
import test, { mock, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";

const USER = { id: "11111111-1111-4111-8111-111111111111", email: "qa@example.test" };
const MB = 1024 * 1024, GB = 1024 * MB;
let quota = { tier: "free", usedBytes: 0, limitBytes: 5 * GB };
let stored = new Uint8Array();
let row: Record<string, unknown> = {};
let ownKeys = 0;
let ocrCalls = 0;
let ocrResult: string | null = "[Text read from this file by OCR. Check names, numbers and spellings against the original.]\nSOLD OUT";
const updates: Record<string, unknown>[] = [];
const inserts: Record<string, unknown>[] = [];
const removed: string[][] = [];
let stripeEnabled = false, syncedPrice: string | null = null;
const sessions: Record<string, unknown>[] = [];

function q(table: string) {
  const self: Record<string, unknown> = {};
  Object.assign(self, {
    select: () => self, eq: () => self, neq: () => self, gte: () => self,
    maybeSingle: async () => ({ data: table === "chat_attachments" ? row : table === "profiles" ? { stripe_customer_id: "cus_existing" } : null, error: null }),
    insert: async (r: Record<string, unknown>) => { inserts.push(r); return { error: null }; },
    update: (r: Record<string, unknown>) => { updates.push(r); return { eq: () => ({ eq: async () => ({ error: null }) }) }; },
    delete: () => ({ eq: () => ({ eq: async () => ({ error: null }) }) }),
  });
  return self;
}
const sb = {
  from: q,
  storage: { from: () => ({
    createSignedUploadUrl: async (path: string) => ({ data: { signedUrl: `https://storage.example/${path}` }, error: null }),
    remove: async (paths: string[]) => { removed.push(paths); return { error: null }; },
  }) },
};

mock.module("../lib/supabase/server.ts", { namedExports: { createServiceClient: () => sb, getRequestUser: async () => USER, isSupabaseConfigured: () => true } });
mock.module("../lib/rate-limit.ts", { namedExports: { checkEndpointRateLimit: async () => ({ allowed: true }) } });
mock.module("../lib/entitlements.ts", { namedExports: { getTier: async () => "all_access" } });
mock.module("../lib/catana/storage.ts", { namedExports: { getUserStorageQuota: async () => quota } });
mock.module("../lib/chat/attachments-server.ts", { namedExports: {
  AttachmentStoreUnavailableError: class extends Error {},
  uploadsToday: async () => 0,
  downloadAttachment: async () => stored,
} });
mock.module("../lib/byok.ts", { namedExports: { listByokKeys: async () => Array.from({ length: ownKeys }, () => ({ provider: "openai" })) } });
mock.module("../lib/chat/ocr.ts", { namedExports: {
  ocrEnabled: () => true,
  wantsOcr: (kind: string, status: string) => kind === "image" || (kind === "pdf" && status === "needs_vision"),
  ocrAttachment: async () => { ocrCalls++; return ocrResult; },
} });
mock.module("../lib/stripe.ts", { namedExports: { getStripe: () => (stripeEnabled ? { checkout: { sessions: { create: async (p: Record<string, unknown>) => { sessions.push(p); return { url: "https://checkout.stripe.com/c/pay/cs_test_mock" }; } } } } : null) } });
mock.module("../lib/stripe-prices.ts", { namedExports: { priceIdForLookupKey: async () => syncedPrice } });
mock.module("../lib/analytics/posthog-server.ts", { namedExports: { trackAndFlush: async () => {} } });

const sign = await import("../app/api/chat/attachments/route.ts");
const finalize = await import("../app/api/chat/attachments/[id]/route.ts");
const checkout = await import("../app/api/storage/checkout/route.ts");

const ID = "22222222-2222-4222-8222-222222222222";
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
const post = (url: string, body?: unknown) => new NextRequest(url, { method: "POST", ...(body ? { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } } : {}) });

beforeEach(() => {
  quota = { tier: "free", usedBytes: 0, limitBytes: 5 * GB };
  stored = PNG; ownKeys = 0; ocrCalls = 0; updates.length = 0; inserts.length = 0; removed.length = 0; sessions.length = 0;
  row = { id: ID, storage_path: `user/${USER.id}/${ID}/flyer.png`, kind: "image", media_type: "image/png", status: "pending", file_name: "flyer.png" };
  stripeEnabled = false; syncedPrice = null; delete process.env.ARTISPRENEUR_STORAGE_ADDONS_ENABLED;
});

test("upload sign: refuses a file that doesn't fit the account storage, with a clear message, before any row or URL", async () => {
  quota = { tier: "free", usedBytes: 5 * GB - 2 * MB, limitBytes: 5 * GB };
  const res = await sign.POST(post("https://x.test/api/chat/attachments", { fileName: "flyer.png", fileSize: 8 * MB, mimeType: "image/png" }));
  assert.equal(res.status, 413);
  const body = await res.json();
  assert.equal(body.code, "storage_full");
  assert.match(body.error, /won't fit/);
  assert.equal(body.upgradeUrl, "/app/files#storage");
  assert.equal(inserts.length, 0);
});

test("upload sign: a file that fits gets a pending row and a signed URL", async () => {
  const res = await sign.POST(post("https://x.test/api/chat/attachments", { fileName: "flyer.png", fileSize: 1 * MB, mimeType: "image/png" }));
  assert.equal(res.status, 200);
  assert.equal(inserts.length, 1);
  assert.equal(inserts[0].status, "pending");
});

test("finalize: an image is OCR'd once and its text saved with the file", async () => {
  const res = await finalize.POST(post(`https://x.test/api/chat/attachments/${ID}`), { params: { id: ID } });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ocr, true);
  assert.equal(ocrCalls, 1);
  const saved = updates.find((u) => u.status === "ready")!;
  assert.match(String(saved.extracted_text), /SOLD OUT/);
  assert.equal(saved.ocr_status, "needs_vision", "the current turn still gets the image itself");
});

test("finalize: artists on their own AI key are not sent to our OCR model; a failed OCR still saves the file", async () => {
  ownKeys = 1;
  let res = await finalize.POST(post(`https://x.test/api/chat/attachments/${ID}`), { params: { id: ID } });
  assert.equal(res.status, 200);
  assert.equal(ocrCalls, 0);
  ownKeys = 0; ocrResult = null; updates.length = 0;
  res = await finalize.POST(post(`https://x.test/api/chat/attachments/${ID}`), { params: { id: ID } });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).ocr, false);
  assert.equal(updates.find((u) => u.status === "ready")!.extracted_text, null);
  ocrResult = "[Text read from this file by OCR. Check names, numbers and spellings against the original.]\nSOLD OUT";
});

test("finalize: the real stored size is re-checked against storage and an over-limit file is removed", async () => {
  quota = { tier: "free", usedBytes: 5 * GB, limitBytes: 5 * GB };
  const res = await finalize.POST(post(`https://x.test/api/chat/attachments/${ID}`), { params: { id: ID } });
  assert.equal(res.status, 413);
  assert.match((await res.json()).error, /won't fit/);
  assert.equal(removed.length, 1);
  assert.equal(updates[0].status, "rejected");
});

test("storage checkout: off by default, refuses without a synced Stripe price, never inline-prices a subscription", async () => {
  let res = await checkout.POST(post("https://x.test/api/storage/checkout", { addonId: "storage-100gb" }));
  assert.equal(res.status, 503);
  process.env.ARTISPRENEUR_STORAGE_ADDONS_ENABLED = "true";
  stripeEnabled = true;
  res = await checkout.POST(post("https://x.test/api/storage/checkout", { addonId: "storage-100gb" }));
  assert.equal(res.status, 503, "no synced price yet");
  assert.equal(sessions.length, 0);
  res = await checkout.POST(post("https://x.test/api/storage/checkout", { addonId: "nope" }));
  assert.equal(res.status, 422);
});

test("storage checkout: synced price → subscription session tagged for the webhook, on the artist's Stripe customer", async () => {
  process.env.ARTISPRENEUR_STORAGE_ADDONS_ENABLED = "true";
  stripeEnabled = true; syncedPrice = "price_test_storage_100";
  const res = await checkout.POST(post("https://x.test/api/storage/checkout", { addonId: "storage-100gb" }));
  assert.equal(res.status, 200);
  const s = sessions[0] as { mode: string; line_items: { price: string }[]; metadata: Record<string, string>; subscription_data: { metadata: Record<string, string> }; customer?: string };
  assert.equal(s.mode, "subscription");
  assert.deepEqual(s.line_items, [{ price: "price_test_storage_100", quantity: 1 }]);
  assert.deepEqual(s.metadata, { user_id: USER.id, kind: "storage_addon", addon_id: "storage-100gb" });
  assert.deepEqual(s.subscription_data.metadata, s.metadata);
  assert.equal(s.customer, "cus_existing");
});

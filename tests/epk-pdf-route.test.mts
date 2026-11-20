import test, { mock } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
let signedIn = true, missing = false, fail = false, rendered = 0;
const scopes: unknown[][] = [];
const pkg = { inputs: { artistName: "Pat Dia" }, pdfPrintableHtml: "<html>designed kit</html>" };
const sb = { from(table: string) { assert.equal(table, "epk_packages"); const q = { select() { return q; }, eq(k: string, v: unknown) { scopes.push([k, v]); return q; }, async maybeSingle() { return { data: missing ? null : { package: pkg }, error: null }; } }; return q; } };
mock.module("../lib/supabase/server.ts", { namedExports: { createServiceClient: () => sb, getRequestUser: async () => signedIn ? { id: "owner" } : null, isSupabaseConfigured: () => true } });
mock.module("../lib/epk/pdf.ts", { namedExports: { EPK_PDF_VIEWS: ["general", "booking", "media", "brand"], renderEpkPdf: async (html: string, view: string) => { rendered++; assert.equal(html, pkg.pdfPrintableHtml); assert.equal(view, "general"); if (fail) throw Error("render error"); return Buffer.from("%PDF-designed"); } } });
mock.module("../lib/rate-limit.ts", { namedExports: { takeToken: async () => ({ allowed: true }) } });
const { GET } = await import("../app/api/epk/packages/[id]/pdf/route.ts");
const call = (view = "general") => GET(new NextRequest(`https://example.com/api/epk/packages/kit/pdf?view=${view}`), { params: { id: "kit" } });
test("EPK PDF requires sign in and an owned saved package", async () => {
  signedIn = false; assert.equal((await call()).status, 401); signedIn = true;
  missing = true; assert.equal((await call()).status, 404); missing = false;
  assert.equal(rendered, 0);
  assert.ok(scopes.some(([k, v]) => k === "user_id" && v === "owner"));
  assert.ok(scopes.some(([k, v]) => k === "id" && v === "kit"));
});
test("EPK PDF validates the view and returns private designed bytes, not markdown", async () => {
  assert.equal((await call("unknown")).status, 400);
  const res = await call(); assert.equal(res.status, 200);
  assert.equal(res.headers.get("Content-Type"), "application/pdf");
  assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  assert.match(res.headers.get("Content-Disposition")!, /pat-dia_epk_general\.pdf/);
  assert.equal(await res.text(), "%PDF-designed");
});
test("EPK PDF render errors fail honestly without changing the saved kit", async () => {
  fail = true; assert.equal((await call()).status, 503); fail = false;
});

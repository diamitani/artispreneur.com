import test from "node:test";
import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { prepareEpkCopyDraft, EPK_COPY_DELIVERY } from "../lib/email/epk-copy-draft";
const owner = { id: "owner-123", email: "owner@example.com", email_confirmed_at: "2026-01-01T00:00:00Z" };
function database(opts: { missing?: boolean; error?: boolean; noHtml?: boolean; artistName?: string } = {}) {
  const scopes: [string, string][] = [];
  const q = { select: () => q, eq: (key: string, val: string) => { scopes.push([key, val]); return q; }, maybeSingle: async () => ({ data: opts.missing ? null : { package: { inputs: { artistName: opts.artistName ?? "Nova", bookingEmail: "not-the-owner@example.net" }, pdfPrintableHtml: opts.noHtml ? "" : "<html>saved</html>" } }, error: opts.error ? new Error("database unavailable") : null }) };
  return { sb: { from: (name: string) => { assert.equal(name, "epk_packages"); return q; } } as unknown as SupabaseClient, scopes };
}
test("draft uses verified account recipient and owner-scoped saved kit, never booking contact", async () => {
  const { sb, scopes } = database();
  const draft = await prepareEpkCopyDraft(sb, owner, "epk-123-abc");
  assert.ok(draft);
  assert.equal(draft.delivery, "disabled");
  assert.equal(draft.to, owner.email);
  assert.equal(draft.kitUrl, "https://www.artispreneur.com/app/epk?epk=epk-123-abc");
  assert.deepEqual(scopes, [["user_id", owner.id], ["id", "epk-123-abc"]]);
  assert.match(draft.text, /Sign in with the same Artispreneur account/);
  assert.match(draft.text, /including any later edits/);
  assert.doesNotMatch(draft.text, /not-the-owner|signedUrl|token=/);
});
test("no draft for missing owner, unconfirmed email, invalid id, missing kit or database failure", async () => {
  const { sb } = database();
  for (const user of [{ ...owner, id: "" }, { ...owner, email_confirmed_at: undefined }, { ...owner, email: "x@example.com\r\nBcc: other@example.net" }]) {
    assert.equal(await prepareEpkCopyDraft(sb, user, "epk-123-abc"), null);
  }
  assert.equal(await prepareEpkCopyDraft(sb, owner, "../../other"), null);
  for (const opts of [{ missing: true }, { error: true }, { noHtml: true }]) assert.equal(await prepareEpkCopyDraft(database(opts).sb, owner, "epk-123-abc"), null);
});
test("artist text cannot inject markup; draft has no executable delivery path", async () => {
  const draft = await prepareEpkCopyDraft(database({ artistName: '<img src=x onerror="bad()">' }).sb, owner, "epk-123-abc");
  assert.ok(draft);
  assert.doesNotMatch(draft.html, /<img/);
  assert.match(draft.html, /&lt;img/);
  assert.equal(EPK_COPY_DELIVERY, "disabled");
  const source = readFileSync(new URL("../lib/email/epk-copy-draft.ts", import.meta.url), "utf8");
  assert.doesNotMatch(source, /import .*from ["'](?:resend|\.\/service)["']/);
  assert.doesNotMatch(source, /\.send\(|fetch\(|process\.env/);
});
test("wizard Next cancels the original click default and is not reused as the submit node", () => {
  const source = readFileSync(new URL("../components/epk/EpkManagerDashboard.tsx", import.meta.url), "utf8");
  assert.match(source, /key="next-step"\s+onClick=\{\(event\) => \{ event\.preventDefault\(\); setWizardStep/);
  assert.match(source, /key="generate-epk"\s+type="submit"/);
  assert.doesNotMatch(source, /outputs a standalone HTML page and a 3-page/);
});

test("new EPK intake starts with no unconfirmed genre or artist roles", () => {
 const source=readFileSync(new URL("../components/epk/EpkManagerDashboard.tsx",import.meta.url),"utf8");
 assert.match(source,/genreMain: "",/);assert.match(source,/artistType: \[\],/);assert.doesNotMatch(source,/artistType: \["Vocalist\/Singer", "Songwriter"\]/);
 const catalog=readFileSync(new URL("../components/catalog/CatalogClient.tsx",import.meta.url),"utf8");assert.match(catalog,/prev\.filter\(\(track\) => track\.id !== newTrack\.id\)/);
});

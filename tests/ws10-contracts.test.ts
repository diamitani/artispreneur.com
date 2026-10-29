import test from "node:test";
import assert from "node:assert/strict";
import {
  CONTRACT_TEMPLATE_DISCLAIMER,
  getESignTemplate,
  listESignTemplates,
  providerTemplateIdFor,
} from "../lib/contracts/templates";
import {
  DocuSealProvider,
  StubProvider,
  UnavailableProvider,
  getESignProvider,
  isESignConfigured,
  signWebhookBody,
  verifyWebhookSignature,
} from "../lib/contracts/provider";
import {
  InMemoryContractSendStore,
  createContractSend,
  handleContractWebhook,
  type SpineWriter,
} from "../lib/contracts/send-flow";
import {
  checkCatalogSplitsGate,
  checkRegistrationGate,
  totalFromShares,
} from "../lib/contracts/policy";
import { buildRegistrationPlan, EMPTY_AUDIT_ANSWERS } from "../lib/activation/audit-gate";

const SIGNERS = [
  { name: "Jordan Lee", email: "jordan@example.com", role: "Writer" },
  { name: "Sam Beats", email: "sam@example.com", role: "Co-Writer" },
  { name: "Ana Ray", email: "ana@example.com", role: "Co-Writer" },
];
const signed = (email: string) => ({ email, signed: true });
const unsigned = (email: string) => ({ email, signed: false });

/* ---------------- templates ---------------- */

test("templates: split sheet is first, then producer agreement, then work-for-hire", () => {
  const templates = listESignTemplates();
  assert.deepEqual(
    templates.map((t) => t.slug),
    ["split-sheet", "producer-agreement", "work-for-hire"],
  );
  assert.equal(templates[0].libraryId, "split-sheet");
  assert.equal(templates[0].dataSlug, "split-sheet-agreement");
  assert.equal(templates[1].libraryId, "producer-composer-agreement");
  assert.equal(templates[2].libraryId, "work-for-hire-agreement");
  assert.equal(templates[2].dataSlug, "producer-work-for-hire");
});

test("templates: every template carries the exact draft disclaimer, roles and signature fields", () => {
  for (const t of listESignTemplates()) {
    assert.equal(t.disclaimer, "This template is a starting draft, not legal advice. Have an attorney review before relying on it.");
    assert.equal(t.disclaimer, CONTRACT_TEMPLATE_DISCLAIMER);
    assert.ok(t.signerRoles.length >= 2, `${t.slug} needs two signer roles`);
    for (const role of t.signerRoles) {
      assert.ok(
        t.fields.some((f) => f.role === role && f.type === "signature" && f.required),
        `${t.slug} is missing a required signature field for ${role}`,
      );
    }
  }
  assert.equal(getESignTemplate("nope"), null);
  assert.equal(providerTemplateIdFor("split-sheet", { ESIGN_TEMPLATE_SPLIT_SHEET: "42" }), "42");
  assert.equal(providerTemplateIdFor("split-sheet", {}), null);
});

/* ---------------- provider ---------------- */

test("provider: unset env means unavailable and sends fail graceful with the honest message", async () => {
  assert.equal(isESignConfigured({}), false);
  const provider = getESignProvider({});
  assert.equal(provider.isAvailable(), false);
  await assert.rejects(() => provider.createEnvelopeFromTemplate({
    templateSlug: "split-sheet",
    providerTemplateId: "1",
    title: "Split Sheet",
    signers: SIGNERS,
  }), /not switched on yet/);

  const store = new InMemoryContractSendStore();
  const result = await createContractSend({
    store,
    provider: new UnavailableProvider(),
    userId: "user-1",
    templateSlug: "split-sheet",
    signers: SIGNERS,
  });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.unavailable, true);
    assert.match(result.message, /Contract sending is not switched on yet/);
  }
  assert.deepEqual(await store.listByUser("user-1"), []);
});

test("provider: DocuSeal client posts a submission with the env token and maps the status", async () => {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchFn = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    if (init.method === "POST") {
      return new Response(JSON.stringify([
        { submission_id: 777, email: "jordan@example.com", role: "Writer", embed_src: "https://sign.example.com/s/a" },
        { submission_id: 777, email: "sam@example.com", role: "Co-Writer", embed_src: "https://sign.example.com/s/b" },
      ]), { status: 200 });
    }
    return new Response(JSON.stringify({
      id: 777,
      status: "pending",
      submitters: [
        { email: "jordan@example.com", role: "Writer", status: "completed", completed_at: "2026-01-02T00:00:00.000Z" },
        { email: "sam@example.com", role: "Co-Writer", status: "waiting" },
      ],
    }), { status: 200 });
  }) as typeof fetch;

  const provider = new DocuSealProvider({ baseUrl: "https://sign.example.com/api", apiToken: "test-token", fetchFn });
  assert.equal(provider.isAvailable(), true);
  const created = await provider.createEnvelopeFromTemplate({
    templateSlug: "split-sheet",
    providerTemplateId: "42",
    title: "Split Sheet",
    signers: SIGNERS.slice(0, 2),
  });
  assert.equal(created.envelopeId, "777");
  assert.equal(created.stub, false);
  assert.equal(created.signingUrls.length, 2);
  const headers = calls[0].init.headers as Record<string, string>;
  assert.equal(headers["X-Auth-Token"], "test-token");
  assert.match(String(calls[0].init.body), /"template_id":42/);

  const status = await provider.getSigningStatus("777");
  assert.equal(status.status, "pending");
  assert.equal(status.signedCount, 1);
  assert.equal(status.totalCount, 2);
});

test("provider: stub is deterministic, labeled, and never pretends to be real", async () => {
  const stub = new StubProvider();
  assert.equal(stub.isStub, true);
  const created = await stub.createEnvelopeFromTemplate({
    templateSlug: "split-sheet",
    providerTemplateId: "stub-template",
    title: "Split Sheet",
    signers: SIGNERS,
  });
  assert.equal(created.envelopeId, "stub-split-sheet-1");
  assert.equal(created.stub, true);
  assert.ok(created.signingUrls.every((u) => u.url.startsWith("stub://")));
  const done = stub.simulateComplete(created.envelopeId);
  assert.equal(done.status, "signed");
  assert.equal(done.signedCount, 3);
  assert.match(done.signedPdfUrl ?? "", /^stub:\/\//);
});

/* ---------------- webhook ---------------- */

const SECRET = "test-webhook-secret";

function signedBody(payload: unknown): { raw: string; sig: string } {
  const raw = JSON.stringify(payload);
  return { raw, sig: signWebhookBody(raw, SECRET) };
}

async function seedSend(store: InMemoryContractSendStore) {
  const stub = new StubProvider();
  const result = await createContractSend({
    store,
    provider: stub,
    userId: "user-1",
    templateSlug: "split-sheet",
    signers: SIGNERS,
    trackId: "11111111-1111-4111-8111-111111111111",
    splitsTotalPercent: 100,
    newId: () => store.nextId(),
    env: {},
  });
  assert.ok(result.ok);
  if (!result.ok) throw new Error("seed failed");
  return result.send;
}

test("webhook: signature verification fails closed when the secret is unset or the signature is wrong", async () => {
  const store = new InMemoryContractSendStore();
  const send = await seedSend(store);
  const { raw, sig } = signedBody({ event_type: "submission.completed", data: { id: send.envelopeId, status: "completed" } });

  assert.equal(verifyWebhookSignature(raw, sig, SECRET), true);
  assert.equal(verifyWebhookSignature(raw, sig, undefined), false);
  assert.equal(verifyWebhookSignature(raw, null, SECRET), false);
  assert.equal(verifyWebhookSignature(raw, "0".repeat(64), SECRET), false);

  const noSecret = await handleContractWebhook({ store, rawBody: raw, signature: sig, secret: undefined });
  assert.deepEqual(noSecret, { ok: false, status: 401, message: "Webhook signature verification failed." });
  const badSig = await handleContractWebhook({ store, rawBody: raw, signature: "f".repeat(64), secret: SECRET });
  assert.equal(badSig.ok, false);

  const after = await store.getById(send.id);
  assert.equal(after?.status, "pending");
  assert.equal(after?.signedCount, 0);
});

test("webhook: completion marks the send signed, stores PDF ref and audit trail, counts 3 of 3, writes the spine", async () => {
  const store = new InMemoryContractSendStore();
  const send = await seedSend(store);
  const spineCalls: { trackId: string; userId: string }[] = [];
  const spine: SpineWriter = {
    async markTrackSplitsSigned(args) {
      spineCalls.push(args);
      return true;
    },
  };
  const payload = {
    event_type: "submission.completed",
    timestamp: "2026-01-03T00:00:00.000Z",
    data: {
      id: send.envelopeId,
      status: "completed",
      documents: [{ url: "https://sign.example.com/files/signed.pdf" }],
      submitters: SIGNERS.map((s, i) => ({
        email: s.email,
        role: s.role,
        status: "completed",
        completed_at: `2026-01-0${i + 1}T00:00:00.000Z`,
        ip_address: `10.0.0.${i + 1}`,
      })),
    },
  };
  const { raw, sig } = signedBody(payload);
  const result = await handleContractWebhook({ store, rawBody: raw, signature: sig, secret: SECRET, spine, now: "2026-01-03T01:00:00.000Z" });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.action, "signed");
  assert.equal(result.spineUpdated, true);
  assert.equal(spineCalls.length, 1);
  assert.equal(spineCalls[0].trackId, send.trackId);
  const after = await store.getById(send.id);
  assert.equal(after?.status, "signed");
  assert.equal(after?.signedCount, 3);
  assert.equal(after?.totalCount, 3);
  assert.equal(after?.signedPdfUrl, "https://sign.example.com/files/signed.pdf");
  assert.equal(after?.auditTrail.length, 3);
  assert.deepEqual(
    after?.auditTrail.map((a) => a.signerEmail),
    SIGNERS.map((s) => s.email),
  );
  assert.equal(after?.auditTrail[0].ip, "10.0.0.1");
  assert.ok(after?.signers.every((s) => s.signed && s.signedAt));
});

test("webhook: one signer signing updates the count without completing the send", async () => {
  const store = new InMemoryContractSendStore();
  const send = await seedSend(store);
  const payload = {
    event_type: "form.completed",
    data: {
      submission_id: send.envelopeId,
      email: "sam@example.com",
      status: "completed",
      completed_at: "2026-01-02T00:00:00.000Z",
      submitters: [{ email: "sam@example.com", role: "Co-Writer", status: "completed", completed_at: "2026-01-02T00:00:00.000Z" }],
    },
  };
  const { raw, sig } = signedBody(payload);
  const result = await handleContractWebhook({ store, rawBody: raw, signature: sig, secret: SECRET });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.action, "signer_signed");
  const after = await store.getById(send.id);
  assert.equal(after?.status, "pending");
  assert.equal(after?.signedCount, 1);
  assert.equal(after?.totalCount, 3);
});

/* ---------------- policy gate ---------------- */

test("policy: splits at 85 percent are blocked with the exact reason", () => {
  const gate = checkRegistrationGate({
    splitsTotalPercent: 85,
    signers: [signed("a@x.com"), signed("b@x.com"), signed("c@x.com")],
  });
  assert.equal(gate.allowed, false);
  assert.equal(gate.blocked, true);
  assert.deepEqual(gate.reasons, ["Splits total 85%, need 100%"]);
  assert.equal(totalFromShares([50, 35]), 85);
});

test("policy: 100 percent but unsigned is blocked with the signer count", () => {
  const gate = checkRegistrationGate({
    splitsTotalPercent: 100,
    signers: [signed("a@x.com"), signed("b@x.com"), unsigned("c@x.com")],
  });
  assert.equal(gate.allowed, false);
  assert.deepEqual(gate.reasons, ["2 of 3 co-writers have signed"]);
  assert.equal(gate.signerLabel, "2 of 3 signed");
});

test("policy: 100 percent and fully signed passes, including from catalog_splits rows", () => {
  const gate = checkRegistrationGate({
    splitsTotalPercent: 100,
    signers: [signed("a@x.com"), signed("b@x.com"), signed("c@x.com")],
  });
  assert.equal(gate.allowed, true);
  assert.deepEqual(gate.reasons, []);

  const fromRows = checkCatalogSplitsGate([
    { publishing_percentage: 60, signature_status: "signed", collaborator_email: "a@x.com" },
    { publishing_percentage: 40, signature_status: "signed", collaborator_email: "b@x.com" },
  ]);
  assert.equal(fromRows.allowed, true);

  const blockedRows = checkCatalogSplitsGate([
    { publishing_percentage: 50, signature_status: "signed", collaborator_email: "a@x.com" },
    { publishing_percentage: 35, signature_status: "pending_signature", collaborator_email: "b@x.com" },
  ]);
  assert.equal(blockedRows.allowed, false);
  assert.ok(blockedRows.reasons.includes("Splits total 85%, need 100%"));
  assert.ok(blockedRows.reasons.includes("1 of 2 co-writers have signed"));
});

test("policy wiring: the registration plan is blocked with its reason, and passes when splits are clean and signed", () => {
  const blocked = buildRegistrationPlan(EMPTY_AUDIT_ANSWERS, {
    splitsTotalPercent: 85,
    signers: [signed("a@x.com"), signed("b@x.com"), signed("c@x.com")],
  });
  assert.equal(blocked.blocked, true);
  assert.equal(blocked.reason, "Splits total 85%, need 100%");
  assert.deepEqual(blocked.items, []);

  const open = buildRegistrationPlan(EMPTY_AUDIT_ANSWERS, {
    splitsTotalPercent: 100,
    signers: [signed("a@x.com")],
  });
  assert.equal(open.blocked, false);
  assert.equal(open.reason, null);
});

/**
 * WS10 send flow and completion handling.
 *
 * Framework-free logic shared by the API routes and the tests: creating a
 * send through a provider, recording it through a store, and applying a
 * verified completion webhook (status, signer counts, signed PDF
 * reference, audit trail, and the spine writeback callback).
 *
 * The store is an interface on purpose: production uses the Supabase
 * store in lib/contracts/sends.ts, tests use InMemoryContractSendStore.
 * Every failure here is a returned value, never a thrown 500.
 */
import {
  ProviderUnavailableError,
  parseWebhookEvent,
  verifyWebhookSignature,
  type ESignProvider,
  type SignerInput,
  type SignerStatus,
} from "./provider";
import { CONTRACT_SENDING_UNAVAILABLE, getESignTemplate, providerTemplateIdFor } from "./templates";

export type ContractSendStatus = "pending" | "signed" | "declined" | "expired" | "failed";

export interface ContractSendRecord {
  id: string;
  userId: string;
  templateSlug: string;
  title: string;
  provider: string;
  stub: boolean;
  envelopeId: string;
  status: ContractSendStatus;
  signers: SignerStatus[];
  signedCount: number;
  totalCount: number;
  trackId: string | null;
  vaultContractId: string | null;
  /** Split total carried on split-sheet sends, used by the policy gate display. */
  splitsTotalPercent: number | null;
  signedPdfUrl: string | null;
  auditTrail: { at: string | null; signerEmail: string; ip: string | null; event: string }[];
  createdAt: string;
  signedAt: string | null;
}

export interface ContractSendStore {
  insert(rec: ContractSendRecord): Promise<boolean>;
  getByEnvelopeId(envelopeId: string): Promise<ContractSendRecord | null>;
  update(id: string, patch: Partial<ContractSendRecord>): Promise<boolean>;
  listByUser(userId: string): Promise<ContractSendRecord[]>;
}

/** Deterministic in-memory store for tests and local dev. Not production storage. */
export class InMemoryContractSendStore implements ContractSendStore {
  private rows = new Map<string, ContractSendRecord>();
  private seq = 0;

  nextId(): string {
    this.seq += 1;
    return `send-${this.seq}`;
  }

  async insert(rec: ContractSendRecord): Promise<boolean> {
    this.rows.set(rec.id, { ...rec, signers: rec.signers.map((s) => ({ ...s })) });
    return true;
  }
  async getByEnvelopeId(envelopeId: string): Promise<ContractSendRecord | null> {
    for (const r of Array.from(this.rows.values())) {
      if (r.envelopeId === envelopeId) return { ...r, signers: r.signers.map((s) => ({ ...s })) };
    }
    return null;
  }
  async getById(id: string): Promise<ContractSendRecord | null> {
    const r = this.rows.get(id);
    return r ? { ...r, signers: r.signers.map((s) => ({ ...s })) } : null;
  }
  async update(id: string, patch: Partial<ContractSendRecord>): Promise<boolean> {
    const r = this.rows.get(id);
    if (!r) return false;
    this.rows.set(id, { ...r, ...patch });
    return true;
  }
  async listByUser(userId: string): Promise<ContractSendRecord[]> {
    return Array.from(this.rows.values())
      .filter((r) => r.userId === userId)
      .map((r) => ({ ...r, signers: r.signers.map((s) => ({ ...s })) }));
  }
}

export type CreateSendResult =
  | { ok: true; send: ContractSendRecord; stored: boolean }
  | { ok: false; unavailable: true; message: string }
  | { ok: false; unavailable: false; message: string };

export async function createContractSend(args: {
  store: ContractSendStore;
  provider: ESignProvider;
  userId: string;
  templateSlug: string;
  signers: SignerInput[];
  trackId?: string | null;
  vaultContractId?: string | null;
  splitsTotalPercent?: number | null;
  env?: Record<string, string | undefined>;
  now?: string;
  newId?: () => string;
}): Promise<CreateSendResult> {
  const template = getESignTemplate(args.templateSlug);
  if (!template) return { ok: false, unavailable: false, message: `Unknown template ${args.templateSlug}.` };
  if (args.signers.length === 0) return { ok: false, unavailable: false, message: "Add at least one signer with an email address." };
  if (!args.provider.isAvailable()) {
    return { ok: false, unavailable: true, message: CONTRACT_SENDING_UNAVAILABLE };
  }

  const providerTemplateId = args.provider.isStub
    ? "stub-template"
    : providerTemplateIdFor(args.templateSlug, args.env ?? process.env) ?? "";
  if (!providerTemplateId) {
    return {
      ok: false,
      unavailable: true,
      message: `No signing template is configured for ${template.title} yet. Contract sending is not switched on for this template.`,
    };
  }

  let created;
  try {
    created = await args.provider.createEnvelopeFromTemplate({
      templateSlug: args.templateSlug,
      providerTemplateId,
      title: template.title,
      signers: args.signers,
    });
  } catch (err) {
    if (err instanceof ProviderUnavailableError) {
      return { ok: false, unavailable: true, message: err.message };
    }
    return { ok: false, unavailable: false, message: err instanceof Error ? err.message : "Sending failed." };
  }

  const send: ContractSendRecord = {
    id: args.newId ? args.newId() : `send-${created.envelopeId}`,
    userId: args.userId,
    templateSlug: args.templateSlug,
    title: template.title,
    provider: created.provider,
    stub: created.stub,
    envelopeId: created.envelopeId,
    status: "pending",
    signers: args.signers.map((s) => ({ email: s.email, role: s.role, signed: false, signedAt: null, ip: null })),
    signedCount: 0,
    totalCount: args.signers.length,
    trackId: args.trackId ?? null,
    vaultContractId: args.vaultContractId ?? null,
    splitsTotalPercent: args.splitsTotalPercent ?? null,
    signedPdfUrl: null,
    auditTrail: [],
    createdAt: args.now ?? new Date().toISOString(),
    signedAt: null,
  };
  const stored = await args.store.insert(send).catch(() => false);
  return { ok: true, send, stored };
}

/** Spine writeback: production updates catalog_splits; tests use a fake. */
export interface SpineWriter {
  markTrackSplitsSigned(args: {
    userId: string;
    trackId: string;
    signedAt: string;
  }): Promise<boolean>;
}

export type WebhookResult =
  | { ok: true; action: "signed" | "signer_signed" | "ignored"; send: ContractSendRecord | null; spineUpdated: boolean }
  | { ok: false; status: 401 | 400 | 404; message: string };

/**
 * Apply one webhook delivery. Signature verification happens first and
 * fails closed: an unset secret or a bad signature changes nothing.
 */
export async function handleContractWebhook(args: {
  store: ContractSendStore;
  rawBody: string;
  signature: string | null | undefined;
  secret: string | null | undefined;
  spine?: SpineWriter;
  now?: string;
}): Promise<WebhookResult> {
  if (!verifyWebhookSignature(args.rawBody, args.signature, args.secret)) {
    return { ok: false, status: 401, message: "Webhook signature verification failed." };
  }
  let payload: unknown;
  try {
    payload = JSON.parse(args.rawBody);
  } catch {
    return { ok: false, status: 400, message: "Webhook body was not valid JSON." };
  }
  const event = parseWebhookEvent(payload);
  if (!event) return { ok: false, status: 400, message: "Webhook carried no envelope id." };
  if (event.kind === "other") return { ok: true, action: "ignored", send: null, spineUpdated: false };

  const send = await args.store.getByEnvelopeId(event.envelopeId);
  if (!send) return { ok: false, status: 404, message: "No contract send matches this envelope." };

  const now = args.now ?? new Date().toISOString();
  const merged = new Map(send.signers.map((s) => [s.email.toLowerCase(), { ...s }]));
  for (const s of event.signers) {
    const key = s.email.toLowerCase();
    const prev = merged.get(key);
    if (prev) {
      merged.set(key, {
        ...prev,
        signed: prev.signed || s.signed,
        signedAt: prev.signedAt ?? s.signedAt,
        ip: prev.ip ?? s.ip,
      });
    } else if (s.email) {
      merged.set(key, s);
    }
  }
  if (event.kind === "signer_signed" && event.signerEmail && !event.signers.length) {
    const prev = merged.get(event.signerEmail.toLowerCase());
    if (prev) merged.set(prev.email.toLowerCase(), { ...prev, signed: true, signedAt: prev.signedAt ?? now });
  }

  let signers = Array.from(merged.values());
  const completed = event.kind === "completed";
  if (completed) {
    signers = signers.map((s) => ({ ...s, signed: true, signedAt: s.signedAt ?? now, ip: s.ip ?? event.auditTrail.find((a) => a.signerEmail === s.email)?.ip ?? null }));
  }
  const signedCount = signers.filter((s) => s.signed).length;
  const fullySigned = completed || (signers.length > 0 && signedCount === signers.length);
  const auditTrail = [...send.auditTrail, ...event.auditTrail];

  const patch: Partial<ContractSendRecord> = {
    signers,
    signedCount,
    totalCount: signers.length,
    auditTrail,
    status: fullySigned ? "signed" : send.status,
    signedPdfUrl: fullySigned ? event.signedPdfUrl ?? send.signedPdfUrl : send.signedPdfUrl,
    signedAt: fullySigned ? send.signedAt ?? now : send.signedAt,
  };
  await args.store.update(send.id, patch);
  const updated: ContractSendRecord = { ...send, ...patch };

  let spineUpdated = false;
  if (fullySigned && send.trackId && args.spine) {
    spineUpdated = await args.spine
      .markTrackSplitsSigned({ userId: send.userId, trackId: send.trackId, signedAt: patch.signedAt ?? now })
      .catch(() => false);
  }
  return { ok: true, action: fullySigned ? "signed" : "signer_signed", send: updated, spineUpdated };
}

/**
 * WS10 e-sign provider layer.
 *
 * Primary provider: DocuSeal, self-hosted (see .sprint/WS10-report.md for
 * the Documenso vs DocuSeal evaluation). DocuSeal runs as its own service
 * on a small VPS; this app only talks to it over its REST API, driven
 * entirely by env:
 *   ESIGN_BASE_URL    API base, for example https://sign.example.com/api
 *   ESIGN_API_TOKEN   DocuSeal API token (X-Auth-Token header)
 * When either is unset the provider is unavailable and every caller must
 * fail graceful with CONTRACT_SENDING_UNAVAILABLE. Nothing here ever
 * presents the stub as real signing.
 *
 * No server-only import, so unit tests can import this file directly.
 * Webhook signature verification lives here too, and fails closed.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { CONTRACT_SENDING_UNAVAILABLE } from "./templates";

export { CONTRACT_SENDING_UNAVAILABLE };

export interface SignerInput {
  name: string;
  email: string;
  role: string;
}

export interface CreateEnvelopeInput {
  templateSlug: string;
  /** Provider-side template id (from ESIGN_TEMPLATE_<SLUG> env). */
  providerTemplateId: string;
  title: string;
  signers: SignerInput[];
}

export interface CreateEnvelopeResult {
  envelopeId: string;
  status: "pending";
  /** Per-signer signing or embed links when the provider returns them. */
  signingUrls: { email: string; role: string; url: string }[];
  provider: string;
  stub: boolean;
}

export interface SignerStatus {
  email: string;
  role: string;
  signed: boolean;
  signedAt: string | null;
  ip: string | null;
}

export interface SigningStatus {
  envelopeId: string;
  status: "pending" | "signed" | "declined" | "expired" | "unknown";
  signers: SignerStatus[];
  signedCount: number;
  totalCount: number;
  signedPdfUrl: string | null;
}

export interface ESignProvider {
  readonly id: string;
  readonly isStub: boolean;
  isAvailable(): boolean;
  createEnvelopeFromTemplate(input: CreateEnvelopeInput): Promise<CreateEnvelopeResult>;
  getSigningStatus(envelopeId: string): Promise<SigningStatus>;
}

export class ProviderUnavailableError extends Error {
  readonly unavailable = true;
  constructor(message: string = CONTRACT_SENDING_UNAVAILABLE) {
    super(message);
    this.name = "ProviderUnavailableError";
  }
}

export class ESignProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ESignProviderError";
  }
}

/* ------------------------------------------------------------------ */
/* Unavailable provider: the honest default when env is unset          */
/* ------------------------------------------------------------------ */

export class UnavailableProvider implements ESignProvider {
  readonly id = "unavailable";
  readonly isStub = false;
  isAvailable(): boolean {
    return false;
  }
  async createEnvelopeFromTemplate(): Promise<CreateEnvelopeResult> {
    throw new ProviderUnavailableError();
  }
  async getSigningStatus(): Promise<SigningStatus> {
    throw new ProviderUnavailableError();
  }
}

/* ------------------------------------------------------------------ */
/* DocuSeal client (primary)                                           */
/* ------------------------------------------------------------------ */

type FetchFn = typeof fetch;

interface DocuSealSubmitter {
  email?: string;
  role?: string;
  status?: string;
  completed_at?: string | null;
  embed_src?: string;
  slug?: string;
  submission_id?: number | string;
  ip_address?: string;
}

export class DocuSealProvider implements ESignProvider {
  readonly id = "docuseal";
  readonly isStub = false;
  private baseUrl: string;
  private token: string;
  private fetchFn: FetchFn;

  constructor(opts: { baseUrl: string; apiToken: string; fetchFn?: FetchFn }) {
    this.baseUrl = opts.baseUrl.replace(/\/$/, "");
    this.token = opts.apiToken;
    this.fetchFn = opts.fetchFn ?? fetch;
  }

  isAvailable(): boolean {
    return Boolean(this.baseUrl && this.token);
  }

  private async call(path: string, init: RequestInit): Promise<unknown> {
    let res: Response;
    try {
      res = await this.fetchFn(`${this.baseUrl}${path}`, {
        ...init,
        headers: {
          "Content-Type": "application/json",
          "X-Auth-Token": this.token,
          ...(init.headers ?? {}),
        },
      });
    } catch {
      throw new ESignProviderError("The signing service could not be reached. Nothing was sent.");
    }
    if (!res.ok) {
      throw new ESignProviderError(`The signing service returned ${res.status}. Nothing was confirmed as sent.`);
    }
    return res.json().catch(() => null);
  }

  async createEnvelopeFromTemplate(input: CreateEnvelopeInput): Promise<CreateEnvelopeResult> {
    if (!this.isAvailable()) throw new ProviderUnavailableError();
    const templateId = Number(input.providerTemplateId);
    if (!Number.isFinite(templateId)) {
      throw new ProviderUnavailableError(
        `No signing template is configured for ${input.templateSlug} yet. Contract sending is not switched on for this template.`,
      );
    }
    const data = (await this.call("/submissions", {
      method: "POST",
      body: JSON.stringify({
        template_id: templateId,
        send_email: true,
        submitters: input.signers.map((s) => ({ role: s.role, email: s.email, name: s.name })),
      }),
    })) as DocuSealSubmitter[] | { id?: number | string; submitters?: DocuSealSubmitter[] } | null;

    const list: DocuSealSubmitter[] = Array.isArray(data) ? data : data?.submitters ?? [];
    const envelopeId = String(
      (Array.isArray(data) ? list[0]?.submission_id : data?.id) ?? list[0]?.submission_id ?? "",
    );
    if (!envelopeId) throw new ESignProviderError("The signing service did not return a submission id.");
    return {
      envelopeId,
      status: "pending",
      signingUrls: list
        .filter((s) => s.embed_src)
        .map((s) => ({ email: s.email ?? "", role: s.role ?? "", url: s.embed_src as string })),
      provider: this.id,
      stub: false,
    };
  }

  async getSigningStatus(envelopeId: string): Promise<SigningStatus> {
    if (!this.isAvailable()) throw new ProviderUnavailableError();
    const data = (await this.call(`/submissions/${encodeURIComponent(envelopeId)}`, { method: "GET" })) as {
      id?: number | string;
      status?: string;
      submitters?: DocuSealSubmitter[];
      documents?: { url?: string }[];
    } | null;
    const signers: SignerStatus[] = (data?.submitters ?? []).map((s) => ({
      email: s.email ?? "",
      role: s.role ?? "",
      signed: s.status === "completed",
      signedAt: s.completed_at ?? null,
      ip: s.ip_address ?? null,
    }));
    const allSigned = signers.length > 0 && signers.every((s) => s.signed);
    return {
      envelopeId,
      status: allSigned || data?.status === "completed" ? "signed" : data?.status === "declined" ? "declined" : data?.status === "expired" ? "expired" : signers.length ? "pending" : "unknown",
      signers,
      signedCount: signers.filter((s) => s.signed).length,
      totalCount: signers.length,
      signedPdfUrl: data?.documents?.[0]?.url ?? null,
    };
  }
}

/* ------------------------------------------------------------------ */
/* Stub provider: deterministic, for tests and local dev only          */
/* ------------------------------------------------------------------ */

/**
 * STUB ONLY. Creates fake envelope ids and never sends email, never
 * contacts a signing service, and never produces a legally signed PDF.
 * It exists so flows and tests can run before the real service is hosted.
 * Any surface that uses it must label the result as a stub.
 */
export class StubProvider implements ESignProvider {
  readonly id = "stub";
  readonly isStub = true;
  private seq = 0;
  private envelopes = new Map<string, SigningStatus>();

  isAvailable(): boolean {
    return true;
  }

  async createEnvelopeFromTemplate(input: CreateEnvelopeInput): Promise<CreateEnvelopeResult> {
    this.seq += 1;
    const envelopeId = `stub-${input.templateSlug}-${this.seq}`;
    const signers: SignerStatus[] = input.signers.map((s) => ({
      email: s.email,
      role: s.role,
      signed: false,
      signedAt: null,
      ip: null,
    }));
    this.envelopes.set(envelopeId, {
      envelopeId,
      status: "pending",
      signers,
      signedCount: 0,
      totalCount: signers.length,
      signedPdfUrl: null,
    });
    return {
      envelopeId,
      status: "pending",
      signingUrls: input.signers.map((s) => ({
        email: s.email,
        role: s.role,
        url: `stub://sign/${envelopeId}/${encodeURIComponent(s.email)}`,
      })),
      provider: this.id,
      stub: true,
    };
  }

  async getSigningStatus(envelopeId: string): Promise<SigningStatus> {
    const s = this.envelopes.get(envelopeId);
    if (!s) throw new ESignProviderError(`Unknown stub envelope ${envelopeId}`);
    return { ...s, signers: s.signers.map((x) => ({ ...x })) };
  }

  /** Test and dev helper: mark every signer signed. Stub data only. */
  simulateComplete(envelopeId: string, at = "2026-01-01T00:00:00.000Z"): SigningStatus {
    const s = this.envelopes.get(envelopeId);
    if (!s) throw new ESignProviderError(`Unknown stub envelope ${envelopeId}`);
    const signers = s.signers.map((x) => ({ ...x, signed: true, signedAt: at, ip: x.ip ?? "127.0.0.1" }));
    const done: SigningStatus = {
      ...s,
      status: "signed",
      signers,
      signedCount: signers.length,
      signedPdfUrl: `stub://signed/${envelopeId}.pdf`,
    };
    this.envelopes.set(envelopeId, done);
    return { ...done, signers: done.signers.map((x) => ({ ...x })) };
  }
}

/* ------------------------------------------------------------------ */
/* Factory                                                             */
/* ------------------------------------------------------------------ */

export function getESignProvider(
  env: Record<string, string | undefined> = process.env,
  opts: { fetchFn?: FetchFn } = {},
): ESignProvider {
  const baseUrl = env.ESIGN_BASE_URL?.trim();
  const apiToken = env.ESIGN_API_TOKEN?.trim();
  if (!baseUrl || !apiToken) return new UnavailableProvider();
  return new DocuSealProvider({ baseUrl, apiToken, fetchFn: opts.fetchFn });
}

export function isESignConfigured(env: Record<string, string | undefined> = process.env): boolean {
  return Boolean(env.ESIGN_BASE_URL?.trim() && env.ESIGN_API_TOKEN?.trim());
}

/* ------------------------------------------------------------------ */
/* Webhook verification and payload parsing                            */
/* ------------------------------------------------------------------ */

/**
 * Verify an HMAC-SHA256 hex signature over the raw body.
 * Fails closed: no secret, no signature, or any mismatch returns false.
 * Accepts a bare hex digest or a "sha256=<hex>" prefixed value.
 */
export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null | undefined,
  secret: string | null | undefined,
): boolean {
  if (!secret || !signatureHeader) return false;
  const given = signatureHeader.trim().replace(/^sha256=/i, "");
  if (!/^[0-9a-f]{64}$/i.test(given)) return false;
  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  try {
    return timingSafeEqual(Buffer.from(given.toLowerCase(), "utf8"), Buffer.from(expected, "utf8"));
  } catch {
    return false;
  }
}

export function signWebhookBody(rawBody: string, secret: string): string {
  return createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
}

export interface NormalizedWebhookEvent {
  kind: "completed" | "signer_signed" | "other";
  envelopeId: string;
  eventType: string;
  signerEmail: string | null;
  signedPdfUrl: string | null;
  signers: SignerStatus[];
  auditTrail: { at: string | null; signerEmail: string; ip: string | null; event: string }[];
}

function toSigner(s: Record<string, unknown>): SignerStatus {
  const signed = s.status === "completed" || s.status === "signed" || Boolean(s.completed_at);
  return {
    email: typeof s.email === "string" ? s.email : "",
    role: typeof s.role === "string" ? s.role : "",
    signed,
    signedAt: typeof s.completed_at === "string" ? s.completed_at : typeof s.signed_at === "string" ? s.signed_at : null,
    ip: typeof s.ip_address === "string" ? s.ip_address : typeof s.ip === "string" ? s.ip : null,
  };
}

/**
 * Normalize DocuSeal-style webhook payloads (and a plain generic shape
 * used by the stub in tests) into one event. Returns null when there is
 * no envelope id to act on.
 */
export function parseWebhookEvent(payload: unknown): NormalizedWebhookEvent | null {
  if (!payload || typeof payload !== "object") return null;
  const p = payload as Record<string, unknown>;
  const eventType = typeof p.event_type === "string" ? p.event_type : typeof p.type === "string" ? p.type : "";
  const data = (p.data && typeof p.data === "object" ? p.data : p) as Record<string, unknown>;

  const rawSubmitters = Array.isArray(data.submitters) ? (data.submitters as Record<string, unknown>[]) : [];
  const signers = rawSubmitters.map(toSigner);
  if (signers.length === 0 && typeof data.email === "string") signers.push(toSigner(data));

  const envelopeId = String(data.submission_id ?? data.envelope_id ?? data.envelopeId ?? data.id ?? "");
  if (!envelopeId) return null;

  const docs = Array.isArray(data.documents) ? (data.documents as Record<string, unknown>[]) : [];
  const signedPdfUrl =
    (typeof docs[0]?.url === "string" ? (docs[0].url as string) : null) ??
    (typeof data.signed_pdf_url === "string" ? data.signed_pdf_url : null) ??
    (typeof data.signedPdfUrl === "string" ? data.signedPdfUrl : null);

  const isSignerSigned = eventType === "form.completed" || eventType === "signer_signed";
  const isSubmissionCompleted =
    !isSignerSigned &&
    (eventType === "submission.completed" || data.status === "completed" || eventType === "completed");
  const kind: NormalizedWebhookEvent["kind"] = isSubmissionCompleted ? "completed" : isSignerSigned ? "signer_signed" : "other";

  const at = typeof p.timestamp === "string" ? p.timestamp : typeof data.completed_at === "string" ? data.completed_at : null;
  const auditTrail = signers
    .filter((s) => s.signed)
    .map((s) => ({ at: s.signedAt ?? at, signerEmail: s.email, ip: s.ip, event: eventType || "signed" }));

  return {
    kind,
    envelopeId,
    eventType,
    signerEmail: typeof data.email === "string" ? data.email : null,
    signedPdfUrl,
    signers,
    auditTrail,
  };
}

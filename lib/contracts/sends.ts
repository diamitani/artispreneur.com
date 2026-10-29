/**
 * WS10 contract sends: server data access (service role only).
 *
 * Storage is migration 035's contract_sends table. Like the royalty check
 * and events surfaces, every function fails graceful when Supabase is not
 * configured or the migration has not been applied yet: reads return an
 * empty, not-ready result and writes return false, never a throw.
 *
 * On completion the signed PDF reference and audit trail land on the
 * contract_sends row, the linked Vault contract (artist_contracts) is
 * marked signed, and the catalog spine is written back: catalog_splits
 * rows for the track move to signature_status "signed" with signed_at set.
 * That is the spine field that exists today (migration 009); per-signer
 * detail lives on the contract_sends row.
 */
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type { ContractSendRecord, ContractSendStore, SpineWriter } from "./send-flow";

function db(): SupabaseClient | null {
  return isSupabaseConfigured() ? createServiceClient() : null;
}

interface Row {
  id: string;
  user_id: string;
  template_slug: string;
  title: string;
  provider: string;
  stub: boolean;
  envelope_id: string;
  status: ContractSendRecord["status"];
  signers: ContractSendRecord["signers"] | null;
  signed_count: number;
  total_count: number;
  track_id: string | null;
  vault_contract_id: string | null;
  splits_total_percent: number | string | null;
  signed_pdf_url: string | null;
  audit_trail: ContractSendRecord["auditTrail"] | null;
  created_at: string;
  signed_at: string | null;
}

function toRecord(r: Row): ContractSendRecord {
  return {
    id: r.id,
    userId: r.user_id,
    templateSlug: r.template_slug,
    title: r.title,
    provider: r.provider,
    stub: Boolean(r.stub),
    envelopeId: r.envelope_id,
    status: r.status,
    signers: Array.isArray(r.signers) ? r.signers : [],
    signedCount: r.signed_count ?? 0,
    totalCount: r.total_count ?? 0,
    trackId: r.track_id,
    vaultContractId: r.vault_contract_id,
    splitsTotalPercent: r.splits_total_percent === null ? null : Number(r.splits_total_percent),
    signedPdfUrl: r.signed_pdf_url,
    auditTrail: Array.isArray(r.audit_trail) ? r.audit_trail : [],
    createdAt: r.created_at,
    signedAt: r.signed_at,
  };
}

function toRow(rec: ContractSendRecord): Record<string, unknown> {
  return {
    id: rec.id,
    user_id: rec.userId,
    template_slug: rec.templateSlug,
    title: rec.title,
    provider: rec.provider,
    stub: rec.stub,
    envelope_id: rec.envelopeId,
    status: rec.status,
    signers: rec.signers,
    signed_count: rec.signedCount,
    total_count: rec.totalCount,
    track_id: rec.trackId,
    vault_contract_id: rec.vaultContractId,
    splits_total_percent: rec.splitsTotalPercent,
    signed_pdf_url: rec.signedPdfUrl,
    audit_trail: rec.auditTrail,
    signed_at: rec.signedAt,
  };
}

/** Supabase-backed store. All methods fail soft when the table is absent. */
export class SupabaseContractSendStore implements ContractSendStore {
  constructor(private sb: SupabaseClient) {}

  async insert(rec: ContractSendRecord): Promise<boolean> {
    try {
      const { error } = await this.sb.from("contract_sends").insert(toRow(rec));
      if (error) console.info("[contracts/send] insert skipped:", error.message);
      return !error;
    } catch {
      return false;
    }
  }

  async getByEnvelopeId(envelopeId: string): Promise<ContractSendRecord | null> {
    try {
      const { data, error } = await this.sb
        .from("contract_sends")
        .select("*")
        .eq("envelope_id", envelopeId)
        .maybeSingle();
      if (error || !data) return null;
      return toRecord(data as Row);
    } catch {
      return null;
    }
  }

  async update(id: string, patch: Partial<ContractSendRecord>): Promise<boolean> {
    try {
      const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (patch.status !== undefined) row.status = patch.status;
      if (patch.signers !== undefined) row.signers = patch.signers;
      if (patch.signedCount !== undefined) row.signed_count = patch.signedCount;
      if (patch.totalCount !== undefined) row.total_count = patch.totalCount;
      if (patch.signedPdfUrl !== undefined) row.signed_pdf_url = patch.signedPdfUrl;
      if (patch.auditTrail !== undefined) row.audit_trail = patch.auditTrail;
      if (patch.signedAt !== undefined) row.signed_at = patch.signedAt;
      const { error } = await this.sb.from("contract_sends").update(row).eq("id", id);
      return !error;
    } catch {
      return false;
    }
  }

  async listByUser(userId: string): Promise<ContractSendRecord[]> {
    try {
      const { data, error } = await this.sb
        .from("contract_sends")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) return [];
      return ((data ?? []) as Row[]).map(toRecord);
    } catch {
      return [];
    }
  }
}

export async function listContractSends(
  userId: string,
): Promise<{ sends: ContractSendRecord[]; ready: boolean }> {
  const sb = db();
  if (!sb) return { sends: [], ready: false };
  try {
    const store = new SupabaseContractSendStore(sb);
    const { error } = await sb.from("contract_sends").select("id").limit(1);
    if (error) return { sends: [], ready: false };
    return { sends: await store.listByUser(userId), ready: true };
  } catch {
    return { sends: [], ready: false };
  }
}

/** Spine writeback against catalog_splits (migration 009 fields). */
export function supabaseSpineWriter(sb: SupabaseClient): SpineWriter {
  return {
    async markTrackSplitsSigned({ userId, trackId, signedAt }) {
      try {
        const { error } = await sb
          .from("catalog_splits")
          .update({ signature_status: "signed", signed_at: signedAt })
          .eq("track_id", trackId)
          .eq("user_id", userId);
        return !error;
      } catch {
        return false;
      }
    },
  };
}

/**
 * Vault writeback on completion: mark the linked artist_contracts row
 * signed and log a status_changed event. Best effort by design: the
 * contract_sends row is the system of record for the e-sign audit trail,
 * and a vault hiccup must not fail the webhook.
 */
export async function markVaultContractSigned(
  sb: SupabaseClient,
  send: ContractSendRecord,
): Promise<void> {
  if (!send.vaultContractId) return;
  try {
    const { data } = await sb
      .from("artist_contracts")
      .select("inputs")
      .eq("user_id", send.userId)
      .eq("id", send.vaultContractId)
      .maybeSingle();
    const inputs = {
      ...((data?.inputs as Record<string, unknown>) ?? {}),
      esign: {
        provider: send.provider,
        envelopeId: send.envelopeId,
        signedPdfUrl: send.signedPdfUrl,
        signedCount: send.signedCount,
        totalCount: send.totalCount,
        auditTrail: send.auditTrail,
      },
    };
    await sb
      .from("artist_contracts")
      .update({
        status: "signed",
        signed_at: send.signedAt,
        inputs,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", send.userId)
      .eq("id", send.vaultContractId);
    await sb.from("artist_contract_events").insert({
      contract_id: send.vaultContractId,
      user_id: send.userId,
      action: "status_changed",
      detail: `Signed by email signing, ${send.signedCount} of ${send.totalCount} signers`.slice(0, 300),
    });
  } catch {
    /* best effort, see header */
  }
}

export function supabaseContractSendStore(): SupabaseContractSendStore | null {
  const sb = db();
  return sb ? new SupabaseContractSendStore(sb) : null;
}

export function serviceClientOrNull(): SupabaseClient | null {
  return db();
}

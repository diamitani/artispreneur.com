/**
 * Sensitive token store. Plaintext goes in once (secure form route) and comes
 * out only inside the runner at fill time. Everything else holds a token.
 *
 * Production: SupabaseVaultStore — app-layer AES-GCM envelope (crypto.ts)
 * stored in Supabase Vault through SECURITY DEFINER RPCs that only the
 * service role may execute (migration 046). Tests: MemorySensitiveStore.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { newSensitiveToken, openSecret, sealSecret } from "./crypto";
import type { TaxIdKind } from "./tax-id";

export type SensitiveKind = TaxIdKind;

export interface SensitiveTokenMeta {
  token: string;
  kind: SensitiveKind;
  last4: string;
  label: string | null;
  createdAt: string;
  lastUsedAt: string | null;
}

export interface SensitiveStore {
  put(userId: string, kind: SensitiveKind, plaintext: string, last4: string, label?: string): Promise<SensitiveTokenMeta>;
  /** Server-only. Called by the runner at fill time; every call is audited. */
  resolve(userId: string, token: string, purpose: string): Promise<string | null>;
  list(userId: string): Promise<SensitiveTokenMeta[]>;
  remove(userId: string, token: string): Promise<boolean>;
}

function assertServer(): void {
  if (typeof window !== "undefined") throw new Error("sensitive store is server-only");
}

export class SupabaseVaultStore implements SensitiveStore {
  constructor(private readonly sb: SupabaseClient) {
    assertServer();
  }

  async put(userId: string, kind: SensitiveKind, plaintext: string, last4: string, label?: string): Promise<SensitiveTokenMeta> {
    const token = newSensitiveToken();
    const envelope = sealSecret(plaintext, { userId, token, kind });
    const { data, error } = await this.sb.rpc("secure_put_secret", {
      p_user_id: userId,
      p_token: token,
      p_kind: kind,
      p_last4: last4,
      p_label: label ?? null,
      p_ciphertext: envelope,
    });
    if (error) throw new Error("secure_store_unavailable");
    const row = Array.isArray(data) ? data[0] : data;
    return { token, kind, last4, label: label ?? null, createdAt: row?.created_at ?? new Date().toISOString(), lastUsedAt: null };
  }

  async resolve(userId: string, token: string, purpose: string): Promise<string | null> {
    assertServer();
    const { data, error } = await this.sb.rpc("secure_resolve_secret", { p_user_id: userId, p_token: token, p_purpose: purpose.slice(0, 120) });
    if (error || !data) return null;
    const row = Array.isArray(data) ? data[0] : data;
    if (!row?.ciphertext || !row?.kind) return null;
    return openSecret(String(row.ciphertext), { userId, token, kind: String(row.kind) });
  }

  async list(userId: string): Promise<SensitiveTokenMeta[]> {
    const { data, error } = await this.sb
      .from("sensitive_tokens")
      .select("token,kind,last4,label,created_at,last_used_at")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });
    if (error || !data) return [];
    return data.map((r) => ({ token: r.token, kind: r.kind, last4: r.last4, label: r.label, createdAt: r.created_at, lastUsedAt: r.last_used_at }));
  }

  async remove(userId: string, token: string): Promise<boolean> {
    const { data, error } = await this.sb.rpc("secure_delete_secret", { p_user_id: userId, p_token: token });
    return !error && Boolean(data);
  }
}

/** In-memory store for tests and local dev. Still encrypts with the app key. */
export class MemorySensitiveStore implements SensitiveStore {
  private rows = new Map<string, { userId: string; kind: SensitiveKind; envelope: string; meta: SensitiveTokenMeta }>();
  readonly accessLog: { userId: string; token: string; purpose: string }[] = [];

  async put(userId: string, kind: SensitiveKind, plaintext: string, last4: string, label?: string): Promise<SensitiveTokenMeta> {
    const token = newSensitiveToken();
    const meta: SensitiveTokenMeta = { token, kind, last4, label: label ?? null, createdAt: new Date().toISOString(), lastUsedAt: null };
    this.rows.set(token, { userId, kind, envelope: sealSecret(plaintext, { userId, token, kind }), meta });
    return meta;
  }

  async resolve(userId: string, token: string, purpose: string): Promise<string | null> {
    const row = this.rows.get(token);
    if (!row || row.userId !== userId) return null;
    this.accessLog.push({ userId, token, purpose });
    row.meta.lastUsedAt = new Date().toISOString();
    return openSecret(row.envelope, { userId, token, kind: row.kind });
  }

  async list(userId: string): Promise<SensitiveTokenMeta[]> {
    return Array.from(this.rows.values()).filter((r) => r.userId === userId).map((r) => r.meta);
  }

  async remove(userId: string, token: string): Promise<boolean> {
    const row = this.rows.get(token);
    if (!row || row.userId !== userId) return false;
    return this.rows.delete(token);
  }

  /** Test helper: the raw envelope, to prove no plaintext is stored. */
  rawEnvelope(token: string): string | undefined {
    return this.rows.get(token)?.envelope;
  }
}

/** Audit sinks: Supabase (royalty_audit_log, append-only) and memory (tests). Details are redacted again on write. */
import type { SupabaseClient } from "@supabase/supabase-js";
import { redactValue } from "../../secure/redact";
import type { AuditEvent, AuditSink } from "./types";

export class SupabaseAuditSink implements AuditSink {
  constructor(private readonly sb: SupabaseClient) {}
  async record(e: AuditEvent): Promise<void> {
    await this.sb.from("royalty_audit_log").insert({
      run_id: e.runId,
      user_id: e.userId,
      event: e.event,
      detail: redactValue(e.detail ?? {}),
    });
  }
}

export class MemoryAuditSink implements AuditSink {
  readonly events: AuditEvent[] = [];
  async record(e: AuditEvent): Promise<void> {
    this.events.push({ ...e, detail: redactValue(e.detail ?? {}) });
  }
}

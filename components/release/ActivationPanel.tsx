"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle, Circle } from "@phosphor-icons/react";
import { ReleaseCountdown } from "@/components/release/ReleaseCountdown";
import { RoyaltyAuditGate } from "@/components/royalty/RoyaltyAuditGate";
import { isAuditComplete, type AuditAnswers } from "@/lib/activation/audit-gate";
import type { ReleaseInfo } from "@/lib/activation/release";
import { emitActivationEvent, emitActivationEventOncePerDay } from "@/lib/activation/events";
import type { Tier } from "@/lib/tiers";

/**
 * Activation wiring (WS3): release date + first deliverable + audit preview
 * as three extra steps alongside the existing foundation checklist on Home
 * (the /app/overview route redirects here). When all three land, one
 * "activation" event fires (once per browser, localStorage flag) so D6 is
 * measurable the moment migration 032 is applied in production.
 *
 * Also emits "cap_hit" (once per day) when the free message counter reaches
 * zero. Measurement only: this panel never paywalls chat.
 */

const ACTIVATION_SENT_KEY = "ap-activation-sent";

export function ActivationPanel({
  tier,
  artistName = "",
  hasDeliverable,
}: {
  tier: Tier;
  artistName?: string;
  /** Server truth: at least one track or saved output exists. */
  hasDeliverable: boolean;
}) {
  const [release, setRelease] = useState<ReleaseInfo | null>(null);
  const [audit, setAudit] = useState<AuditAnswers | null>(null);
  const sentRef = useRef(false);

  // cap_hit measurement: free counter at zero, once per day.
  useEffect(() => {
    void fetch("/api/chat/usage", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((u: { limited?: boolean; used?: number; limit?: number; remaining?: number } | null) => {
        if (!u?.limited || typeof u.limit !== "number") return;
        const remaining = typeof u.remaining === "number" ? u.remaining : u.limit - (u.used ?? 0);
        if (remaining <= 0) {
          emitActivationEventOncePerDay("cap_hit", { limit: u.limit, source: "home" });
        }
      })
      .catch(() => {});
  }, []);

  const auditDone = audit ? isAuditComplete(audit) : false;
  const steps = [
    {
      id: "release",
      label: "Set a release date",
      why: "The countdown drives your checklist and your pitch deadline.",
      done: release !== null,
      href: null as string | null,
    },
    {
      id: "deliverable",
      label: "Add your first song or saved output",
      why: "Your catalogue is the first real deliverable everything else builds on.",
      done: hasDeliverable,
      href: "/app/catalog/upload",
    },
    {
      id: "audit",
      label: "Preview your Royalty Health Check",
      why: "Five answers show where your PRO, MLC and SoundExchange registrations stand.",
      done: auditDone,
      href: null as string | null,
    },
  ];
  const doneCount = steps.filter((s) => s.done).length;

  useEffect(() => {
    if (doneCount !== steps.length || sentRef.current) return;
    try {
      if (localStorage.getItem(ACTIVATION_SENT_KEY)) return;
      localStorage.setItem(ACTIVATION_SENT_KEY, new Date().toISOString().slice(0, 10));
    } catch {
      /* fall through: emit anyway this once */
    }
    sentRef.current = true;
    emitActivationEvent("activation", { steps: steps.length, source: "home" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doneCount]);

  return (
    <div className="space-y-6">
      <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap" aria-label="Activation steps">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-ink">Get release ready and get paid</h2>
          <span className="text-xs font-semibold text-ink-soft">
            {doneCount} of {steps.length} activation steps done
          </span>
        </div>
        <ul className="mt-3 space-y-2.5">
          {steps.map((s) => (
            <li key={s.id} className="flex items-start gap-3 text-sm">
              {s.done ? (
                <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" weight="fill" aria-label="Done" />
              ) : (
                <Circle className="mt-0.5 h-5 w-5 shrink-0 text-ink-faint" aria-label="Not done yet" />
              )}
              <span className="flex-1">
                <span className={s.done ? "font-semibold text-ink" : "font-semibold text-ink-soft"}>{s.label}</span>
                <span className="block text-xs text-ink-faint">{s.why}</span>
              </span>
              {!s.done && s.href && (
                <Link href={s.href} className="shrink-0 text-sm font-semibold text-brand hover:underline">
                  Start
                </Link>
              )}
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <ReleaseCountdown onChange={setRelease} />
        <RoyaltyAuditGate tier={tier} artistName={artistName} onAnswersChange={setAudit} />
      </div>
    </div>
  );
}

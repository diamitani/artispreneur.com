"use client";

import { useState } from "react";
import { X } from "@phosphor-icons/react";
import {
  confidenceBucket,
  INTENT_BY_ID,
  type PalPlan,
} from "@/lib/intent-router";

/**
 * WS7 plan card: renders a PAL plan inside chat. Read-only and draft
 * steps are marked ready to run, consequential steps wait for an
 * explicit tap, and dismissing is always one click. Events go through
 * the existing /api/events client path with PII-free meta only.
 *
 * Chat wiring (one spot): in the chat surface, on each user message
 * POST the text to /api/intent; when the response kind is "plan" or
 * "clarification", render this card under the message. See WS7 report.
 */

const ANON_KEY = "ap-anon-id";

function anonId(): string {
  try {
    let id = localStorage.getItem(ANON_KEY);
    if (!id) {
      id = Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem(ANON_KEY, id);
    }
    return id;
  } catch {
    return "unknown";
  }
}

function emit(type: string, meta: Record<string, string | number | boolean> = {}) {
  try {
    void fetch("/api/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type, page: window.location.pathname, anonId: anonId(), meta }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* analytics never breaks the page */
  }
}

export function IntentHelperText() {
  return (
    <p className="text-sm text-ink-soft">
      Try: my song drops in 3 weeks, what am I missing? Or: am I registered everywhere for royalties?
    </p>
  );
}

export default function PlanCard({
  plan,
  onConfirmStep,
  onDismiss,
}: {
  plan: PalPlan;
  onConfirmStep?: (skillSlug: string) => void;
  onDismiss?: () => void;
}) {
  const [dismissed, setDismissed] = useState(false);
  const [confirmed, setConfirmed] = useState<Set<string>>(new Set());
  if (dismissed) return null;

  const close = () => {
    for (const s of plan.steps) emit("skill_dismissed", { skill: s.skillSlug, bucket: confidenceBucket(s.confidence) });
    setDismissed(true);
    onDismiss?.();
  };

  if (plan.needsClarification) {
    return (
      <div className="relative rounded-ap border border-line bg-card p-4 shadow-ap" role="complementary" aria-label="Artie wants to check">
        <button type="button" onClick={close} className="absolute right-2 top-2 rounded p-1 text-ink-faint hover:text-ink" aria-label="Dismiss">
          <X className="h-4 w-4" />
        </button>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand">Artie, your assistant</p>
        <p className="mt-1 text-sm leading-relaxed text-ink">{plan.needsClarification.question}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {plan.needsClarification.choices.map((c) => (
            <span key={c} className="rounded-ap border border-line px-3 py-1.5 text-sm font-semibold text-ink">
              {c}
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="relative rounded-ap border border-line bg-card p-4 shadow-ap" role="complementary" aria-label="Artie plan">
      <button type="button" onClick={close} className="absolute right-2 top-2 rounded p-1 text-ink-faint hover:text-ink" aria-label="Dismiss">
        <X className="h-4 w-4" />
      </button>
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand">Here is what I am doing</p>
      <ol className="mt-2 space-y-3">
        {plan.steps.map((step) => {
          const def = INTENT_BY_ID[step.intentId];
          const isConfirmed = confirmed.has(step.skillSlug);
          return (
            <li key={step.skillSlug} className="text-sm">
              <p className="font-semibold text-ink">{def?.name ?? step.skillSlug}</p>
              {def ? <p className="text-ink-soft">{def.description}</p> : null}
              {Object.keys(step.extractedInputs).length > 0 && (
                <p className="mt-0.5 text-ink-soft">
                  Found: {Object.entries(step.extractedInputs).map(([k, v]) => `${k}: ${v}`).join(", ")}
                </p>
              )}
              {step.missingInputs.length > 0 && (
                <p className="mt-0.5 text-ink-soft">Still need: {step.missingInputs.join(", ")}</p>
              )}
              {step.consequential && !isConfirmed && (
                <button
                  type="button"
                  className="mt-2 rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
                  onClick={() => {
                    emit("skill_confirmed", { skill: step.skillSlug, bucket: confidenceBucket(step.confidence) });
                    setConfirmed((prev) => new Set(prev).add(step.skillSlug));
                    onConfirmStep?.(step.skillSlug);
                  }}
                >
                  Yes, go ahead
                </button>
              )}
              {step.consequential && isConfirmed && <p className="mt-1 font-semibold text-ink">Confirmed. This one runs next.</p>}
              {!step.consequential && <p className="mt-1 font-semibold text-ink">Ready to run now.</p>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

"use client";

import { useState } from "react";

export interface SectionOption {
  id: string;
  name: string;
}

/**
 * "Section" dropdown. `onMove` does the saving (each page owns its own API);
 * it returns an error message to show, or null on success. The select reverts
 * if the move fails.
 */
export default function MoveToSection({
  value,
  sections,
  onMove,
  label = "Section",
  compact = false,
}: {
  value: string | null;
  sections: SectionOption[];
  onMove: (folderId: string | null) => Promise<string | null>;
  label?: string;
  compact?: boolean;
}) {
  const [current, setCurrent] = useState<string | null>(value);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function change(next: string | null) {
    const previous = current;
    setCurrent(next);
    setBusy(true);
    setError("");
    const failure = await onMove(next);
    setBusy(false);
    if (failure) {
      setCurrent(previous);
      setError(failure);
    }
  }

  return (
    <div>
      <label className={compact ? "flex items-center gap-2 text-xs font-semibold text-ink-soft" : "block"}>
        <span className={compact ? "sr-only" : "text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint"}>{label}</span>
        <select
          value={current ?? ""}
          onChange={(e) => change(e.target.value || null)}
          disabled={busy}
          className={compact ? "ap-input h-8 max-w-[11rem] py-0 text-xs" : "ap-input mt-1.5 w-full"}
        >
          <option value="">Unfiled</option>
          {sections.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      {error && (
        <p role="alert" className="mt-1 text-xs text-brand-deep">
          {error}
        </p>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import { CheckCircle } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { IDENTITY_LABELS, type BusinessIdentity, type IdentityField } from "@/lib/contracts/prefill";

const HINTS: Partial<Record<IdentityField, string>> = {
  legalName: "As it appears on your ID. Contracts are signed with this.",
  entityName: "Leave blank if you sign as an individual.",
  entityType: "e.g. LLC, S-Corp, sole proprietor",
  state: "Also the default governing law for new contracts.",
  ipi: "Find it in your PRO account. Needed on detailed split sheets.",
};

/** Field groups, in the order an artist thinks about them. */
export const IDENTITY_GROUPS: { title: string; fields: IdentityField[] }[] = [
  { title: "You", fields: ["legalName", "stageName", "email", "phone"] },
  { title: "Your business", fields: ["entityName", "entityType"] },
  { title: "Address", fields: ["address", "city", "state", "country"] },
  { title: "Royalties", fields: ["proAffiliation", "ipi", "publisherName"] },
];

export function IdentityFields({
  value,
  onChange,
  idPrefix = "id",
}: {
  value: BusinessIdentity;
  onChange: (next: BusinessIdentity) => void;
  idPrefix?: string;
}) {
  return (
    <div className="space-y-6">
      {IDENTITY_GROUPS.map((g) => (
        <fieldset key={g.title}>
          <legend className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">{g.title}</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            {g.fields.map((f) => (
              <label key={f} htmlFor={`${idPrefix}-${f}`} className="block">
                <span className="text-sm font-semibold text-ink">{IDENTITY_LABELS[f]}</span>
                <input
                  id={`${idPrefix}-${f}`}
                  value={value[f]}
                  onChange={(e) => onChange({ ...value, [f]: e.target.value })}
                  maxLength={200}
                  autoComplete={f === "email" ? "email" : f === "phone" ? "tel" : f === "address" ? "street-address" : "off"}
                  type={f === "email" ? "email" : f === "phone" ? "tel" : "text"}
                  className="ap-input mt-1.5 w-full"
                />
                {HINTS[f] && <span className="mt-1 block text-xs text-ink-faint">{HINTS[f]}</span>}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

export default function IdentityForm({ initial }: { initial: BusinessIdentity }) {
  const [value, setValue] = useState(initial);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setState("saving");
    setError("");
    const res = await fetch("/api/vault/identity", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(value),
    }).catch(() => null);
    if (!res?.ok) {
      const body = (await res?.json().catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? "Couldn't save. Check your connection and try again.");
      setState("error");
      return;
    }
    setState("saved");
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <IdentityFields value={value} onChange={(v) => { setValue(v); setState("idle"); }} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={state === "saving"}>
          {state === "saving" ? "Saving…" : "Save business details"}
        </Button>
        {state === "saved" && (
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-success" role="status">
            <CheckCircle className="h-4 w-4" weight="fill" /> Saved. New contracts will use this.
          </span>
        )}
        {state === "error" && <span className="text-sm text-brand-deep" role="alert">{error}</span>}
      </div>
    </form>
  );
}

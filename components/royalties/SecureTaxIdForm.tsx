"use client";

/**
 * Secure SSN / ITIN / EIN entry. The number goes straight to /api/secure/tax-id
 * over HTTPS, is encrypted and stored in Supabase Vault, and this component
 * forgets it immediately. The agent never sees it; plans hold a token.
 */
import { useEffect, useState } from "react";
import { LockKey, Trash } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

export interface SavedTaxId {
  token: string;
  kind: "ssn" | "itin" | "ein";
  last4: string;
  masked: string;
  label: string | null;
}

const KIND_LABEL = { ssn: "Social Security number", itin: "ITIN", ein: "EIN (business)" } as const;

export default function SecureTaxIdForm({ onSaved }: { onSaved?: (items: SavedTaxId[]) => void }) {
  const [kind, setKind] = useState<SavedTaxId["kind"]>("ssn");
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<SavedTaxId[]>([]);

  async function refresh() {
    const r = await fetch("/api/secure/tax-id", { cache: "no-store" });
    if (r.ok) {
      const j = await r.json();
      setItems(j.items ?? []);
      onSaved?.(j.items ?? []);
    }
  }
  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const payload = JSON.stringify({ kind, value });
    setValue(""); // forget it in the UI right away
    try {
      const r = await fetch("/api/secure/tax-id", { method: "POST", headers: { "Content-Type": "application/json" }, body: payload, cache: "no-store" });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) setError(j.error ?? "Couldn't save it.");
      else await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function remove(token: string) {
    await fetch(`/api/secure/tax-id?token=${encodeURIComponent(token)}`, { method: "DELETE" });
    await refresh();
  }

  return (
    <div className="space-y-4">
      <form onSubmit={save} className="grid gap-3 sm:grid-cols-[180px_1fr_auto] sm:items-end" autoComplete="off">
        <label className="block">
          <span className="text-sm font-semibold text-ink">Type</span>
          <select value={kind} onChange={(e) => setKind(e.target.value as SavedTaxId["kind"])} className="ap-input mt-1.5 w-full">
            {Object.entries(KIND_LABEL).map(([k, l]) => (
              <option key={k} value={k}>{l}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-ink">Number</span>
          <input
            type="password"
            inputMode="numeric"
            autoComplete="off"
            spellCheck={false}
            data-sensitive="true"
            data-1p-ignore
            data-lpignore="true"
            value={value}
            onChange={(e) => setValue(e.target.value.replace(/[^0-9-\s]/g, "").slice(0, 11))}
            placeholder="•••-••-••••"
            className="ap-input mt-1.5 w-full font-mono tracking-widest"
            aria-describedby="taxid-help"
          />
        </label>
        <Button type="submit" disabled={busy || value.replace(/\D/g, "").length !== 9}>
          <LockKey className="mr-1.5 h-4 w-4" weight="fill" /> Save securely
        </Button>
      </form>
      <p id="taxid-help" className="text-xs text-ink-soft">
        Encrypted before storage and kept in a separate vault. Your agents never see it: they only get a reference and the last 4 digits. It&apos;s typed into a portal only after you confirm that exact registration.
      </p>
      {error && <p className="text-sm text-danger">{error}</p>}
      {items.length > 0 && (
        <ul className="divide-y divide-line rounded-lg border border-line">
          {items.map((i) => (
            <li key={i.token} className="flex items-center justify-between px-3 py-2 text-sm">
              <span>
                {KIND_LABEL[i.kind]} <span className="font-mono">{i.masked}</span>
              </span>
              <button type="button" onClick={() => remove(i.token)} className="text-ink-soft hover:text-danger" aria-label="Delete">
                <Trash className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

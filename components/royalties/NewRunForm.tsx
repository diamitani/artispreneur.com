"use client";

/** Start a royalty registration plan. Non-sensitive fields only; the tax ID is picked by token. */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import SecureTaxIdForm, { type SavedTaxId } from "./SecureTaxIdForm";

const DESTS = [
  { id: "bmi", name: "BMI" },
  { id: "ascap", name: "ASCAP" },
  { id: "mlc", name: "The MLC" },
  { id: "soundexchange", name: "SoundExchange" },
  { id: "irs-ein", name: "IRS (EIN)" },
];
const PURPOSES = [
  { id: "writer_registration", name: "Register as a writer" },
  { id: "publisher_registration", name: "Register a publishing company" },
  { id: "work_registration", name: "Register a song" },
  { id: "claim", name: "Claim royalties" },
  { id: "ein", name: "Get an EIN" },
];
const FIELDS: [string, string, string?][] = [
  ["legalFirstName", "Legal first name"], ["legalLastName", "Legal last name"], ["stageName", "Stage / pen name"],
  ["email", "Email", "email"], ["phone", "Phone", "tel"], ["dateOfBirth", "Date of birth", "date"],
  ["addressLine1", "Street address"], ["city", "City"], ["region", "State"], ["postalCode", "ZIP"],
  ["country", "Country"], ["citizenship", "Citizenship"], ["publisherName", "Publisher name (optional)"],
];

export default function NewRunForm({ initialDestination = "bmi", initialPurpose = "writer_registration" }: { initialDestination?: string; initialPurpose?: string }) {
  const router = useRouter();
  const [dest, setDest] = useState(initialDestination);
  const [purpose, setPurpose] = useState(initialPurpose);
  const [profile, setProfile] = useState<Record<string, string>>({});
  const [taxIds, setTaxIds] = useState<SavedTaxId[]>([]);
  const [taxIdToken, setTaxIdToken] = useState("");
  const [workTitle, setWorkTitle] = useState("");
  const [writers, setWriters] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const cleanProfile = Object.fromEntries(Object.entries(profile).filter(([, v]) => v.trim()));
    const work = workTitle
      ? { title: workTitle, writers: writers.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => { const [name, share] = l.split(/\s*[,:]\s*/); return { name, share: Number(share) }; }) }
      : undefined;
    const r = await fetch("/api/royalties/runs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ destination: dest, purpose, profile: cleanProfile, taxIdToken: taxIdToken || undefined, work }),
    });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setError(j.error ?? "Couldn't create the plan.");
    router.push(j.run.review_url);
  }

  const needsWork = purpose === "work_registration" || purpose === "claim";
  return (
    <div className="space-y-6">
      <section>
        <h3 className="mb-2 text-sm font-semibold uppercase tracking-[0.12em] text-ink-faint">1. Tax ID (secure form)</h3>
        <SecureTaxIdForm onSaved={(items) => { setTaxIds(items); if (!taxIdToken && items[0]) setTaxIdToken(items[0].token); }} />
      </section>
      <form onSubmit={submit} className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink-faint">2. What to file</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="text-sm font-semibold">Where</span>
            <select value={dest} onChange={(e) => setDest(e.target.value)} className="ap-input mt-1.5 w-full">{DESTS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
          </label>
          <label className="block"><span className="text-sm font-semibold">What</span>
            <select value={purpose} onChange={(e) => setPurpose(e.target.value)} className="ap-input mt-1.5 w-full">{PURPOSES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          </label>
          <label className="block sm:col-span-2"><span className="text-sm font-semibold">Use this tax ID</span>
            <select value={taxIdToken} onChange={(e) => setTaxIdToken(e.target.value)} className="ap-input mt-1.5 w-full">
              <option value="">None</option>
              {taxIds.map((t) => <option key={t.token} value={t.token}>{t.kind.toUpperCase()} {t.masked}</option>)}
            </select>
          </label>
        </div>
        {needsWork && (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className="text-sm font-semibold">Song title</span><input value={workTitle} onChange={(e) => setWorkTitle(e.target.value)} className="ap-input mt-1.5 w-full" /></label>
            <label className="block"><span className="text-sm font-semibold">Writers (one per line: Name, share %)</span><textarea value={writers} onChange={(e) => setWriters(e.target.value)} rows={3} className="ap-input mt-1.5 w-full" /></label>
          </div>
        )}
        <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink-faint">3. Your details</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map(([k, label, type]) => (
            <label key={k} className="block"><span className="text-sm font-semibold">{label}</span>
              <input type={type ?? "text"} value={profile[k] ?? ""} onChange={(e) => setProfile({ ...profile, [k]: e.target.value })} className="ap-input mt-1.5 w-full" maxLength={200} />
            </label>
          ))}
        </div>
        {error && <p className="text-sm text-danger">{error}</p>}
        <Button type="submit" disabled={busy}>Build the plan for review</Button>
        <p className="text-xs text-ink-soft">Nothing is submitted yet. You&apos;ll review every field and confirm first.</p>
      </form>
    </div>
  );
}

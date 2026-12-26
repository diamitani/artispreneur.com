"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { rosterCall } from "./call";
import { CopyButton } from "./CopyButton";

const input = "mt-1 block h-11 w-full rounded-xl border border-line bg-card px-3 text-base text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:text-sm";

function ErrorLine({ children }: { children: string }) {
  return <p role="alert" className="mt-3 text-sm font-medium text-danger">{children}</p>;
}

export function NameRosterForm({ current }: { current?: string }) {
  const router = useRouter();
  const [name, setName] = useState(current ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const res = await rosterCall("/api/roster", "POST", { name });
    setBusy(false);
    if ("error" in res) return setError(res.error);
    router.refresh();
  }
  return (
    <form onSubmit={submit} className="max-w-md">
      <label className="text-sm font-semibold text-ink">
        Roster name
        <input className={input} value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} autoComplete="organization" />
      </label>
      <p className="mt-1 text-xs text-ink-soft">Artists see this name on their invite.</p>
      <Button type="submit" disabled={busy} className="mt-4">{busy ? "Saving…" : current ? "Save name" : "Create roster"}</Button>
      {error && <ErrorLine>{error}</ErrorLine>}
    </form>
  );
}

export function InviteForm({ seatsLeft }: { seatsLeft: number }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [made, setMade] = useState<{ name: string; email: string; link: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(""); setMade(null);
    const res = await rosterCall<{ path: string }>("/api/roster/invites", "POST", { name, email });
    setBusy(false);
    if ("error" in res) return setError(res.error);
    setMade({ name, email, link: `${window.location.origin}${res.data.path}` });
    setName(""); setEmail("");
    router.refresh();
  }

  return (
    <div>
      {seatsLeft > 0 ? (
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="text-sm font-semibold text-ink">
            Artist name
            <input className={input} value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} autoComplete="off" />
          </label>
          <label className="text-sm font-semibold text-ink">
            Artist&apos;s email
            <input className={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={254} autoComplete="off" />
          </label>
          <Button type="submit" disabled={busy}>{busy ? "Making link…" : "Make invite link"}</Button>
        </form>
      ) : (
        <p className="text-sm text-ink-soft">All your seats are taken. Remove an artist or cancel an invite to free one.</p>
      )}
      {error && <ErrorLine>{error}</ErrorLine>}
      {made && (
        <div role="status" className="mt-4 rounded-ap border border-line bg-muted/50 p-4 text-sm">
          <p className="font-semibold text-ink">Invite link ready for {made.name}</p>
          <p className="mt-1 text-ink-soft">
            We don&apos;t email it. Copy it now and send it yourself: it isn&apos;t shown again. It only works when they sign in as {made.email}, and it lasts 14 days.
          </p>
          <p className="mt-3 select-all break-all rounded-xl border border-line bg-card p-3 font-mono text-xs text-ink">{made.link}</p>
          <div className="mt-3"><CopyButton text={made.link} label="Copy link" /></div>
        </div>
      )}
    </div>
  );
}

/** Remove or cancel, with a second click to confirm. */
export function EndButton({ path, label, confirm, done }: { path: string; label: string; confirm: string; done?: string }) {
  const router = useRouter();
  const [step, setStep] = useState<"idle" | "ask" | "busy" | "done">("idle");
  const [error, setError] = useState("");
  async function end() {
    setStep("busy"); setError("");
    const res = await rosterCall(path, "DELETE");
    if ("error" in res) { setStep("idle"); return setError(res.error); }
    setStep("done");
    router.refresh();
  }
  if (step === "done") return <span role="status" className="text-sm text-ink-soft">{done ?? "Done"}</span>;
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {step === "idle" ? (
        <Button variant="ghost" size="sm" onClick={() => setStep("ask")}>{label}</Button>
      ) : (
        <>
          <Button variant="secondary" size="sm" disabled={step === "busy"} onClick={end}>{step === "busy" ? "Working…" : confirm}</Button>
          <Button variant="ghost" size="sm" disabled={step === "busy"} onClick={() => setStep("idle")}>Keep</Button>
        </>
      )}
      {error && <span role="alert" className="text-sm font-medium text-danger">{error}</span>}
    </span>
  );
}

const SEATS = Array.from({ length: 46 }, (_, i) => i + 5);

/** Buy Label seats. Rendered only when Label checkout is switched on. */
export function BuySeats({ pricePerSeat }: { pricePerSeat: number }) {
  const [seats, setSeats] = useState(5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function buy() {
    setBusy(true); setError("");
    const res = await rosterCall<{ url: string }>("/api/billing/checkout", "POST", { slug: "label", seats });
    if ("error" in res) { setBusy(false); return setError(res.error); }
    window.location.href = res.data.url;
  }
  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm font-semibold text-ink">
          Artist seats
          <select className={input} value={seats} onChange={(e) => setSeats(Number(e.target.value))}>
            {SEATS.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <Button onClick={buy} disabled={busy}>{busy ? "Opening checkout…" : `Buy ${seats} seats for $${seats * pricePerSeat} a month`}</Button>
      </div>
      {error && <ErrorLine>{error}</ErrorLine>}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import type { RosterScope } from "@/lib/roster/model";
import { rosterCall } from "./call";
import { EndButton } from "./RosterForms";
import { ScopePicker } from "./ScopePicker";

/** The invited artist chooses what to share. Nothing is ticked for them. */
export function AcceptInvite({ token, roster }: { token: string; roster: string }) {
  const [scopes, setScopes] = useState<RosterScope[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [joined, setJoined] = useState(false);
  async function accept() {
    setBusy(true); setError("");
    const res = await rosterCall("/api/roster/accept", "POST", { token, scopes });
    setBusy(false);
    if ("error" in res) return setError(res.error);
    setJoined(true);
  }
  if (joined) {
    return (
      <div role="status">
        <p className="font-display text-xl font-bold text-ink">You joined {roster}</p>
        <p className="mt-2 text-sm text-ink-soft">
          They can now see what you chose. Change it or leave at any time in{" "}
          <Link href="/app/settings#roster" className="font-semibold text-brand underline">Settings</Link>.
        </p>
        <ButtonLink href="/app/catalog" className="mt-5">Open my catalog</ButtonLink>
      </div>
    );
  }
  return (
    <div>
      <ScopePicker value={scopes} onChange={setScopes} disabled={busy} />
      <p className="mt-4 text-sm text-ink-soft">They can look, not change anything. You can change this or leave at any time in Settings.</p>
      <Button onClick={accept} disabled={busy || scopes.length === 0} className="mt-5">{busy ? "Joining…" : "Share and join"}</Button>
      {scopes.length === 0 && <p className="mt-2 text-xs text-ink-soft">Tick at least one thing to share, or close this page to say no.</p>}
      {error && <p role="alert" className="mt-3 text-sm font-medium text-danger">{error}</p>}
    </div>
  );
}

/** One roster the artist belongs to, in Settings. */
export function AccessRow({ memberId, roster, manager, scopes: saved }: { memberId: string; roster: string; manager: string | null; scopes: RosterScope[] }) {
  const router = useRouter();
  const [scopes, setScopes] = useState(saved);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const changed = scopes.length !== saved.length || scopes.some((s) => !saved.includes(s));
  async function save() {
    setBusy(true); setNote(null);
    const res = await rosterCall(`/api/roster/members/${memberId}`, "PATCH", { scopes });
    setBusy(false);
    if ("error" in res) return setNote({ ok: false, text: res.error });
    setNote({ ok: true, text: "Saved." });
    router.refresh();
  }
  return (
    <li className="py-4">
      <p className="font-semibold text-ink">{roster}</p>
      {manager && <p className="text-sm text-ink-soft">Run by {manager}</p>}
      <div className="mt-3"><ScopePicker value={scopes} onChange={setScopes} disabled={busy} /></div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={save} disabled={busy || !changed || scopes.length === 0}>{busy ? "Saving…" : "Save changes"}</Button>
        <EndButton path={`/api/roster/members/${memberId}`} label="Leave this roster" confirm="Yes, stop sharing" done="You left. They can't see your records any more." />
      </div>
      {scopes.length === 0 && <p className="mt-2 text-xs text-ink-soft">To share nothing, leave the roster.</p>}
      {note && <p role={note.ok ? "status" : "alert"} className={`mt-2 text-sm ${note.ok ? "text-ink-soft" : "font-medium text-danger"}`}>{note.text}</p>}
    </li>
  );
}

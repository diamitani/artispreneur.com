"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SpinnerGap, Trash, WarningCircle } from "@phosphor-icons/react";
import {
  CONTACT_ROLES,
  CONTACT_STAGES,
  ROLE_LABELS,
  STAGE_LABELS,
  isFollowUpDue,
  type ArtistContact,
  type ContactRole,
  type ContactStage,
} from "@/lib/contacts";

const fieldClass =
  "w-full rounded-ap border border-line bg-card px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none";

export default function ContactsClient() {
  const [contacts, setContacts] = useState<ArtistContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [role, setRole] = useState<ContactRole>("booker");
  const [email, setEmail] = useState("");
  const [url, setUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [followUp, setFollowUp] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/contacts");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Could not load your contacts.");
        if (!cancelled) setContacts(data.contacts ?? []);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load your contacts.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, role, email, url, notes, nextFollowUp: followUp }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not save the contact.");
      setContacts((prev) => [data.contact, ...prev]);
      setName("");
      setEmail("");
      setUrl("");
      setNotes("");
      setFollowUp("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the contact.");
    } finally {
      setSaving(false);
    }
  }

  async function update(id: string, changes: Record<string, unknown>) {
    setError("");
    try {
      const res = await fetch(`/api/contacts?id=${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not update the contact.");
      setContacts((prev) => prev.map((c) => (c.id === id ? data.contact : c)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update the contact.");
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this contact?")) return;
    setError("");
    try {
      const res = await fetch(`/api/contacts?id=${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not delete the contact.");
      setContacts((prev) => prev.filter((c) => c.id !== id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete the contact.");
    }
  }

  const due = contacts.filter((c) => isFollowUpDue(c));

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-ap border border-line bg-muted/40 p-3 text-sm text-ink">
          <WarningCircle size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden />
          {error}
        </p>
      )}

      <form onSubmit={add} className="space-y-3 rounded-ap border border-line bg-card p-5 shadow-ap">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-ink">Add a contact</h2>
          <Link href="/app/marketplace/directory" className="text-sm font-semibold text-brand hover:underline">
            Find people in the directory
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium text-ink">
            Name
            <input className={fieldClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} required />
          </label>
          <label className="text-sm font-medium text-ink">
            Who are they?
            <select className={fieldClass} value={role} onChange={(e) => setRole(e.target.value as ContactRole)}>
              {CONTACT_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-ink">
            Email
            <input className={fieldClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={200} />
          </label>
          <label className="text-sm font-medium text-ink">
            Website or social link
            <input className={fieldClass} value={url} onChange={(e) => setUrl(e.target.value)} maxLength={500} />
          </label>
          <label className="text-sm font-medium text-ink">
            Follow up on
            <input className={fieldClass} type="date" value={followUp} onChange={(e) => setFollowUp(e.target.value)} />
          </label>
          <label className="text-sm font-medium text-ink">
            Notes
            <input className={fieldClass} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} />
          </label>
        </div>
        <button
          type="submit"
          disabled={saving || !name.trim()}
          className="inline-flex items-center gap-2 rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-deep disabled:opacity-50"
        >
          {saving && <SpinnerGap size={16} className="animate-spin" aria-hidden />}
          Save contact
        </button>
      </form>

      {loading ? (
        <p className="text-sm text-ink-soft">Loading your contacts…</p>
      ) : contacts.length === 0 ? (
        <div className="rounded-ap border border-dashed border-line bg-muted/40 p-10 text-center">
          <p className="font-display text-lg font-bold text-ink">No contacts yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink-soft">
            Add the bookers, press and curators you want to reach, then track each pitch and follow-up here.
          </p>
        </div>
      ) : (
        <>
          {due.length > 0 && (
            <p className="rounded-ap border border-brand/40 bg-brand/5 p-3 text-sm font-medium text-ink">
              {due.length === 1 ? "1 follow-up is due:" : `${due.length} follow-ups are due:`}{" "}
              {due.map((c) => c.name).join(", ")}
            </p>
          )}
          <ul className="space-y-3">
            {contacts.map((c) => (
              <li key={c.id} className="rounded-ap border border-line bg-card p-4 shadow-ap">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display text-base font-bold text-ink">{c.name}</p>
                    <p className="text-xs text-ink-soft">
                      {ROLE_LABELS[c.role]}
                      {c.email && <> · <a className="hover:underline" href={`mailto:${c.email}`}>{c.email}</a></>}
                      {c.url && /^https?:\/\//i.test(c.url) && (
                        <> · <a className="hover:underline" href={c.url} target="_blank" rel="noopener noreferrer">link</a></>
                      )}
                    </p>
                    {c.notes && <p className="mt-1 text-sm text-ink-soft">{c.notes}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="sr-only" htmlFor={`stage-${c.id}`}>Stage for {c.name}</label>
                    <select
                      id={`stage-${c.id}`}
                      className={`${fieldClass} w-auto`}
                      value={c.stage}
                      onChange={(e) => update(c.id, { stage: e.target.value as ContactStage })}
                    >
                      {CONTACT_STAGES.map((s) => (
                        <option key={s} value={s}>
                          {STAGE_LABELS[s]}
                        </option>
                      ))}
                    </select>
                    <label className="sr-only" htmlFor={`fu-${c.id}`}>Follow-up date for {c.name}</label>
                    <input
                      id={`fu-${c.id}`}
                      type="date"
                      className={`${fieldClass} w-auto`}
                      value={c.nextFollowUp ?? ""}
                      onChange={(e) => update(c.id, { nextFollowUp: e.target.value })}
                    />
                    <button
                      type="button"
                      onClick={() => remove(c.id)}
                      aria-label={`Delete ${c.name}`}
                      className="rounded-ap border border-line p-2 text-ink-soft transition hover:text-ink"
                    >
                      <Trash size={16} aria-hidden />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

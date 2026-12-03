"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Paperclip, Sparkle, X } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { ATTACHMENT_ACCEPT } from "@/lib/chat/attachments";

const MAX_BYTES = 15 * 1024 * 1024;
const EXAMPLES = [
  "A producer agreement with Sam Beats for my song Night Drive. Flat fee of $500, I keep the masters.",
  "A booking agreement for a show at The Basement on March 14. $800 guarantee and two drink tickets.",
  "A management agreement with a 15% commission for 2 years, no commission on money I earned before.",
];

/**
 * "Describe it" box: a plain-language request (and an optional document) goes
 * to the Contract Agent, which drafts it from the artist's facts. The result is
 * saved as a draft contract and opened for review.
 */
export default function PromptContract({ folder }: { folder?: { id: string; name: string } | null }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [prompt, setPrompt] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function pick(f: File | undefined) {
    setError("");
    if (!f) return setFile(null);
    if (f.size === 0 || f.size > MAX_BYTES) {
      setFile(null);
      return setError("Files must be under 15 MB.");
    }
    setFile(f);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData();
    form.append("prompt", prompt);
    if (file) form.append("file", file);
    if (folder) form.append("folderId", folder.id);
    const res = await fetch("/api/vault/contracts/generate", { method: "POST", body: form }).catch(() => null);
    const body = (await res?.json().catch(() => null)) as { id?: string; error?: string } | null;
    if (!res?.ok || !body?.id) {
      setError(body?.error ?? "Couldn't reach Artie. Check your connection and try again.");
      setBusy(false);
      return;
    }
    router.push(`/app/contracts/${body.id}?ai=1`);
  }

  return (
    <form onSubmit={submit} className="ap-card space-y-4 p-5 sm:p-6" aria-busy={busy}>
      <div>
        <h2 className="flex items-center gap-2 font-display text-xl font-bold text-ink">
          <Sparkle className="h-5 w-5 text-brand" weight="fill" /> Describe it, Artie drafts it
        </h2>
        <p className="mt-1 text-sm text-ink-soft">
          Say who it’s with and what you’ve agreed, in your own words. Add a term sheet, an email thread or a photo of the deal if you have one. Artie uses only what you give it and marks anything missing as [TO CONFIRM].
        </p>
      </div>

      <label className="block">
        <span className="sr-only">Describe the deal</span>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          maxLength={4000}
          rows={4}
          disabled={busy}
          placeholder="e.g. A producer agreement with Sam Beats for my song Night Drive. Flat fee of $500, I keep the masters."
          className="ap-input w-full"
        />
      </label>

      {!prompt && (
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setPrompt(ex)}
              className="max-w-full truncate rounded-full border border-line bg-card px-3 py-1.5 text-xs font-semibold text-ink-soft transition-colors hover:border-ink hover:text-ink"
              title={ex}
            >
              {ex}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <input ref={fileRef} type="file" accept={ATTACHMENT_ACCEPT} className="sr-only" aria-label="Attach a document" onChange={(e) => pick(e.target.files?.[0])} />
        {file ? (
          <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-muted px-3 py-1.5 text-sm text-ink">
            <Paperclip className="h-4 w-4 shrink-0 text-brand" />
            <span className="truncate">{file.name}</span>
            <button type="button" aria-label="Remove attached document" onClick={() => { setFile(null); if (fileRef.current) fileRef.current.value = ""; }} className="text-ink-faint hover:text-ink">
              <X className="h-4 w-4" />
            </button>
          </span>
        ) : (
          <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()} disabled={busy}>
            <Paperclip className="h-4 w-4" /> Attach a document
          </Button>
        )}
        <Button type="submit" className="sm:ml-auto" disabled={busy || prompt.trim().length < 15}>
          <Sparkle className="h-4 w-4" weight="fill" /> {busy ? "Artie is drafting…" : folder ? `Draft it in ${folder.name}` : "Draft it"}
        </Button>
      </div>

      {busy && <p role="status" className="text-sm text-ink-soft">Reading what you gave it, picking the closest template, drafting and checking every name and number. This takes up to a minute.</p>}
      {error && <p role="alert" className="rounded-ap border border-[#f3c9cb] bg-[#fdf0f0] px-3 py-2 text-sm text-brand-deep">{error}</p>}
      <p className="text-xs text-ink-faint">A draft until you review and approve it. Not legal advice: have an entertainment attorney review anything you sign.</p>
    </form>
  );
}

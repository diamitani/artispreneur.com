"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { UploadSimple } from "@phosphor-icons/react";
import Dialog from "@/components/library/Dialog";
import type { SectionOption } from "@/components/library/MoveToSection";
import { ADD_BOX_CLASS, AddBoxContent } from "@/components/library/boxes";
import { Button } from "@/components/ui/button";

const MAX_BYTES = 15 * 1024 * 1024;
const STATUS_CHOICES = [
  { id: "signed", label: "Signed by everyone" },
  { id: "sent", label: "Sent, waiting for signatures" },
  { id: "final", label: "Final, not signed yet" },
  { id: "draft", label: "Draft" },
] as const;

/**
 * Add a document you already have (a signed deal, a lawyer's PDF, a photo of a
 * paper agreement) as its own contract. Stored privately; nothing in it is read
 * or changed by Artispreneur.
 */
export function UploadContractDialog({
  open,
  onClose,
  sections,
  defaultFolderId,
}: {
  open: boolean;
  onClose: () => void;
  sections: SectionOption[];
  defaultFolderId?: string | null;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [counterparty, setCounterparty] = useState("");
  const [status, setStatus] = useState<(typeof STATUS_CHOICES)[number]["id"]>("signed");
  const [folderId, setFolderId] = useState(defaultFolderId ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function pick(f: File | undefined) {
    setError("");
    if (!f) return setFile(null);
    if (!["application/pdf", "image/jpeg", "image/png"].includes(f.type)) {
      setFile(null);
      return setError("Upload a PDF, JPG or PNG.");
    }
    if (f.size === 0 || f.size > MAX_BYTES) {
      setFile(null);
      return setError("Files must be under 15 MB.");
    }
    setFile(f);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return setError("Choose the PDF or photo to add.");
    setBusy(true);
    setError("");
    const form = new FormData();
    form.append("file", file);
    form.append("title", title);
    form.append("counterparty", counterparty);
    form.append("status", status);
    if (folderId) form.append("folderId", folderId);
    const res = await fetch("/api/vault/contracts/upload", { method: "POST", body: form }).catch(() => null);
    const body = (await res?.json().catch(() => null)) as { id?: string; error?: string } | null;
    setBusy(false);
    if (!res?.ok || !body?.id) {
      setError(body?.error ?? "Upload failed. Check your connection and try again.");
      return;
    }
    onClose();
    router.push(`/app/contracts/${body.id}?uploaded=1`);
    router.refresh();
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Upload a contract"
      description="Add an agreement you already have. It’s stored privately and only you can open it."
    >
      <form onSubmit={submit} className="space-y-4">
        <div>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            className="sr-only"
            aria-label="Choose a PDF, JPG or PNG"
            onChange={(e) => pick(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center gap-3 rounded-ap border-2 border-dashed border-line bg-muted px-4 py-4 text-left transition-colors hover:border-brand"
          >
            <UploadSimple className="h-6 w-6 shrink-0 text-brand" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-ink">{file ? file.name : "Choose a PDF or photo"}</span>
              <span className="block text-xs text-ink-soft">PDF, JPG or PNG, up to 15 MB</span>
            </span>
          </button>
        </div>

        <label className="block">
          <span className="text-sm font-semibold text-ink">Name</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} placeholder="Defaults to the file name" className="ap-input mt-1.5 w-full" />
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-ink">Who is it with?</span>
          <input value={counterparty} onChange={(e) => setCounterparty(e.target.value)} maxLength={200} placeholder="Label, producer, venue… (optional)" className="ap-input mt-1.5 w-full" />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm font-semibold text-ink">Status</span>
            <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="ap-input mt-1.5 w-full">
              {STATUS_CHOICES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-ink">Section</span>
            <select value={folderId} onChange={(e) => setFolderId(e.target.value)} className="ap-input mt-1.5 w-full">
              <option value="">Unfiled</option>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {error && (
          <p role="alert" className="rounded-ap border border-[#f3c9cb] bg-[#fdf0f0] px-3 py-2 text-sm text-brand-deep">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy || !file}>
            {busy ? "Uploading…" : "Add contract"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** The dashed "+ Upload a contract" tile, or a normal button, that opens the dialog. */
export function UploadContractLauncher({
  sections,
  defaultFolderId,
  variant = "tile",
}: {
  sections: SectionOption[];
  defaultFolderId?: string | null;
  variant?: "tile" | "button";
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {variant === "tile" ? (
        <button type="button" onClick={() => setOpen(true)} className={ADD_BOX_CLASS}>
          <AddBoxContent icon={UploadSimple} title="Upload a contract" body="Already signed something? Add the PDF or a photo of it." />
        </button>
      ) : (
        <Button variant="secondary" onClick={() => setOpen(true)}>
          <UploadSimple className="h-4 w-4" /> Upload a contract
        </Button>
      )}
      <UploadContractDialog open={open} onClose={() => setOpen(false)} sections={sections} defaultFolderId={defaultFolderId} />
    </>
  );
}

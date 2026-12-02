"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  DownloadSimple,
  Eye,
  FileArrowUp,
  PencilSimple,
  Printer,
  Sparkle,
  Trash,
  X,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

type Status = "draft" | "final" | "sent" | "signed" | "archived";

const STATUS_OPTIONS: { id: Status; label: string }[] = [
  { id: "draft", label: "Draft" },
  { id: "final", label: "Final, ready to send" },
  { id: "sent", label: "Sent for signature" },
  { id: "signed", label: "Signed" },
  { id: "archived", label: "Archived" },
];

async function readError(res: Response | null, fallback: string): Promise<string> {
  const body = (await res?.json().catch(() => null)) as { error?: string } | null;
  return body?.error ?? fallback;
}

export function ContractDocument({ markdown }: { markdown: string }) {
  return (
    <div className="ap-contract">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
    </div>
  );
}

export default function ContractViewer({
  id,
  status: initialStatus,
  body: initialBody,
  signedFileName: initialSigned,
  uploaded = false,
}: {
  id: string;
  status: Status;
  body: string;
  signedFileName: string | null;
  /** A document the artist uploaded: the file is the contract, so there is no text to edit or draft. */
  uploaded?: boolean;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>(initialStatus);
  const [body, setBody] = useState(initialBody);
  const [editing, setEditing] = useState(false);
  const [draftText, setDraftText] = useState(initialBody);
  const [aiDraft, setAiDraft] = useState<string | null>(null);
  const [signed, setSigned] = useState(initialSigned);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function patch(payload: Record<string, unknown>, label: string): Promise<boolean> {
    setBusy(label);
    setMessage(null);
    const res = await fetch(`/api/vault/contracts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => null);
    setBusy(null);
    if (!res?.ok) {
      setMessage({ tone: "error", text: await readError(res, "Couldn't save. Try again.") });
      return false;
    }
    router.refresh();
    return true;
  }

  async function changeStatus(next: Status) {
    const prev = status;
    setStatus(next);
    if (!(await patch({ status: next }, "status"))) setStatus(prev);
    else setMessage({ tone: "ok", text: "Status updated." });
  }

  async function saveEdit() {
    if (await patch({ body: draftText }, "save")) {
      setBody(draftText);
      setEditing(false);
      setMessage({ tone: "ok", text: "Saved. The change is in your history." });
    }
  }

  async function runAi() {
    setBusy("ai");
    setMessage(null);
    const res = await fetch(`/api/vault/contracts/${id}/draft`, { method: "POST" }).catch(() => null);
    setBusy(null);
    if (!res?.ok) {
      setMessage({ tone: "error", text: await readError(res, "Artie couldn't draft right now.") });
      return;
    }
    const data = (await res.json()) as { markdown: string; openBlanks: number };
    setAiDraft(data.markdown);
    setMessage({
      tone: "ok",
      text: data.openBlanks
        ? `Artie filled what it could. ${data.openBlanks} item${data.openBlanks === 1 ? "" : "s"} marked [TO CONFIRM] still need you.`
        : "Artie filled the remaining blanks. Review before keeping it.",
    });
  }

  async function keepAi() {
    if (!aiDraft) return;
    if (await patch({ body: aiDraft }, "save")) {
      setBody(aiDraft);
      setDraftText(aiDraft);
      setAiDraft(null);
      setMessage({ tone: "ok", text: "Artie’s draft saved." });
    }
  }

  async function upload(file: File) {
    setBusy("upload");
    setMessage(null);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`/api/vault/contracts/${id}/signed`, { method: "POST", body: form }).catch(() => null);
    setBusy(null);
    if (fileRef.current) fileRef.current.value = "";
    if (!res?.ok) {
      setMessage({ tone: "error", text: await readError(res, "Upload failed. Try again.") });
      return;
    }
    const data = (await res.json()) as { fileName: string };
    setSigned(data.fileName);
    // An uploaded document keeps the status the artist gave it; a contract made here becomes Signed.
    if (!uploaded) setStatus("signed");
    setMessage({ tone: "ok", text: uploaded ? "File replaced and stored securely." : "Signed copy stored securely. Status set to Signed." });
    router.refresh();
  }

  async function openSigned() {
    setBusy("open");
    // Open the tab now (inside the click) so pop-up blockers allow it, then point it at the link.
    const tab = window.open("", "_blank");
    const res = await fetch(`/api/vault/contracts/${id}/signed`).catch(() => null);
    setBusy(null);
    if (!res?.ok) {
      tab?.close();
      setMessage({ tone: "error", text: await readError(res, "Couldn't open the file.") });
      return;
    }
    const { url } = (await res.json()) as { url: string };
    if (tab) {
      tab.opener = null;
      tab.location.href = url;
    } else window.location.href = url;
  }

  async function removeSigned() {
    if (!window.confirm("Remove the signed copy? The contract text stays.")) return;
    setBusy("remove");
    const res = await fetch(`/api/vault/contracts/${id}/signed`, { method: "DELETE" }).catch(() => null);
    setBusy(null);
    if (!res?.ok) {
      setMessage({ tone: "error", text: await readError(res, "Couldn't remove it.") });
      return;
    }
    setSigned(null);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="ap-no-print flex flex-col gap-3 rounded-ap border border-line bg-card p-3 sm:flex-row sm:flex-wrap sm:items-center">
        <label className="flex items-center gap-2 text-sm font-semibold text-ink">
          Status
          <select
            value={status}
            onChange={(e) => changeStatus(e.target.value as Status)}
            disabled={busy !== null}
            className="ap-input h-9 py-0"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          {uploaded ? (
            <Button variant="secondary" size="sm" onClick={openSigned} disabled={busy !== null || !signed}>
              <Eye className="h-4 w-4" /> {busy === "open" ? "Opening…" : "View document"}
            </Button>
          ) : (<>
          {!editing && (
            <Button variant="secondary" size="sm" onClick={() => { setDraftText(body); setEditing(true); setAiDraft(null); }}>
              <PencilSimple className="h-4 w-4" /> Edit text
            </Button>
          )}
          <Button variant="gold" size="sm" onClick={runAi} disabled={busy !== null || editing}>
            <Sparkle className="h-4 w-4" weight="fill" /> {busy === "ai" ? "Artie is drafting…" : "Draft with Artie"}
          </Button>
          <a href={`/api/vault/contracts/${id}/download`} className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-line bg-card px-3.5 text-sm font-semibold text-ink hover:border-ink">
            <DownloadSimple className="h-4 w-4" /> Download
          </a>
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Print / PDF
          </Button>
          </>)}
        </div>
      </div>

      {message && (
        <p
          role={message.tone === "error" ? "alert" : "status"}
          className={
            message.tone === "error"
              ? "ap-no-print rounded-ap border border-[#f3c9cb] bg-[#fdf0f0] px-4 py-3 text-sm text-brand-deep"
              : "ap-no-print rounded-ap border border-[#bfe3cb] bg-[#effaf2] px-4 py-3 text-sm text-ink"
          }
        >
          {message.text}
        </p>
      )}

      {/* AI proposal */}
      {aiDraft && (
        <div className="ap-no-print rounded-ap border-2 border-gold bg-gold-soft/40 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-ink">Artie’s draft: review it, then keep or discard</p>
            <div className="ml-auto flex gap-2">
              <Button size="sm" onClick={keepAi} disabled={busy !== null}>Keep this draft</Button>
              <Button size="sm" variant="ghost" onClick={() => setAiDraft(null)}>
                <X className="h-4 w-4" /> Discard
              </Button>
            </div>
          </div>
          <div className="mt-4 max-h-[60vh] overflow-y-auto rounded-ap border border-line bg-card p-5">
            <ContractDocument markdown={aiDraft} />
          </div>
        </div>
      )}

      {/* Document */}
      {uploaded ? (
        <article className="ap-no-print rounded-ap border border-line bg-card p-6 text-center shadow-ap sm:p-10">
          <FileArrowUp className="mx-auto h-10 w-10 text-brand" />
          <p className="mt-3 font-display text-lg font-bold text-ink">{signed ?? "Uploaded document"}</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink-soft">
            This is a document you uploaded. It’s stored privately and opens through a link that expires in 60 seconds. Artispreneur doesn’t read or change it.
          </p>
        </article>
      ) : editing ? (
        <div className="ap-no-print space-y-3">
          <p className="text-sm text-ink-soft">Markdown: <code># Heading</code>, <code>**bold**</code>, and <code>| tables |</code> all work.</p>
          <textarea
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            className="ap-input min-h-[70vh] w-full font-mono text-[13px] leading-relaxed"
            aria-label="Contract text"
            spellCheck
          />
          <div className="flex gap-2">
            <Button onClick={saveEdit} disabled={busy !== null || draftText === body}>{busy === "save" ? "Saving…" : "Save changes"}</Button>
            <Button variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
          </div>
        </div>
      ) : (
        <article className="ap-print-area rounded-ap border border-line bg-card p-6 shadow-ap sm:p-10">
          <ContractDocument markdown={body} />
        </article>
      )}

      {/* Signed copy */}
      <section className="ap-no-print rounded-ap border border-line bg-card p-4">
        <p className="font-semibold text-ink">{uploaded ? "Document file" : "Signed copy"}</p>
        {signed ? (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="inline-flex min-w-0 items-center gap-1.5 text-sm text-ink">
              <FileArrowUp className="h-4 w-4 shrink-0 text-success" /> <span className="truncate">{signed}</span>
            </span>
            <div className="flex gap-2 sm:ml-auto">
              <Button size="sm" variant="secondary" onClick={openSigned} disabled={busy !== null}>
                <Eye className="h-4 w-4" /> View
              </Button>
              <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()} disabled={busy !== null}>Replace</Button>
              {!uploaded && (
                <Button size="sm" variant="ghost" onClick={removeSigned} disabled={busy !== null} aria-label="Remove signed copy">
                  <Trash className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <p className="text-sm text-ink-soft">Once everyone signs, upload the PDF or a photo. It’s stored privately and opens through a link that expires in 60 seconds.</p>
            <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()} disabled={busy !== null}>
              <FileArrowUp className="h-4 w-4" /> {busy === "upload" ? "Uploading…" : "Upload signed copy"}
            </Button>
          </div>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="application/pdf,image/jpeg,image/png"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f);
          }}
        />
      </section>
    </div>
  );
}

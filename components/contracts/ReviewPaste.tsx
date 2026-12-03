"use client";

import { useMemo, useRef, useState } from "react";
import { MagnifyingGlass, Paperclip, Sparkle, X } from "@phosphor-icons/react";
import RiskFlags from "@/components/contracts/RiskFlags";
import AnalysisView from "@/components/contracts/AnalysisView";
import { REVIEW_MAX_CHARS, reviewContractText } from "@/lib/contracts/review";
import type { ContractAnalysis } from "@/lib/contracts/analysis";
import { ATTACHMENT_ACCEPT } from "@/lib/chat/attachments";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const MAX_BYTES = 15 * 1024 * 1024;

/**
 * Check a contract someone sent you, two ways:
 *   - "Quick check": instant red/yellow/green scan, in the browser. Nothing is sent anywhere.
 *   - "Analyze with AI": paste the text or upload the file (PDF, Word, text, or a photo/scan).
 *     Artie reads it and explains the deal, money, rights and risks, with every quote
 *     checked against the text. The text or file is read for this request and not stored.
 */
export default function ReviewPaste({ aiAvailable = true }: { aiAvailable?: boolean }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [checked, setChecked] = useState("");
  const [analysis, setAnalysis] = useState<ContractAnalysis | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"quick" | "ai">("ai");

  const quick = useMemo(() => (checked ? reviewContractText(checked) : null), [checked]);
  const tooShort = text.trim().split(/\s+/).filter(Boolean).length < 30;
  const canAnalyze = Boolean(file) || !tooShort;

  function pick(f: File | undefined) {
    setError("");
    if (!f) return setFile(null);
    if (f.size === 0 || f.size > MAX_BYTES) {
      setFile(null);
      return setError("Files must be under 15 MB.");
    }
    setFile(f);
  }

  async function analyze() {
    setBusy(true);
    setError("");
    setTab("ai");
    const form = new FormData();
    if (file) form.append("file", file);
    else form.append("text", text);
    const res = await fetch("/api/vault/contracts/analyze", { method: "POST", body: form }).catch(() => null);
    const body = (await res?.json().catch(() => null)) as { analysis?: ContractAnalysis; error?: string } | null;
    setBusy(false);
    if (!res?.ok || !body?.analysis) {
      setError(body?.error ?? "Couldn't analyze it. Check your connection and try again.");
      return;
    }
    setAnalysis(body.analysis);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          setTab("quick");
          setChecked(file ? "" : text);
        }}
      >
        <label className="block">
          <span className="text-sm font-semibold text-ink">Contract text</span>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={REVIEW_MAX_CHARS}
            disabled={Boolean(file) || busy}
            placeholder={file ? "Using the attached file." : "Paste the whole agreement, or just the clause you're worried about."}
            className="ap-input mt-1.5 min-h-[40vh] w-full font-mono text-[13px] leading-relaxed disabled:opacity-60"
            spellCheck={false}
          />
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <input ref={fileRef} type="file" accept={ATTACHMENT_ACCEPT} className="sr-only" aria-label="Upload a contract file" onChange={(e) => pick(e.target.files?.[0])} />
          {file ? (
            <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-muted px-3 py-1.5 text-sm text-ink">
              <Paperclip className="h-4 w-4 shrink-0 text-brand" />
              <span className="truncate">{file.name}</span>
              <button type="button" aria-label="Remove file" onClick={() => { setFile(null); if (fileRef.current) fileRef.current.value = ""; }} className="text-ink-faint hover:text-ink">
                <X className="h-4 w-4" />
              </button>
            </span>
          ) : (
            <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()} disabled={busy}>
              <Paperclip className="h-4 w-4" /> Upload a file
            </Button>
          )}
          <span className="text-xs text-ink-faint">PDF, Word, text, or a photo/scan</span>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {aiAvailable && (
            <Button type="button" variant="gold" onClick={analyze} disabled={busy || !canAnalyze}>
              <Sparkle className="h-4 w-4" weight="fill" /> {busy ? "Reading it…" : "Analyze with AI"}
            </Button>
          )}
          <Button type="submit" variant="secondary" disabled={busy || Boolean(file) || tooShort}>
            <MagnifyingGlass className="h-4 w-4" /> Quick check
          </Button>
        </div>
        <p className="text-xs text-ink-faint">
          Quick check runs in your browser and sends nothing. AI analysis reads the text or file for this request only; it isn’t saved to your account.
          {tooShort && !file ? " Paste at least a paragraph, or upload a file." : ""}
        </p>
      </form>

      <section aria-live="polite" aria-busy={busy} aria-label="Review result" className="ap-card p-5 sm:p-6 lg:sticky lg:top-20 lg:self-start">
        {(analysis || quick) && (
          <div role="tablist" aria-label="Result type" className="mb-4 inline-flex rounded-ap border border-line p-0.5">
            {([["ai", "AI analysis", Boolean(analysis)], ["quick", "Quick check", Boolean(quick)]] as const).map(([id, label, has]) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                disabled={!has}
                onClick={() => setTab(id)}
                className={cn("rounded-[6px] px-3 py-1.5 text-sm font-semibold disabled:opacity-40", tab === id ? "bg-ink text-white" : "text-ink-soft hover:text-ink")}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {busy ? (
          <div className="py-10 text-center" role="status">
            <p className="font-display text-lg font-bold text-ink">Artie is reading it…</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-ink-soft">Reading the whole agreement and checking every quote against the text. About half a minute.</p>
          </div>
        ) : error ? (
          <p role="alert" className="rounded-ap border border-[#f3c9cb] bg-[#fdf0f0] px-3 py-2 text-sm text-brand-deep">{error}</p>
        ) : tab === "ai" && analysis ? (
          <AnalysisView analysis={analysis} />
        ) : tab === "quick" && quick ? (
          <>
            <h2 className="mb-4 font-display text-xl font-bold text-ink">Quick check</h2>
            <RiskFlags review={quick} />
            <p className="mt-4 text-xs text-ink-faint">
              Scanned {quick.words.toLocaleString()} words for phrases that commonly cost artists money or rights. It flags wording; it does not decide whether a clause is legal or enforceable.
            </p>
          </>
        ) : (
          <div className="py-10 text-center">
            <p className="font-display text-lg font-bold text-ink">Your results show here</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-ink-soft">
              AI analysis explains what the deal says, who gets paid what, and what to push back on. Quick check is an instant scan for risky wording. Red is high risk, yellow means read carefully, green is a standard clause.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowSquareOut, CaretUp, Export, SpinnerGap } from "@phosphor-icons/react";
import { downloadPptx } from "@/lib/desks/pptx";
import { cn } from "@/lib/utils";
import { DeskApiError, deskFetch } from "./ui";

type Target = "pptx" | "googleslides" | "googledocs" | "canva";

const OPTIONS: { id: Target; label: string; hint: string; accent: string; initial: string }[] = [
  { id: "pptx", label: "PowerPoint", hint: "Download a branded .pptx", accent: "#c43e1c", initial: "P" },
  { id: "googleslides", label: "Google Slides", hint: "New deck in your Drive", accent: "#f4b400", initial: "S" },
  { id: "googledocs", label: "Google Docs", hint: "New shareable Doc", accent: "#4285f4", initial: "D" },
  { id: "canva", label: "Canva", hint: "New Canva design + .pptx to import", accent: "#00c4cc", initial: "C" },
];

interface Result {
  kind: "ok" | "error" | "connect";
  message: string;
  url?: string | null;
}

export default function ExportMenu({
  deskId,
  itemId,
  title,
  body,
  disabled,
}: {
  deskId: string;
  itemId: string;
  title: string;
  body: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<Target | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const run = async (t: Target) => {
    setBusy(t);
    setResult(null);
    try {
      if (t === "pptx") {
        await downloadPptx(title, body);
        setResult({ kind: "ok", message: "PowerPoint downloaded." });
        return;
      }
      const d = await deskFetch<{ url: string | null }>(`/api/desks/${deskId}/items/${itemId}/export`, {
        method: "POST",
        body: JSON.stringify({ target: t }),
      });
      if (t === "canva") await downloadPptx(title, body);
      const label = OPTIONS.find((o) => o.id === t)?.label;
      setResult({
        kind: "ok",
        url: d.url,
        message:
          t === "canva"
            ? "Canva design created. In Canva, upload the .pptx that just downloaded to pull in your content."
            : `Created in ${label}.`,
      });
    } catch (e) {
      if (e instanceof DeskApiError && e.status === 409) {
        setResult({ kind: "connect", message: e.message });
      } else {
        setResult({ kind: "error", message: e instanceof Error ? e.message : "Export failed" });
      }
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        disabled={disabled}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-ap border border-line bg-card px-3 py-2 text-sm font-medium text-ink transition hover:border-ink/25 disabled:opacity-40"
      >
        <Export className="h-4 w-4" aria-hidden />
        Export
        <CaretUp className={cn("h-3 w-3 transition", !open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} aria-hidden />
          <div className="animate-fade-in absolute bottom-full left-0 z-20 mb-2 w-72 rounded-xl border border-line bg-card p-1.5 shadow-ap">
            {OPTIONS.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => void run(o.id)}
                disabled={busy !== null}
                className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition hover:bg-muted disabled:opacity-60"
              >
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white"
                  style={{ background: o.accent }}
                  aria-hidden
                >
                  {busy === o.id ? <SpinnerGap className="h-4 w-4 animate-spin" /> : o.initial}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-ink">{o.label}</span>
                  <span className="block truncate text-xs text-ink-faint">{o.hint}</span>
                </span>
              </button>
            ))}
            {result && (
              <div
                className={cn(
                  "mt-1 rounded-lg px-3 py-2 text-xs",
                  result.kind === "ok" ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900",
                )}
              >
                <p>{result.message}</p>
                {result.url && (
                  <a
                    href={result.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 font-semibold underline"
                  >
                    Open it <ArrowSquareOut className="h-3 w-3" aria-hidden />
                  </a>
                )}
                {result.kind === "connect" && (
                  <Link href="/app/connections" className="mt-1 inline-block font-semibold underline">
                    Go to Connections →
                  </Link>
                )}
              </div>
            )}
            <p className="px-2.5 pb-1 pt-2 text-[10px] text-ink-faint">
              Google & Canva exports use your connected accounts (via Composio).
            </p>
          </div>
        </>
      )}
    </div>
  );
}

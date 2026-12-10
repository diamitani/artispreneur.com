"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import type { HandoffReceipt } from "@/lib/artie/handoffs";

interface TeamDraft { handoffs: HandoffReceipt[]; document: { file_name: string; download_url: string } }
const stageLabel = { lead: "Drafted", review: "Reviewed", delivery: "Combined and saved" } as const;

export function ArtieTeamPreview() {
  const [working, setWorking] = useState(false);
  const [result, setResult] = useState<TeamDraft | null>(null);
  const [error, setError] = useState("");
  const inFlight = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const form = new FormData(event.currentTarget);
    const message = String(form.get("message") ?? "").trim();
    if (message.length < 10) { setError("Add at least 10 characters of context for your press kit."); return; }
    inFlight.current = true;
    setWorking(true);
    setError("");
    setResult(null);
    try {
      const response = await fetch("/api/artie/run", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, skill: "create-an-epk", teamHandoffs: true }),
      });
      const payload = await response.json();
      if (response.status !== 201 || !Array.isArray(payload.handoffs) || typeof payload.document?.download_url !== "string" ||
          !/^\/api\/files\/[a-f0-9-]{36}$/i.test(payload.document.download_url)) {
        setError(response.status === 409 ? "The team preview isn't available in this environment." : "Artie couldn't confirm a completed draft. Check Files before trying again.");
        return;
      }
      setResult(payload);
    } catch {
      setError("Artie couldn't confirm a completed draft. Check Files before trying again.");
    } finally {
      inFlight.current = false;
      setWorking(false);
    }
  }

  return (
    <section aria-labelledby="artie-team-preview-title" className="space-y-4 rounded-2xl border border-current/15 p-5 sm:p-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider">Preview</p>
        <h2 id="artie-team-preview-title" className="mt-1 font-display text-2xl font-semibold">Draft a press kit with Artie’s team</h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed">The EPK Builder drafts, Outreach reviews, and Artie saves one private document to Files. Nothing is sent or posted. No AI credits are used.</p>
      </div>
      <form onSubmit={submit} className="max-w-xl space-y-3" aria-busy={working}>
        <label htmlFor="artie-team-preview-message" className="block text-sm font-semibold">What should the press kit cover?</label>
        <textarea id="artie-team-preview-message" name="message" required minLength={10} maxLength={6000}
          rows={4} placeholder="Artist name, intended audience, music, and verified highlights" disabled={working}
          className="block w-full resize-y rounded-lg border border-current/20 bg-transparent p-3 text-sm focus-visible:outline focus-visible:outline-2" />
        <Button type="submit" disabled={working}>{working ? "Working on your draft…" : "Build a draft"}</Button>
      </form>
      <div aria-live="polite" className="space-y-2 text-sm">
        {working && <p>Artie is waiting for the draft and review to finish.</p>}
        {error && <p role="alert">{error}</p>}
        {result && (
          <div className="space-y-2">
            <p className="font-semibold">Draft saved to Files</p>
            <ol className="list-decimal space-y-1 pl-5">
              {result.handoffs.map((pass) => <li key={pass.stage}>{pass.name}: {stageLabel[pass.stage]}</li>)}
            </ol>
            <a className="inline-block break-words underline underline-offset-4" href={result.document.download_url}>Download {result.document.file_name}</a>
          </div>
        )}
      </div>
    </section>
  );
}

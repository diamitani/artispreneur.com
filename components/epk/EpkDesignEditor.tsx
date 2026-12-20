"use client";
import { useState } from "react";
import type { EpkCompiledPackage } from "@/lib/epk/epk-builder-engine";
import { executeEpkKitPipeline } from "@/lib/epk/epk-kit";
import { FAMILY_OPTIONS, type EpkCreativeBrief } from "@/lib/epk/creative/direction";

const MOOD_LABELS: [string, string][] = [["cinematic", "Cinematic"], ["intimate", "Intimate"], ["electric", "Electric"], ["minimal", "Minimal"], ["modern", "Modern"], ["nocturnal", "Nocturnal (club)"]];
export default function EpkDesignEditor({ pkg, onSave }: { pkg: EpkCompiledPackage; onSave: (pkg: EpkCompiledPackage) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const selected = pkg.creativeDirection?.family || "gold-editorial";
  return <section className="rounded-ap border border-line bg-card p-4">
    <button type="button" onClick={() => setOpen(!open)} className="text-sm font-semibold underline">{open ? "Close art direction" : "Art direction & layout"}</button>
    <p className="mt-2 text-sm text-ink-soft">{FAMILY_OPTIONS.find((f) => f.id === selected)?.name}{pkg.creativeDirection?.density ? `, ${pkg.creativeDirection.density} spacing` : ""}. Same facts, different design. Review every page before sharing.</p>
    {open && <form className="mt-4 space-y-4" onSubmit={async (event) => {
      event.preventDefault(); setBusy(true); setError("");
      const data = new FormData(event.currentTarget);
      const creativeBrief: EpkCreativeBrief = { family: String(data.get("family")) as EpkCreativeBrief["family"], mood: String(data.get("mood")) as EpkCreativeBrief["mood"], focus: String(data.get("focus")) as EpkCreativeBrief["focus"], density: String(data.get("density") || "auto") as EpkCreativeBrief["density"], notes: String(data.get("notes") || "").slice(0, 700) };
      try {
        const rebuilt = await executeEpkKitPipeline({ ...pkg.inputs, creativeBrief }, pkg.templateType);
        await onSave({ ...rebuilt, id: pkg.id, createdAt: pkg.createdAt });
        setOpen(false);
      } catch { setError("Could not save this design. Your previous kit is unchanged. Try again."); }
      finally { setBusy(false); }
    }}>
      <div className="grid gap-3 md:grid-cols-3">{FAMILY_OPTIONS.map((family) => <label key={family.id} className="block rounded-ap border border-line p-3">
        <input type="radio" name="family" value={family.id} defaultChecked={family.id === selected} className="mr-2" />
        <span className="font-semibold">{family.name}</span><span className="mt-2 block text-sm text-ink-soft">{family.description}</span>
      </label>)}</div>
      <label className="block text-sm font-semibold"><input type="radio" name="family" value="auto" className="mr-2" />Choose from my brief</label>
      <div className="grid gap-3 md:grid-cols-2"><label className="text-sm font-medium">Mood<select name="mood" defaultValue={pkg.inputs.creativeBrief?.mood || "cinematic"} className="mt-1 block w-full rounded-ap border border-line bg-white px-3 py-2">{MOOD_LABELS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      <label className="text-sm font-medium">Focus<select name="focus" defaultValue={pkg.inputs.creativeBrief?.focus || "story"} className="mt-1 block w-full rounded-ap border border-line bg-white px-3 py-2"><option value="story">Story</option><option value="catalog">Catalog</option><option value="live">Live shows</option></select></label>
      <label className="text-sm font-medium md:col-span-2">Spacing<select name="density" defaultValue={pkg.inputs.creativeBrief?.density || "auto"} className="mt-1 block w-full rounded-ap border border-line bg-white px-3 py-2"><option value="auto">Auto (from how much you supplied)</option><option value="compact">Compact</option><option value="balanced">Balanced</option><option value="airy">Airy</option></select></label></div>
      <label className="block text-sm font-medium">Review notes<textarea name="notes" maxLength={700} defaultValue={pkg.inputs.creativeBrief?.notes || ""} placeholder="Photo treatment, references and details to check" className="mt-1 block w-full rounded-ap border border-line bg-white px-3 py-2" /></label>
      <p className="text-sm text-ink-soft">Saving updates this private kit without another generation charge. Notes are saved for review, not turned into custom code. PDF export runs bounded layout checks, up to two fit revisions. That does not replace reviewing the actual pages.</p>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={busy} className="rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Building design..." : "Save design & rebuild draft"}</button>
    </form>}
  </section>;
}

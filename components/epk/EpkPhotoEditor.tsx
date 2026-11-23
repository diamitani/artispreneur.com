"use client";
import { useState } from "react";
import type { EpkCompiledPackage } from "@/lib/epk/epk-builder-engine";
import { executeEpkKitPipeline } from "@/lib/epk/epk-kit";

export default function EpkPhotoEditor({ pkg, onSave }: { pkg: EpkCompiledPackage; onSave: (pkg: EpkCompiledPackage) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return <section className="rounded-ap border border-line bg-card p-4">
    <button type="button" onClick={() => setOpen(!open)} className="text-sm font-semibold underline">{open ? "Close photo editor" : "Edit photos & release artwork"}</button>
    {open && <form className="mt-4 space-y-3" onSubmit={async (event) => {
      event.preventDefault(); setBusy(true); setError("");
      const form = new FormData(event.currentTarget);
      const url = (key: string) => String(form.get(key) || "").trim();
      const keys = ["hero", "bio", ...(pkg.inputs.releases || []).map((_, i) => `cover-${i}`)];
      if (keys.some((key) => { const value = url(key); if (!value) return false; try { return new URL(value).protocol !== "https:"; } catch { return true; } })) {
        setError("Use full HTTPS image links, or leave a field blank."); setBusy(false); return;
      }
      try {
        const inputs = { ...pkg.inputs, heroImageUrl: url("hero"), bioImageUrl: url("bio"), photoUrls: [...(url("hero") ? [url("hero")] : []), ...(pkg.inputs.photoUrls || []).filter((p) => p !== pkg.inputs.heroImageUrl)], releases: (pkg.inputs.releases || []).map((r, i) => ({ ...r, coverUrl: url(`cover-${i}`) })) };
        const rebuilt = await executeEpkKitPipeline(inputs, pkg.templateType);
        await onSave({ ...rebuilt, id: pkg.id, createdAt: pkg.createdAt });
        setOpen(false);
      } catch { setError("Could not save the photo update. Your previous saved kit is unchanged. Try again."); }
      finally { setBusy(false); }
    }}>
      <p className="text-sm text-ink-soft">Use photos and artwork you have permission to share. Your bio, releases and facts stay the same. Saving updates this private draft, not a published page.</p>
      {[{ name: "hero", label: "Press photo (hero)", value: pkg.inputs.heroImageUrl }, { name: "bio", label: "About photo", value: pkg.inputs.bioImageUrl }, ...(pkg.inputs.releases || []).map((r, i) => ({ name: `cover-${i}`, label: `${r.title} artwork`, value: r.coverUrl }))].map((field) => <label key={field.name} className="block text-sm font-medium text-ink">{field.label}
        <input type="url" name={field.name} defaultValue={field.value || ""} placeholder="https://..." className="mt-1 block w-full rounded-ap border border-line bg-white px-3 py-2 text-sm" />
      </label>)}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={busy} className="rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving photos..." : "Save photos & rebuild draft"}</button>
    </form>}
  </section>;
}

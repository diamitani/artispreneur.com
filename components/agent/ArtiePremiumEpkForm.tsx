"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";

const endpoint = "/api/artie/epk";
const urlShape = /^\/api\/artie\/epk\/[a-f0-9-]{36}\/(html|pdf)$/i;
const fieldClass = "block w-full rounded-lg border border-current/25 bg-transparent p-2 text-sm";
type Result = { htmlUrl: string; pdfUrl: string; teamComplete: boolean };

async function preparePhoto(file: File) {
  if (file.type !== "image/jpeg" || file.size === 0 || file.size > 15_000_000) throw new Error("invalid JPEG");
  const image = await createImageBitmap(file);
  try {
    if (image.width < 430 || image.height < 280 || image.width * image.height > 35_000_000) throw new Error("JPEG too small");
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    for (const max of [1600, 1300, 1050, 850]) {
      const scale = Math.min(1, Math.max(max / Math.max(image.width, image.height), 430 / image.width, 280 / image.height));
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      for (const q of [0.9, 0.8, 0.68]) {
        const data = canvas.toDataURL("image/jpeg", q);
        if (data.length <= 213_300) return data;
      }
    }
    throw new Error("JPEG too large after optimization");
  } finally { image.close(); }
}

export function ArtiePremiumEpkForm() {
  const [working, setWorking] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [issues, setIssues] = useState<string[]>([]);
  const inFlight = useRef(false);
  const [photoCount, setPhotoCount] = useState(4);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setWorking(true);
    setResult(null);
    setIssues([]);
    const fields = new FormData(event.currentTarget);
    const value = (name: string) => String(fields.get(name) ?? "").trim();
    try {
      const brief = await parseIntake();
      const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(brief) });
      const payload = await response.json();
      if (response.status === 201 && payload.status === "review_required" && urlShape.test(payload.htmlUrl) && urlShape.test(payload.pdfUrl)) {
        setResult({ htmlUrl: payload.htmlUrl, pdfUrl: payload.pdfUrl, teamComplete: Array.isArray(payload.handoffs) && payload.handoffs.some((stage: { specialistId?: string; operation?: string }) => stage.specialistId === "day-to-day-manager" && stage.operation === "render_and_save_private_pair") });
      } else if (payload.status === "needs_input" && Array.isArray(payload.pending)) {
        setIssues(payload.pending);
      } else if (payload.error === "invalid_brief" && Array.isArray(payload.fields)) {
        setIssues(payload.fields.map((field: string) => `Check ${field || "the briefing fields"}.`));
      } else {
        setIssues([{ 401: "Sign in to make a private kit.", 404: "This preview is not available here.", 413: "The kit is too large. Try smaller JPEGs.", 429: "Wait a couple of minutes before trying again." }[response.status] ?? "Artie couldn't finish the kit. No link was issued."]);
      }
    } catch (error) {
      setIssues([error instanceof IntakeError ? error.message : "Artie couldn't confirm a completed kit."]);
    } finally {
      inFlight.current = false;
      setWorking(false);
    }

    async function parseIntake() {
      function rows(name: string, width: number) {
        return value(name).split(/\r?\n/).filter(line => line.trim()).map((line, i) => {
          const cells = line.split("|").map(cell => cell.trim());
          if (cells.length !== width || cells.some(cell => !cell)) throw new IntakeError(`${name}, line ${i + 1}: use ${width} fields separated by |.`);
          return cells;
        });
      }
      const releases = rows("Releases", 4).map(([date, title, type, source]) => ({ ...(date.length === 4 ? { year: date } : { date }), title, type, source }));
      const links = rows("Links", 3).map(([kind, label, url]) => ({ kind, label, url }));
      const proof = rows("Proof", 5).map(([kind, date, label, value, source]) => ({ kind, date, label, value, source }));
      const press = rows("Press", 4).map(([date, outlet, title, source]) => ({ date, outlet, title, source }));
      const photos = [];
      for (let i = 0; i < photoCount; i++) {
        const file = fields.get(`photo-${i}`);
        if (!(file instanceof File)) throw new IntakeError(`Photo ${i + 1}: choose a JPEG.`);
        let data: string;
        try { data = await preparePhoto(file); } catch { throw new IntakeError(`Photo ${i + 1}: use a JPEG under 15 MB and at least 430 × 280 pixels.`); }
        if (!data.startsWith("data:image/jpeg;base64,")) throw new IntakeError(`Photo ${i + 1}: choose a JPEG.`);
        photos.push({ data, alt: value(`alt-${i}`), source: value(`source-${i}`), credit: value(`credit-${i}`), kind: i < 2 ? "press-photo" : value(`kind-${i}`), approvedForKit: fields.has("approved"), crop: Number(value(`crop-${i}`)) });
      }
      return { asOf: value("asOf"), audience: value("audience"), artist: { name: value("name"), identity: value("identity"), location: value("location"), genre: value("genre"), booking: value("booking"), bio: value("bio").split(/\n\s*\n/).map(p => p.trim()), bioSource: value("bioSource") }, photos, releases, links, proof, press };
    }
  }

  return <section aria-labelledby="artie-premium-title" className="space-y-4 rounded-2xl border border-current/15 p-5 sm:p-6">
    <div><p className="text-xs font-semibold uppercase tracking-wider">Private preview</p><h2 id="artie-premium-title" className="mt-1 font-display text-2xl font-semibold">Build a press kit with Artie</h2><p className="max-w-xl text-sm">Use your verified facts and approved photos to make one kit. The HTML and PDF are for your review. Nothing is published, and no AI credits are used.</p></div>
    <form onSubmit={submit} aria-busy={working}>
      <fieldset disabled={working} className="space-y-4">
        <legend className="sr-only">Press kit intake</legend>
        <div className="grid gap-3 sm:grid-cols-2">{[
          ["name", "Artist name", "text"], ["identity", "One-line positioning", "text"], ["location", "Based in", "text"], ["genre", "Genre", "text"], ["booking", "Booking email", "email"], ["bioSource", "Bio source URL", "url"], ["asOf", "Date the facts were checked", "date"],
        ].map(([name, label, type]) => <label className="space-y-1 text-sm" key={name}><span>{label}</span><input name={name} type={type} className={fieldClass} required maxLength={type === "text" ? 130 : undefined} /></label>)}
          <label className="space-y-1 text-sm"><span>Audience</span><select name="audience" className={fieldClass}>{["general", "booking", "media", "brand"].map(a => <option key={a}>{a}</option>)}</select></label>
        </div>
        <label className="block space-y-1 text-sm"><span>Artist-approved bio (two or more paragraphs, separated by a blank line)</span><textarea name="bio" className={fieldClass} rows={5} required /></label>
        <p className="text-sm font-semibold">Choose four or five distinct JPEGs</p>
        <p className="text-sm">Use JPEGs under 15 MB and at least 430 × 280 pixels. Artie optimizes them for the kit. Start with a cover photo and a different press portrait.</p>
        {Array.from({ length: photoCount }, (_, i) => <fieldset key={i} className="grid gap-2 rounded-lg border border-current/20 p-3 sm:grid-cols-2">
          <legend className="px-1 text-sm">{i === 0 ? "Cover photo" : i === 1 ? "Second press portrait" : `Gallery image ${i - 1}`}</legend>
          <label className="space-y-1 text-sm"><span>JPEG</span><input name={`photo-${i}`} type="file" accept="image/jpeg" required className={fieldClass} /></label>
          <label className="space-y-1 text-sm"><span>Alt text</span><input name={`alt-${i}`} maxLength={130} required className={fieldClass} /></label>
          <label className="space-y-1 text-sm"><span>Credit</span><input name={`credit-${i}`} maxLength={130} required className={fieldClass} /></label>
          <label className="space-y-1 text-sm"><span>Source URL</span><input name={`source-${i}`} type="url" required className={fieldClass} /></label>
          <label className="space-y-1 text-sm"><span>Vertical crop focus (0 top, 100 bottom)</span><input name={`crop-${i}`} type="number" min={0} max={100} defaultValue={50} required className={fieldClass} /></label>
          {i > 1 && <label className="space-y-1 text-sm"><span>Image type</span><select name={`kind-${i}`} className={fieldClass}><option value="press-photo">Press photo</option><option value="release-art">Release artwork</option></select></label>}
        </fieldset>)}
        <Button type="button" variant="secondary" onClick={() => setPhotoCount(n => n === 4 ? 5 : 4)}>{photoCount === 4 ? "Add fifth image" : "Remove fifth image"}</Button>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="approved" required /> I have approval to use these images in this kit.</label>
        {[
          ["Releases", "Date (YYYY-MM-DD or YYYY) | Title | Type | HTTPS source", true],
          ["Links", "music, social, or site | Label | HTTPS URL", true],
          ["Proof", "audience or career | YYYY-MM-DD | Label | Value | HTTPS source", false],
          ["Press", "YYYY-MM-DD | Outlet | Title | HTTPS source", false],
        ].map(([name, hint, required]) => <label key={String(name)} className="block space-y-1 text-sm"><span>{name} (one per line)</span><span className="block text-xs">{hint}</span><textarea name={String(name)} className={fieldClass} rows={3} required={Boolean(required)} /></label>)}
        <p className="text-sm">Add dated proof or press coverage. Include at least two releases, one with a full date, and one music link.</p>
        <Button type="submit" disabled={working}>{working ? "Building your kit…" : "Build private kit"}</Button>
      </fieldset>
    </form>
    <div aria-live="polite" className="space-y-2 text-sm">
      {!!issues.length && <ul role="alert" className="list-disc pl-5">{issues.map(issue => <li key={issue}>{issue}</li>)}</ul>}
      {result && <div className="space-y-2"><p className="font-semibold">Review required. Nothing was published.</p>{result.teamComplete && <p>The EPK desk organized the brief, Outreach checked the evidence, and Artie saved the private pair.</p>}<p>Check facts and image crops before sharing. These private links expire after seven days.</p><p className="flex gap-5"><a className="underline" href={result.pdfUrl}>Download PDF</a><a className="underline" href={result.htmlUrl}>Download HTML</a></p></div>}
    </div>
  </section>;
}
class IntakeError extends Error {}

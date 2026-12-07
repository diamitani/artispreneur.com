"use client";
import { useEffect, useState } from "react";
import { MemoizedMarkdown } from "./Markdown";

/** Old text-only history keeps an EPK id, so recover its card from owned saved state. */
export default function AssistantText({ text }: { text: string }) {
  const id = /\bepk-\d+-[a-z0-9]+\b/.exec(text)?.[0];
  const [saved, setSaved] = useState<{ id: string; artist: string } | null>(null);
  useEffect(() => {
    setSaved(null);
    if (!id) return;
    let live = true;
    void fetch("/api/epk/packages", { cache: "no-store" }).then(async (r) => {
      if (!r.ok) return;
      const data = await r.json();
      const pkg = data.packages?.find((p: { id: string }) => p.id === id);
      if (live && pkg?.pdfPrintableHtml) setSaved({ id: pkg.id, artist: pkg.inputs?.artistName || "Your" });
    }).catch(() => {});
    return () => { live = false; };
  }, [id]);
  return <><MemoizedMarkdown text={text} />{saved && <section aria-label="Saved EPK" className="my-3 rounded-xl border border-line bg-white p-4 text-sm">
    <p className="font-semibold">{saved.artist} EPK saved</p>
    <p className="mt-1 text-ink-soft">Open the current saved draft. PDF export is now available, even if the older reply above reported a failed export.</p>
    <div className="mt-3 flex flex-wrap gap-3">
      <a className="font-semibold underline" href={`/app/epk?epk=${encodeURIComponent(saved.id)}`}>Open designed EPK</a>
      <a className="font-semibold underline" href={`/api/epk/packages/${encodeURIComponent(saved.id)}/pdf?view=general`}>Download PDF</a>
    </div>
  </section>}</>;
}

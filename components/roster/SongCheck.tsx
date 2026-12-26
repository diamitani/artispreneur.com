"use client";

import { useId, useState } from "react";
import { artistActions, songGaps, type RosterSong } from "@/lib/roster/model";

/**
 * The roster's own check, run on one song the visitor describes. It uses the
 * same rules as the dashboard (lib/roster/model.ts). Nothing is saved or sent.
 */
export function SongCheck() {
  const id = useId();
  const [title, setTitle] = useState("");
  const [isrc, setIsrc] = useState(false);
  const [publishing, setPublishing] = useState("");
  const [master, setMaster] = useState("");
  const [signed, setSigned] = useState(false);
  const [checked, setChecked] = useState(false);

  const song: RosterSong = {
    title: title.trim() || "Your song", isrc: isrc ? "saved" : null, status: "released",
    splits: publishing || master ? [{ publishing: Number(publishing) || 0, master: Number(master) || 0, status: signed ? "signed" : "draft" }] : [],
  };
  const actions = artistActions({ id: "visitor", name: "there" }, { catalog: [song], royalties: null, contracts: null }, "");
  const complete = songGaps(song).length === 0;
  const field = "mt-1 block h-11 w-full rounded-xl border border-line bg-white px-3 text-base text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:text-sm";

  return (
    <form onSubmit={(e) => { e.preventDefault(); setChecked(true); }} className="rounded-[20px] border border-line bg-white p-6 shadow-ap-lg sm:p-7">
      <h2 className="font-display text-2xl font-bold text-ink">Check one song now</h2>
      <p className="mt-1 text-sm text-ink-soft">Pick a released song and answer from memory. Nothing is saved.</p>
      <div className="mt-5 space-y-4 text-sm">
        <label className="block font-semibold text-ink" htmlFor={`${id}-t`}>Song title
          <input id={`${id}-t`} className={field} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} autoComplete="off" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block font-semibold text-ink" htmlFor={`${id}-p`}>Publishing splits, total %
            <input id={`${id}-p`} className={field} type="number" inputMode="decimal" min={0} max={1000} step="any" value={publishing} onChange={(e) => setPublishing(e.target.value)} />
          </label>
          <label className="block font-semibold text-ink" htmlFor={`${id}-m`}>Master splits, total %
            <input id={`${id}-m`} className={field} type="number" inputMode="decimal" min={0} max={1000} step="any" value={master} onChange={(e) => setMaster(e.target.value)} />
          </label>
        </div>
        <p className="text-xs text-ink-soft">Leave both blank if nobody wrote the splits down.</p>
        <label className="flex items-center gap-3 text-ink"><input type="checkbox" className="h-5 w-5 accent-[var(--ap-brand)]" checked={signed} onChange={(e) => setSigned(e.target.checked)} />Everyone signed the splits</label>
        <label className="flex items-center gap-3 text-ink"><input type="checkbox" className="h-5 w-5 accent-[var(--ap-brand)]" checked={isrc} onChange={(e) => setIsrc(e.target.checked)} />I have the ISRC code</label>
      </div>
      <button type="submit" className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-xl bg-ink px-5 text-sm font-semibold text-white transition hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2">Check this song</button>
      <div aria-live="polite">
        {checked && (
          <div className="mt-5 border-t border-line pt-5">
            {complete ? (
              <p className="text-sm font-semibold text-ink">This song&apos;s paperwork is complete. Now do the same for the rest of the roster.</p>
            ) : (
              <>
                <p className="text-sm font-semibold text-ink">Fix in this order</p>
                <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-ink-soft marker:font-semibold marker:text-brand">
                  {actions.map((a) => <li key={a.kind}><span className="font-semibold text-ink">{a.title}</span><br />{a.detail}</li>)}
                </ol>
              </>
            )}
          </div>
        )}
      </div>
    </form>
  );
}

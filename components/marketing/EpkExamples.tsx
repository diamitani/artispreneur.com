"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { ArrowSquareOut, X } from "@phosphor-icons/react";

export interface EpkExample {
  name: string;
  tag: string;
  blurb: string;
  thumb: string;
  pdf: string;
}

export const EPK_EXAMPLES: EpkExample[] = [
  {
    name: "Meriwether",
    tag: "Pop, country influences · Long Island, NY",
    blurb: "New single More Than A Memory out Nov 27.",
    thumb: "/epk-showcase/thumb-meriwether-epk.jpg",
    pdf: "/epk-showcase/pdf/meriwether-epk.pdf",
  },
  {
    name: "Luh Kel",
    tag: "Hip-hop & R&B · St. Louis, MO",
    blurb: "RIAA Platinum single Wrong. 1B+ YouTube views.",
    thumb: "/epk-showcase/thumb-luh-kel-epk.jpg",
    pdf: "/epk-showcase/pdf/luh-kel-epk.pdf",
  },
  {
    name: "Pat Dia",
    tag: "Hip-hop, lo-fi, alternative · Chicago, IL",
    blurb: "Producer and songwriter, built from the beat up.",
    thumb: "/epk-showcase/thumb-pat-dia-epk.jpg",
    pdf: "/epk-showcase/pdf/pat-dia_epk_general.pdf",
  },
];

/** Three real example EPKs; each card opens the full PDF in a popup. */
export default function EpkExamples() {
  const [open, setOpen] = useState<EpkExample | null>(null);

  const close = useCallback(() => setOpen(null), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, close]);

  return (
    <>
      <div className="mt-14 grid gap-5 md:grid-cols-3">
        {EPK_EXAMPLES.map((ex) => (
          <button
            key={ex.name}
            type="button"
            onClick={() => setOpen(ex)}
            className="hv-reveal group flex flex-col overflow-hidden rounded-[24px] border border-[color:var(--hv-line)] bg-[color:var(--hv-card)] text-left transition-transform hover:-translate-y-1 hover:shadow-ap-xl"
          >
            <span className="relative block aspect-[3/4] w-full overflow-hidden">
              <Image
                src={ex.thumb}
                alt={`${ex.name} EPK cover`}
                fill
                sizes="(min-width: 768px) 33vw, 100vw"
                className="object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </span>
            <span className="flex flex-1 flex-col p-6">
              <span className="font-display text-2xl text-[color:var(--hv-ink)]">{ex.name}</span>
              <span className="mt-1 text-xs font-semibold uppercase tracking-[0.14em] text-brand">{ex.tag}</span>
              <span className="mt-3 flex-1 text-sm leading-relaxed text-[color:var(--hv-ink-soft)]">{ex.blurb}</span>
              <span className="mt-5 inline-flex items-center gap-2 border-t border-[color:var(--hv-line)] pt-4 text-xs font-bold text-brand">
                Read the EPK <ArrowSquareOut className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </span>
          </button>
        ))}
      </div>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${open.name} EPK`}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-3 sm:p-6"
          onClick={close}
        >
          <div
            className="flex h-full max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-[color:var(--hv-card)] shadow-ap-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[color:var(--hv-line)] px-4 py-3">
              <p className="font-display text-lg text-[color:var(--hv-ink)]">{open.name} · EPK</p>
              <div className="flex items-center gap-2">
                <a
                  href={open.pdf}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--hv-line)] px-3 py-1.5 text-xs font-bold text-[color:var(--hv-ink)] transition-colors hover:border-[color:var(--hv-ink)]"
                >
                  Open full PDF <ArrowSquareOut className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Close"
                  className="grid h-8 w-8 place-items-center rounded-full border border-[color:var(--hv-line)] text-[color:var(--hv-ink)] transition-colors hover:border-[color:var(--hv-ink)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <iframe title={`${open.name} EPK PDF`} src={open.pdf} className="h-full w-full flex-1 bg-white" />
          </div>
        </div>
      ) : null}
    </>
  );
}

"use client";

import Link from "next/link";
import Image from "next/image";
import { useRef, useState, type KeyboardEvent } from "react";
import { ArrowRight } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { EPK_EXAMPLES } from "@/components/marketing/EpkExamples";

export type ProductTab = {
  id: string;
  label: string;
  title: string;
  blurb: string;
  link: { href: string; label: string };
  examples?: boolean;
  cards: Array<{ slug: string; name: string; tagline: string; price: string; deliverables: string[]; href: string }>;
};

/** Tabs (WAI-ARIA tabs pattern). All panels stay in the DOM so the content is crawlable; the first shows without JavaScript. */
export function ProductTabs({ tabs }: { tabs: ProductTab[] }) {
  const [active, setActive] = useState(0);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const go = (i: number) => {
    const n = (i + tabs.length) % tabs.length;
    setActive(n);
    refs.current[n]?.focus();
  };
  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(i + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); go(i - 1); }
    else if (e.key === "Home") { e.preventDefault(); go(0); }
    else if (e.key === "End") { e.preventDefault(); go(tabs.length - 1); }
  };

  return (
    <div className="mt-12">
      <div role="tablist" aria-label="Artispreneur products" className="mx-auto flex max-w-4xl flex-wrap justify-center gap-2">
        {tabs.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => { refs.current[i] = el; }}
            type="button"
            role="tab"
            id={`prod-tab-${t.id}`}
            aria-selected={i === active}
            aria-controls={`prod-panel-${t.id}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(e) => onKey(e, i)}
            className={cn(
              "min-h-11 rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
              i === active ? "border-transparent bg-brand text-white shadow-ap-brand" : "border-[color:var(--hv-line)] bg-white text-ink-soft hover:text-ink",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tabs.map((t, i) => (
        <div key={t.id} role="tabpanel" id={`prod-panel-${t.id}`} aria-labelledby={`prod-tab-${t.id}`} hidden={i !== active} className="mt-10">
          <div className="mx-auto max-w-2xl text-center">
            <h3 className="font-display text-3xl text-[color:var(--hv-ink)]">{t.title}</h3>
            <p className="mt-3 text-[color:var(--hv-ink-soft)]">{t.blurb}</p>
            <Link href={t.link.href} className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-brand hover:underline">
              {t.link.label} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <ul className={cn("mt-10 grid gap-5", t.cards.length === 1 ? "mx-auto max-w-md" : t.cards.length === 2 ? "mx-auto max-w-3xl sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3")}>
            {t.cards.map((c) => (
              <li key={c.slug}>
                <Link href={c.href} className="ap-card ap-card-interactive group flex h-full flex-col p-6">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-display text-xl text-[color:var(--hv-ink)]">{c.name}</h4>
                    <span className="rounded-full bg-muted px-2.5 py-1 text-sm font-bold tabular-nums text-ink">{c.price}</span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[color:var(--hv-ink-soft)]">{c.tagline}</p>
                  <ul className="mt-4 flex-1 list-disc space-y-0.5 pl-5 text-sm text-[color:var(--hv-ink)]">
                    {c.deliverables.map((d) => (<li key={d}>{d}</li>))}
                  </ul>
                  <span className="mt-5 inline-flex items-center gap-1.5 border-t border-[color:var(--hv-line)] pt-4 text-xs font-bold text-brand">
                    Open playbook <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {t.examples && (
            <div className="mt-10">
              <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-brand">Real example EPKs</p>
              <ul className="mt-5 grid gap-5 sm:grid-cols-3">
                {EPK_EXAMPLES.map((e) => (
                  <li key={e.name}>
                    <a href={e.pdf} target="_blank" rel="noopener noreferrer" className="ap-card ap-card-interactive flex h-full flex-col overflow-hidden">
                      <Image src={e.thumb} alt={`${e.name} EPK cover`} width={640} height={800} className="h-56 w-full object-cover object-top" />
                      <span className="p-4">
                        <span className="block font-display text-lg text-[color:var(--hv-ink)]">{e.name}</span>
                        <span className="block text-xs text-[color:var(--hv-ink-soft)]">{e.tag}</span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

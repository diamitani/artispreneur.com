"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { ProductExplainer } from "@/lib/marketing/next-products";

export interface ExplorerProduct {
  name: string; short: string; title: string; body: string;
  points: string[]; cta: string; href: string; explainers: ProductExplainer[];
}

/**
 * Tab system across the top, answer panel directly under it. No scrolling
 * down a left rail to click, then back up to read. Tabs stick while the
 * panel is in view, scroll sideways on mobile, and take arrow keys.
 * Every service carries a plain language lightbox explainer.
 */
export default function ProductExplorer({ products }: { products: ExplorerProduct[] }) {
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState<ProductExplainer | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const p = products[active];

  useEffect(() => {
    if (!lightbox) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setLightbox(null); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [lightbox]);

  const onTabKey = (e: React.KeyboardEvent) => {
    const last = products.length - 1;
    let next: number | null = null;
    if (e.key === "ArrowRight") next = active === last ? 0 : active + 1;
    if (e.key === "ArrowLeft") next = active === 0 ? last : active - 1;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = last;
    if (next === null) return;
    e.preventDefault();
    setActive(next);
    tabRefs.current[next]?.focus();
    tabRefs.current[next]?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  return (
    <div className="explorer">
      <div className="tabs" role="tablist" aria-label="Products" onKeyDown={onTabKey}>
        {products.map((product, i) => (
          <button key={product.name} type="button" role="tab" id={`explorer-tab-${i}`}
            aria-selected={i === active} aria-controls="explorer-panel"
            tabIndex={i === active ? 0 : -1}
            ref={(el) => { tabRefs.current[i] = el; }}
            className="tab" onClick={() => setActive(i)}>
            <strong>{product.name}</strong>
            <span>{product.short}</span>
          </button>
        ))}
      </div>
      <div className="panel" role="tabpanel" id="explorer-panel" aria-labelledby={`explorer-tab-${active}`}>
        <div className="num">0{active + 1} / 0{products.length}{active === 0 ? " · Start here" : ""}</div>
        <h3>{p.title}</h3>
        <p>{p.body}</p>
        <ul>{p.points.map((point) => <li key={point}>{point}</li>)}</ul>
        <div className="panel-actions">
          <Link className="btn btn-gold" href={p.href}>{p.cta}</Link>
          {p.explainers.map((ex) => (
            <button key={ex.question} type="button" className="btn btn-light" onClick={() => setLightbox(ex)}>
              {ex.question}
            </button>
          ))}
        </div>
      </div>
      {lightbox && (
        <div className="lightbox-backdrop" onClick={() => setLightbox(null)}>
          <div className="lightbox" role="dialog" aria-modal="true" aria-label={lightbox.question}
            onClick={(e) => e.stopPropagation()}>
            <button type="button" className="lightbox-close" ref={closeRef}
              aria-label="Close" onClick={() => setLightbox(null)}>×</button>
            <p className="kicker">Plain language</p>
            <h3>{lightbox.question}</h3>
            <p>{lightbox.what}</p>
            <h4>Who needs it</h4><p>{lightbox.who}</p>
            <h4>What you get</h4><p>{lightbox.get}</p>
            <h4>What it costs</h4><p>{lightbox.price}</p>
            <Link className="btn btn-gold" href={p.href} onClick={() => setLightbox(null)}>{p.cta}</Link>
          </div>
        </div>
      )}
    </div>
  );
}

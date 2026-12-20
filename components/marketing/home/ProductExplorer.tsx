"use client";

import { useState } from "react";
import Link from "next/link";

export interface ExplorerProduct {
  name: string;
  short: string;
  title: string;
  body: string;
  points: string[];
  cta: string;
  href: string;
}

export default function ProductExplorer({ products }: { products: ExplorerProduct[] }) {
  const [active, setActive] = useState(0);
  const p = products[active];
  return (
    <div className="explorer">
      <div className="tabs" role="tablist" aria-label="Products">
        {products.map((product, i) => (
          <button
            key={product.name}
            type="button"
            role="tab"
            aria-selected={i === active}
            className="tab"
            onClick={() => setActive(i)}
          >
            <strong>{product.name}</strong>
            <span>{product.short}</span>
          </button>
        ))}
      </div>
      <div className="panel" role="tabpanel">
        <div className="num">
          0{active + 1} / 0{products.length}
        </div>
        <h3>{p.title}</h3>
        <p>{p.body}</p>
        <ul>
          {p.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
        <Link className="btn btn-gold" href={p.href}>
          {p.cta}
        </Link>
      </div>
    </div>
  );
}

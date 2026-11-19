"use client";

import { useState } from "react";
import { Plus } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

export function HomeFaq({ items }: { items: Array<{ q: string; a: string }> }) {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="divide-y divide-[color:var(--hv-line)] rounded-[24px] border border-[color:var(--hv-line)] bg-[color:var(--hv-card)]">
      {items.map((item, i) => {
        const on = open === i;
        const id = `home-faq-${i}`;
        return (
          <div key={item.q}>
            <button
              type="button"
              aria-expanded={on}
              aria-controls={id}
              onClick={() => setOpen(on ? null : i)}
              className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left sm:px-7"
            >
              <span className="font-display text-lg text-[color:var(--hv-ink)] sm:text-xl">{item.q}</span>
              <span
                className={cn(
                  "grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[color:var(--hv-line)] transition-all",
                  on && "rotate-45 border-brand bg-brand text-white",
                )}
              >
                <Plus className="h-4 w-4" />
              </span>
            </button>
            {on && (
              <p id={id} className="px-5 pb-6 text-sm leading-relaxed text-[color:var(--hv-ink-soft)] sm:px-7 sm:text-base">
                {item.a}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

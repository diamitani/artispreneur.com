import Link from "next/link";
import type { DocBlock } from "@/lib/docs/content";

export function DocBody({ blocks }: { blocks: DocBlock[] }) {
  return (
    <div className="space-y-4 text-[15px] leading-relaxed text-ink-soft">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "p":
            return <p key={i}>{b.text}</p>;
          case "h":
            return (
              <h2 key={i} className="pt-4 font-display text-lg font-semibold text-ink">
                {b.text}
              </h2>
            );
          case "steps":
            return (
              <ol key={i} className="space-y-3">
                {b.items.map((t, n) => (
                  <li key={n} className="flex gap-3">
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold text-ink">{n + 1}</span>
                    <span>{t}</span>
                  </li>
                ))}
              </ol>
            );
          case "list":
            return (
              <ul key={i} className="list-disc space-y-1.5 pl-5 marker:text-ink-faint">
                {b.items.map((t, n) => (
                  <li key={n}>{t}</li>
                ))}
              </ul>
            );
          case "note":
            return (
              <p key={i} className="rounded-ap border border-line bg-muted px-4 py-3 text-sm text-ink-soft">
                {b.text}
              </p>
            );
          case "link":
            return b.external ? (
              <p key={i}>
                <a href={b.href} target="_blank" rel="noreferrer" className="font-semibold text-brand hover:underline">
                  {b.label} ↗
                </a>
              </p>
            ) : (
              <p key={i}>
                <Link href={b.href} className="font-semibold text-brand hover:underline">
                  {b.label} →
                </Link>
              </p>
            );
        }
      })}
    </div>
  );
}

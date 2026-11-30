"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Lightning, MagnifyingGlass } from "@phosphor-icons/react";
import { IA_SECTIONS, SETTINGS_LINK } from "@/lib/ia";
import { cn } from "@/lib/utils";

export interface PaletteSkill {
  slug: string;
  name: string;
  tagline: string;
  runHref: string;
}

interface Entry {
  key: string;
  label: string;
  hint: string;
  href: string;
  group: "Go to" | "Run a playbook";
}

/**
 * ⌘K / Ctrl+K command palette: jump anywhere in the IA or start a skill.
 * Keyboard-first: ↑ ↓ to move, Enter to open, Esc to close.
 */
export function CommandPalette({
  open,
  onClose,
  skills,
}: {
  open: boolean;
  onClose: () => void;
  skills: PaletteSkill[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const entries = useMemo<Entry[]>(() => {
    const pages: Entry[] = IA_SECTIONS.flatMap((s) =>
      s.links.map((l) => ({
        key: `p-${s.id}-${l.href}`,
        label: l.label === "Overview" || l.label === "Today" || l.label === "All outputs" || l.label === "Skills" || l.label === "All agents"
          ? s.label
          : `${s.label} · ${l.label}`,
        hint: l.description,
        href: l.href,
        group: "Go to" as const,
      })),
    );
    pages.push({ key: "p-settings", label: SETTINGS_LINK.label, hint: SETTINGS_LINK.description, href: SETTINGS_LINK.href, group: "Go to" });
    const runs: Entry[] = skills.map((s) => ({
      key: `s-${s.slug}`,
      label: s.name,
      hint: s.tagline,
      href: s.runHref,
      group: "Run a playbook" as const,
    }));
    return [...pages, ...runs];
  }, [skills]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.filter((e) => e.group === "Go to").concat(entries.filter((e) => e.group === "Run a playbook").slice(0, 6));
    return entries.filter((e) => `${e.label} ${e.hint}`.toLowerCase().includes(q)).slice(0, 14);
  }, [entries, query]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => setIndex(0), [query]);

  if (!open) return null;

  const go = (entry: Entry | undefined) => {
    if (!entry) return;
    onClose();
    router.push(entry.href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndex((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(results[index]);
    } else if (e.key === "Escape") {
      onClose();
    }
  };

  let lastGroup = "";

  return (
    <div className="fixed inset-0 z-[1000] flex items-start justify-center bg-[rgba(26,26,26,0.45)] px-4 pt-[12vh] backdrop-blur-sm" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search and jump"
        className="animate-fade-in w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-card shadow-ap-xl"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <MagnifyingGlass className="h-5 w-5 text-ink-faint" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages or skills…"
            aria-label="Search pages or skills"
            className="h-14 w-full bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-faint"
          />
          <kbd className="hidden rounded border border-line px-1.5 py-0.5 text-[11px] text-ink-faint sm:block">Esc</kbd>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2" role="listbox" aria-label="Results">
          {results.length === 0 && <li className="px-3 py-8 text-center text-sm text-ink-soft">No matches. Try “EPK”, “split sheet” or “catalog”.</li>}
          {results.map((entry, i) => {
            const header = entry.group !== lastGroup ? entry.group : null;
            lastGroup = entry.group;
            return (
              <li key={entry.key} role="option" aria-selected={i === index}>
                {header && <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">{header}</p>}
                <button
                  type="button"
                  onMouseEnter={() => setIndex(i)}
                  onClick={() => go(entry)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                    i === index ? "bg-muted" : "hover:bg-muted",
                  )}
                >
                  <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line bg-card", entry.group === "Run a playbook" ? "text-brand" : "text-ink-soft")}>
                    {entry.group === "Run a playbook" ? <Lightning className="h-4 w-4" weight="fill" /> : <ArrowRight className="h-4 w-4" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-ink">{entry.label}</span>
                    <span className="block truncate text-xs text-ink-soft">{entry.hint}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

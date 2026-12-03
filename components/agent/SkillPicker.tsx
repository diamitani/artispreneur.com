"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Plus, X, MagnifyingGlass, UserCircle } from "@phosphor-icons/react";

export interface PickerSkill {
  slug: string;
  name: string;
  tagline: string;
  category: string;
  minutes: number;
}

export interface PickerSpecialist {
  kind: string;
  name: string;
  tagline: string;
}

interface SkillPickerProps {
  /** Currently attached skill slugs; the adapter reads this on send. */
  selected: string[];
  onChange: (slugs: string[]) => void;
  /** Currently attached team specialist (desk kind), if any. */
  specialist: string | null;
  onSpecialistChange: (kind: string | null) => void;
}

/**
 * The + menu: attach a team specialist or catalog skills to the next chat
 * message. Selections show as removable chips inline in the composer,
 * Claude-style.
 */
export default function SkillPicker({ selected, onChange, specialist, onSpecialistChange }: SkillPickerProps) {
  const [open, setOpen] = useState(false);
  const [skills, setSkills] = useState<PickerSkill[] | null>(null);
  const [specialists, setSpecialists] = useState<PickerSpecialist[] | null>(null);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLSpanElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; bottom: number; maxHeight: number } | null>(null);

  // The popover portals to <body> with fixed positioning: inside the chat
  // column it painted under the sticky page header, which swallowed clicks
  // on the top items.
  useEffect(() => {
    if (!open) return;
    const place = () => {
      const r = rootRef.current?.getBoundingClientRect();
      if (!r) return;
      setPos({
        left: Math.max(8, Math.min(r.left, window.innerWidth - 336)),
        bottom: window.innerHeight - r.top + 6,
        maxHeight: Math.max(180, Math.min(340, r.top - 16)),
      });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open]);

  // Load on first open, and also when a specialist arrives via deep link so
  // the chip shows the name ("Publicist"), not the kind ("press").
  useEffect(() => {
    if ((!open && !specialist) || skills) return;
    let live = true;
    fetch("/api/skills/list")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!live) return;
        if (data?.skills) setSkills(data.skills as PickerSkill[]);
        if (data?.specialists) setSpecialists(data.specialists as PickerSpecialist[]);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [open, skills, specialist]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      const t = e.target as Node;
      if (rootRef.current?.contains(t) || popRef.current?.contains(t)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  const toggle = (slug: string) => {
    onChange(selected.includes(slug) ? selected.filter((s) => s !== slug) : [...selected, slug].slice(0, 3));
  };

  const bySlug = new Map((skills ?? []).map((s) => [s.slug, s]));
  const specialistName = (specialists ?? []).find((sp) => sp.kind === specialist)?.name ?? specialist;
  const q = query.trim().toLowerCase();
  const visibleSpecialists = (specialists ?? []).filter(
    (sp) => !q || sp.name.toLowerCase().includes(q) || sp.tagline.toLowerCase().includes(q),
  );
  const visible = (skills ?? []).filter(
    (s) => !q || s.name.toLowerCase().includes(q) || s.tagline.toLowerCase().includes(q) || s.category.toLowerCase().includes(q),
  );

  return (
    <span ref={rootRef} className="relative flex shrink-0 items-center gap-1.5">
      {specialist ? (
        <span className="flex items-center gap-1 rounded-full border border-ink/30 bg-ink/5 px-2.5 py-1 text-xs font-medium text-ink">
          <UserCircle className="h-3.5 w-3.5" aria-hidden />
          {specialistName}
          <button
            type="button"
            aria-label={`Remove ${specialistName}`}
            className="rounded-full p-0.5 hover:text-brand-deep"
            onClick={() => onSpecialistChange(null)}
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ) : null}
      {selected.map((slug) => (
        <span
          key={slug}
          className="flex items-center gap-1 rounded-full border border-brand/40 bg-brand/10 px-2.5 py-1 text-xs font-medium text-brand"
        >
          {bySlug.get(slug)?.name ?? slug}
          <button
            type="button"
            aria-label={`Remove ${bySlug.get(slug)?.name ?? slug}`}
            className="rounded-full p-0.5 hover:text-brand-deep"
            onClick={() => toggle(slug)}
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      <button
        type="button"
        aria-label="Add a specialist or skill to your message"
        title="Add a specialist or skill"
        onClick={() => setOpen((v) => !v)}
        className="flex h-10 w-8 items-center justify-center rounded-full text-ink-faint transition hover:text-brand focus:ring-2 focus:ring-brand"
      >
        <Plus className="h-5 w-5" weight={open ? "bold" : "regular"} />
      </button>
      {open && pos && createPortal(
        <div
          ref={popRef}
          style={{ left: pos.left, bottom: pos.bottom, maxHeight: pos.maxHeight }}
          className="fixed z-50 flex w-80 flex-col overflow-hidden rounded-2xl border border-line bg-elevated shadow-ap"
        >
          <div className="flex items-center gap-2 border-b border-line px-3 py-2">
            <MagnifyingGlass className="h-4 w-4 text-ink-faint" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search your team and playbooks…"
              className="w-full bg-transparent text-sm text-ink placeholder:text-ink-faint focus:outline-none"
            />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
            {!skills && <p className="px-3 py-4 text-sm text-ink-faint">Loading…</p>}
            {skills && visibleSpecialists.length === 0 && visible.length === 0 && (
              <p className="px-3 py-4 text-sm text-ink-faint">Nothing matches that.</p>
            )}
            {visibleSpecialists.length > 0 && (
              <>
                <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">Your AI team</p>
                {visibleSpecialists.map((sp) => {
                  const active = specialist === sp.kind;
                  return (
                    <button
                      key={sp.kind}
                      type="button"
                      onClick={() => { onSpecialistChange(active ? null : sp.kind); setOpen(false); }}
                      className={`flex w-full items-start gap-2 rounded-xl px-3 py-2 text-left transition hover:bg-muted ${active ? "bg-ink/5" : ""}`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink">{sp.name}</span>
                        <span className="block text-xs text-ink-soft">{sp.tagline}</span>
                      </span>
                      <span className={`mt-0.5 text-xs font-semibold ${active ? "text-brand" : "text-ink-faint"}`}>
                        {active ? "Chatting" : ""}
                      </span>
                    </button>
                  );
                })}
              </>
            )}
            {visible.length > 0 && (
              <>
                <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">Playbooks</p>
                {visible.map((s) => {
                  const active = selected.includes(s.slug);
                  return (
                    <button
                      key={s.slug}
                      type="button"
                      onClick={() => toggle(s.slug)}
                      className={`flex w-full items-start gap-2 rounded-xl px-3 py-2 text-left transition hover:bg-muted ${active ? "bg-brand/10" : ""}`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink">{s.name}</span>
                        <span className="block text-xs text-ink-soft">{s.tagline}</span>
                      </span>
                      <span className={`mt-0.5 text-xs font-semibold ${active ? "text-brand" : "text-ink-faint"}`}>
                        {active ? "Added" : `${s.minutes}m`}
                      </span>
                    </button>
                  );
                })}
              </>
            )}
          </div>
          <p className="border-t border-line px-3 py-2 text-[11px] text-ink-faint">
            Chat as one of your team, or attach up to 3 playbooks to your next message.
          </p>
        </div>,
        document.body,
      )}
    </span>
  );
}

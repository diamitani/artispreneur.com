"use client";

import { useState } from "react";
import { CaretDown, ClipboardText } from "@phosphor-icons/react";
import { getSkill } from "@/lib/skills/catalog";
import { cn } from "@/lib/utils";

/**
 * Guided use, built into the run: when a desk opens from a skill, this card
 * sits on top of the chat with the plan the agent is about to follow —
 * what to have ready, how it goes, and what you'll get. Collapses to a slim
 * bar once the member knows the drill.
 */
export function SkillGamePlan({ slug }: { slug: string }) {
  const skill = getSkill(slug);
  const [open, setOpen] = useState(true);
  if (!skill) return null;

  return (
    <div className="border-b border-line bg-brand/[0.04]">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2 px-3 py-2 text-left transition hover:bg-brand/[0.07]"
        aria-expanded={open}
      >
        <ClipboardText className="h-4 w-4 shrink-0 text-brand" aria-hidden />
        <span className="min-w-0 flex-1 truncate text-xs font-semibold text-ink">
          Game plan: {skill.name}
        </span>
        <span className="shrink-0 text-[11px] text-ink-faint">~{skill.minutes} min</span>
        <CaretDown className={cn("h-3.5 w-3.5 shrink-0 text-ink-faint transition", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div className="grid gap-3 px-3 pb-3 sm:grid-cols-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-brand">Have these ready</p>
            <ul className="mt-1 space-y-1">
              {skill.inputs.map((x) => (
                <li key={x} className="text-xs leading-snug text-ink-soft">• {x}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-brand">How it goes</p>
            <ol className="mt-1 space-y-1">
              {skill.steps.map((x, i) => (
                <li key={x} className="text-xs leading-snug text-ink-soft">{i + 1}. {x}</li>
              ))}
            </ol>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-brand">You get</p>
            <ul className="mt-1 space-y-1">
              {skill.deliverables.map((x) => (
                <li key={x} className="text-xs leading-snug text-ink-soft">✓ {x}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

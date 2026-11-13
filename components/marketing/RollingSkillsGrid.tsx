"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  Sparkle,
  Pause,
  Play,
  CheckCircle,
  Eye,
  Robot,
  SlidersHorizontal,
} from "@phosphor-icons/react";
import type { Skill } from "@/lib/skills/catalog";
import { SkillIconTile, categoryAccent } from "@/components/skills/SkillIcon";
import { SKILL_AGENT_MAP } from "@/components/marketing/FlagshipSkillsShowcase";
import { cn } from "@/lib/utils";

/** Agent role → the skill category word it covers (categories still use area names). */
const AGENT_AREAS: Record<string, string> = {
  Publicist: "press",
  "Release Manager": "release",
  "Business Manager": "business",
  "Content Director": "content",
  Manager: "main",
};

interface RollingSkillsGridProps {
  skills: Skill[];
}

export function RollingSkillsGrid({ skills }: RollingSkillsGridProps) {
  const [isPaused, setIsPaused] = useState(false);
  const [selectedDesk, setSelectedDesk] = useState<string>("All");
  const [activeModalSkill, setActiveModalSkill] = useState<Skill | null>(null);

  const desks = useMemo(() => {
    return ["All", "Publicist", "Release Manager", "Business Manager", "Content Director", "Manager"];
  }, []);

  // Split skills into two curated rolling tracks
  const { track1, track2 } = useMemo(() => {
    let filtered = skills;
    if (selectedDesk !== "All") {
      filtered = skills.filter((s) => {
        const meta = SKILL_AGENT_MAP[s.slug];
        const area = AGENT_AREAS[selectedDesk] ?? selectedDesk.toLowerCase();
        return meta?.deskName === selectedDesk || s.category.toLowerCase().includes(area);
      });
    }

    // Split evenly or alternate
    const t1: Skill[] = [];
    const t2: Skill[] = [];
    filtered.forEach((s, idx) => {
      if (idx % 2 === 0) t1.push(s);
      else t2.push(s);
    });

    // Ensure enough density for seamless infinite roll (duplicate if short)
    const fillTrack = (arr: Skill[]) => {
      if (arr.length === 0) return skills.slice(0, 8);
      let res = [...arr];
      while (res.length < 8) {
        res = [...res, ...arr];
      }
      return [...res, ...res]; // Duplicate for seamless 50% loop
    };

    return {
      track1: fillTrack(t1),
      track2: fillTrack(t2),
    };
  }, [skills, selectedDesk]);

  return (
    <section className="relative overflow-hidden border-b border-line bg-muted/30 py-16 sm:py-24">
      {/* Background radial gradient glow */}
      <div
        className="pointer-events-none absolute -top-40 left-1/2 h-96 w-3/4 -translate-x-1/2 rounded-full bg-brand/5 blur-3xl"
        aria-hidden
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row md:items-end">
          <div className="text-center md:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/5 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-brand">
              <Sparkle className="h-3.5 w-3.5" />
              <span>Rolling Skills Engine</span>
            </div>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              Every job your music career needs. Done with an agent.
            </h2>
            <p className="mt-2 max-w-2xl text-base text-ink-soft">
              Explore 33 production-ready skills run by the specialist agents on your AI team. Hover over any card to inspect deliverables, pricing, and agent playbooks.
            </p>
          </div>

          {/* Controls: Play/Pause + Browse All */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsPaused((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-ap border border-line bg-card px-3.5 py-2 text-xs font-semibold text-ink shadow-sm transition hover:border-brand"
              aria-label={isPaused ? "Resume auto-scroll" : "Pause auto-scroll"}
            >
              {isPaused ? (
                <>
                  <Play className="h-3.5 w-3.5 text-brand" weight="fill" />
                  <span>Resume Roll</span>
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5 text-ink-soft" weight="fill" />
                  <span>Pause</span>
                </>
              )}
            </button>

            <Link
              href="/services"
              className="inline-flex items-center gap-1.5 rounded-ap bg-brand px-4 py-2 text-xs font-semibold text-white shadow-ap transition hover:bg-brand-deep"
            >
              <span>All 33 Skills</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Desk Filter Badges */}
        <div className="mt-8 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <SlidersHorizontal className="h-4 w-4 text-ink-faint shrink-0" />
          {desks.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setSelectedDesk(d)}
              className={cn(
                "rounded-full px-3.5 py-1 text-xs font-semibold whitespace-nowrap transition",
                selectedDesk === d
                  ? "bg-brand text-white shadow-sm"
                  : "border border-line bg-card text-ink-soft hover:border-brand/40 hover:text-ink"
              )}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {/* Rolling Grid Marquee Container */}
      <div className="relative mt-10 space-y-6">
        {/* Left & Right Edge Vignette Fades */}
        <div
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 sm:w-32 bg-gradient-to-r from-bg via-bg/80 to-transparent"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 sm:w-32 bg-gradient-to-l from-bg via-bg/80 to-transparent"
          aria-hidden
        />

        {/* Track 1: Rolls Left */}
        <div className="flex overflow-hidden">
          <div
            className={cn(
              "animate-marquee-left gap-4 pr-4",
              isPaused && "[animation-play-state:paused]"
            )}
          >
            {track1.map((skill, i) => (
              <SkillRollingCard
                key={`t1-${skill.slug}-${i}`}
                skill={skill}
                onInspect={() => setActiveModalSkill(skill)}
              />
            ))}
          </div>
        </div>

        {/* Track 2: Rolls Right */}
        <div className="flex overflow-hidden">
          <div
            className={cn(
              "animate-marquee-right gap-4 pr-4",
              isPaused && "[animation-play-state:paused]"
            )}
          >
            {track2.map((skill, i) => (
              <SkillRollingCard
                key={`t2-${skill.slug}-${i}`}
                skill={skill}
                onInspect={() => setActiveModalSkill(skill)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Modal Quick View for Clicked Skill */}
      {activeModalSkill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div
            className="relative w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-ap border border-line bg-card p-6 shadow-2xl"
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-start justify-between border-b border-line pb-4">
              <div className="flex items-center gap-3">
                <SkillIconTile icon={activeModalSkill.icon} category={activeModalSkill.category} size="lg" />
                <div>
                  <h3 className="font-display text-xl font-bold text-ink">
                    {activeModalSkill.name}
                  </h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white"
                      style={{ backgroundColor: categoryAccent(activeModalSkill.category) }}
                    >
                      {activeModalSkill.category}
                    </span>
                    <span className="text-xs font-semibold text-brand">
                      {activeModalSkill.price}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModalSkill(null)}
                className="rounded-ap p-1 text-ink-soft hover:bg-muted hover:text-ink"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm text-ink-soft">
              <p className="leading-relaxed">{activeModalSkill.blurb}</p>

              <div>
                <h4 className="font-semibold text-xs uppercase tracking-wider text-ink">
                  Deliverables Produced:
                </h4>
                <ul className="mt-2 space-y-1.5">
                  {activeModalSkill.deliverables.map((d, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs">
                      <CheckCircle className="h-4 w-4 shrink-0 text-success mt-0.5" weight="fill" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="font-semibold text-xs uppercase tracking-wider text-ink">
                  Agent Playbook Summary:
                </h4>
                <p className="mt-1 text-xs bg-muted/60 p-3 rounded-ap font-mono leading-relaxed line-clamp-4">
                  {activeModalSkill.playbook}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
              <Link
                href={`/services/${activeModalSkill.slug}`}
                className="text-xs font-semibold text-brand hover:underline"
              >
                Full service spec →
              </Link>
              <div className="flex items-center gap-2">
                <Link
                  href={`/app/desks/go?skill=${activeModalSkill.slug}`}
                  className="rounded-ap bg-brand px-4 py-2 text-xs font-semibold text-white shadow-ap hover:bg-brand-deep"
                >
                  Run in Team Now
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function SkillRollingCard({
  skill,
  onInspect,
}: {
  skill: Skill;
  onInspect: () => void;
}) {
  const meta = SKILL_AGENT_MAP[skill.slug];
  const accent = categoryAccent(skill.category);

  return (
    <div
      onClick={onInspect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onInspect();
        }
      }}
      className="group relative flex h-[190px] w-[320px] sm:w-[350px] shrink-0 cursor-pointer flex-col justify-between rounded-ap border border-line bg-card p-4 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-brand/60 hover:shadow-md select-none text-left"
    >
      <div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <SkillIconTile icon={skill.icon} category={skill.category} size="md" />
            <div>
              <h3 className="font-display text-sm font-bold text-ink group-hover:text-brand transition-colors line-clamp-1">
                {skill.name}
              </h3>
              <p className="text-[11px] text-ink-faint">
                {meta?.deskName ?? skill.category}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold text-ink">
            {skill.price}
          </span>
        </div>

        <p className="mt-2.5 text-xs text-ink-soft line-clamp-2 leading-relaxed">
          {skill.tagline || skill.blurb}
        </p>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-line/50 pt-2.5 text-[11px] text-ink-faint">
        <div className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-ink-faint" />
          <span>{skill.minutes} min run</span>
        </div>
        <div className="flex items-center gap-1 font-semibold text-brand group-hover:translate-x-0.5 transition-transform">
          <span>Quick View</span>
          <ArrowUpRight className="h-3 w-3" />
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  CheckCircle,
  GraduationCap,
  MicrophoneStage,
  MusicNotes,
  Robot,
  Sparkle,
  User,
  Users,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: 1, name: "Welcome" },
  { id: 2, name: "Your Craft" },
  { id: 3, name: "Your Goals" },
  { id: 4, name: "Your Team" },
  { id: 5, name: "Review" },
];

const GENRES = [
  "R&B",
  "Hip-Hop / Rap",
  "Pop",
  "Rock / Alternative",
  "Country / Americana",
  "Electronic / Dance",
  "Afrobeats / World",
  "Latin",
  "Jazz / Blues",
];

const ROLES = ["Singer", "Songwriter", "Producer", "Rapper", "Musician", "DJ"];

const CAREER_STAGES = [
  { id: "emerging", label: "Emerging", blurb: "Writing & recording, preparing first releases" },
  { id: "developing", label: "Developing", blurb: "Active releases, building audience & local shows" },
  { id: "established", label: "Established", blurb: "Touring, monetized catalog, seeking leverage" },
];

const GOALS = [
  "Build my audience",
  "Register business & collect royalties",
  "Pitch Spotify playlists & press",
  "Book more live gigs & tours",
  "Get TV & film sync licensing",
  "Protect rights with split sheets",
];

export default function OnboardingWizardStepper() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(2); // Mockup Screen 4 starts on Step 2
  const [genre, setGenre] = useState("R&B");
  const [roles, setRoles] = useState<string[]>(["Singer"]);
  const [stage, setStage] = useState("emerging");
  const [goal, setGoal] = useState("Build my audience");
  const [artistName, setArtistName] = useState("");

  const toggleRole = (r: string) => {
    setRoles((prev) =>
      prev.includes(r) ? (prev.length > 1 ? prev.filter((item) => item !== r) : prev) : [...prev, r]
    );
  };

  const handleNext = async () => {
    if (currentStep < 5) {
      setCurrentStep((prev) => prev + 1);
    } else {
      // Complete onboarding, persist craft profile, and redirect to console overview
      const payload = {
        artistName,
        genre,
        careerStage: stage,
        primaryGoal: goal,
        roles: roles.join(", "),
      };
      
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          "artispreneur.artist_craft",
          JSON.stringify({ genre, roles, stage, goal, artistName })
        );
      }
      
      try {
        await fetch("/api/intake", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            answers: {
              artistName,
              genre,
              careerStage: stage,
              primaryGoal: goal,
              priorityAreas: roles.join(", ")
            }
          })
        });
      } catch (err) {
        console.error("Failed to sync intake", err);
      }
      
      router.push("/app/home");
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      {/* 1. Five-Step Progress Stepper (Matches Mockup Screen 4) */}
      <div className="relative mb-12">
        <div className="flex items-center justify-between">
          {STEPS.map((s) => {
            const isCompleted = s.id < currentStep;
            const isActive = s.id === currentStep;

            return (
              <div key={s.id} className="relative z-10 flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => s.id <= currentStep && setCurrentStep(s.id)}
                  disabled={s.id > currentStep}
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-bold transition",
                    isCompleted && "border-amber-500 bg-amber-500 text-black",
                    isActive && "border-amber-500 bg-card text-amber-500 ring-4 ring-amber-500/20",
                    !isCompleted && !isActive && "border-line bg-card text-ink-faint"
                  )}
                >
                  {isCompleted ? <Check className="h-4 w-4" weight="bold" /> : s.id}
                </button>
                <span
                  className={cn(
                    "mt-2 text-[11px] font-semibold tracking-wide",
                    isActive ? "text-amber-500 font-bold" : isCompleted ? "text-ink" : "text-ink-faint"
                  )}
                >
                  {s.name}
                </span>
              </div>
            );
          })}
        </div>

        {/* Connecting connector line */}
        <div className="absolute left-4 right-4 top-4 -z-0 h-0.5 -translate-y-1/2 bg-line">
          <div
            className="h-full bg-amber-500 transition-all duration-300"
            style={{ width: `${((currentStep - 1) / (STEPS.length - 1)) * 100}%` }}
          />
        </div>
      </div>

      {/* 2. Step Card Container */}
      <div className="rounded-ap border border-line bg-card p-6 sm:p-10 shadow-ap">
        {/* Step 1: Welcome */}
        {currentStep === 1 && (
          <div className="space-y-6 text-center py-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500">
              <Sparkle className="h-7 w-7" />
            </div>
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">
                Welcome to Artispreneur
              </h2>
              <p className="mt-2 text-sm text-ink-soft max-w-md mx-auto">
                The music business operating system. Let&apos;s personalize your workspace and AI team in 2 minutes.
              </p>
            </div>
            <div className="max-w-xs mx-auto text-left space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
                Artist / Stage Name
              </label>
              <input
                type="text"
                placeholder="Your artist or stage name"
                value={artistName}
                onChange={(e) => setArtistName(e.target.value)}
                className="w-full rounded-ap border border-line bg-card px-4 py-2.5 text-sm text-ink focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Step 2: Your Craft (Exact Mockup Screen 4 layout) */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <div className="text-center sm:text-left">
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-500">
                Step 2 of 5: Your Craft
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">
                Tell us about your music and career.
              </h2>
              <p className="mt-1 text-sm text-ink-soft">
                Your AI agent uses this context to personalize press pitches, EPKs, and contracts.
              </p>
            </div>

            {/* Genre Dropdown */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-ink">
                Genre
              </label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full rounded-ap border border-line bg-card px-4 py-2.5 text-sm font-medium text-ink focus:border-amber-500 focus:outline-none"
              >
                {GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            {/* Role Pills */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-ink">
                Role
              </label>
              <div className="flex flex-wrap gap-2">
                {ROLES.map((r) => {
                  const isSelected = roles.includes(r);
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => toggleRole(r)}
                      className={cn(
                        "rounded-ap px-5 py-2 text-xs font-semibold transition",
                        isSelected
                          ? "bg-amber-500 text-black shadow-sm"
                          : "border border-line bg-muted/40 text-ink-soft hover:border-line hover:text-ink"
                      )}
                    >
                      {r}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Career Stage Pills */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-ink">
                Career Stage
              </label>
              <div className="grid gap-2 sm:grid-cols-3">
                {CAREER_STAGES.map((s) => {
                  const isSelected = stage === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setStage(s.id)}
                      className={cn(
                        "rounded-ap p-3 text-left transition",
                        isSelected
                          ? "border-2 border-amber-500 bg-amber-500/10 text-ink"
                          : "border border-line bg-muted/40 text-ink-soft hover:bg-card"
                      )}
                    >
                      <p className={cn("text-xs font-bold", isSelected ? "text-amber-600" : "text-ink")}>
                        {s.label}
                      </p>
                      <p className="mt-1 text-[11px] leading-snug text-ink-soft">
                        {s.blurb}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Goal Dropdown */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-ink">
                Primary Goal
              </label>
              <select
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                className="w-full rounded-ap border border-line bg-card px-4 py-2.5 text-sm font-medium text-ink focus:border-amber-500 focus:outline-none"
              >
                {GOALS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Step 3: Your Goals */}
        {currentStep === 3 && (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-500">
                Step 3 of 5: Goals & Milestones
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">
                What does success look like in the next 90 days?
              </h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { title: "Release single with full rollout", desk: "Release Manager" },
                { title: "Register LLC, EIN, & PRO", desk: "Business Manager" },
                { title: "Build verified EPK & press kit", desk: "Publicist" },
                { title: "Pitch 20 playlist curators & blogs", desk: "Outreach Manager" },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-ap border border-line bg-muted/30 p-4 hover:border-amber-500/60 transition cursor-pointer"
                >
                  <p className="text-xs font-bold text-ink">{item.title}</p>
                  <span className="mt-2 inline-block text-[10px] font-semibold text-amber-600 uppercase">
                    Handled by {item.desk}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 4: Your Team */}
        {currentStep === 4 && (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-500">
                Step 4 of 5: Your AI Agent Team
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">
                Meet your dedicated specialists
              </h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { name: "Manager", desk: "Home base", focus: "Priorities & 90-day plan" },
                { name: "Business Manager", desk: "Business", focus: "Split sheets, contracts & money" },
                { name: "Publicist", desk: "Press", focus: "Bios, EPKs, Press Releases" },
                { name: "Release Manager", desk: "Release", focus: "Drop checklists & DSPs" },
                { name: "Booking Agent", desk: "Booking", focus: "Venues & tours" },
                { name: "Content Director", desk: "Content", focus: "Guidelines, captions & merch" },
              ].map((a) => (
                <div key={a.name} className="rounded-ap border border-line bg-card p-4">
                  <Sparkle className="h-4 w-4 text-amber-500 mb-2" />
                  <p className="font-display text-sm font-bold text-ink">{a.name}</p>
                  <p className="text-[11px] text-ink-faint uppercase font-semibold">{a.desk}</p>
                  <p className="mt-1 text-xs text-ink-soft">{a.focus}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 5: Review */}
        {currentStep === 5 && (
          <div className="space-y-6">
            <div className="text-center sm:text-left">
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-600 flex items-center gap-1">
                <CheckCircle className="h-3.5 w-3.5" weight="fill" />
                <span>Ready to Launch</span>
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">
                Your Workspace is configured
              </h2>
            </div>

            <div className="rounded-ap border border-line bg-muted/40 p-4 space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-line/60">
                <span className="text-ink-soft">Artist Profile:</span>
                <span className="font-bold text-ink">{artistName || "Artist"}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-line/60">
                <span className="text-ink-soft">Genre & Role:</span>
                <span className="font-bold text-ink">{genre} ({roles.join(", ")})</span>
              </div>
              <div className="flex justify-between py-1 border-b border-line/60">
                <span className="text-ink-soft">Career Stage:</span>
                <span className="font-bold text-ink capitalize">{stage}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-ink-soft">Primary Goal:</span>
                <span className="font-bold text-amber-600">{goal}</span>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="mt-8 pt-6 border-t border-line/60 flex items-center justify-between">
          {currentStep > 1 ? (
            <button
              type="button"
              onClick={handlePrev}
              className="text-xs font-semibold text-ink-soft hover:text-ink transition"
            >
              ← Back
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-2 rounded-ap bg-amber-500 px-6 py-2.5 text-sm font-bold text-black shadow-md hover:bg-amber-400 transition"
          >
            <span>{currentStep === 5 ? "Enter Workspace" : "Next →"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

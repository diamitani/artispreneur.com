"use client";

import { useState } from "react";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";

/**
 * WS13 pre-spend fix for C6 (Directory): the release pitch list entry block,
 * required above the main browse grid by CAMPAIGN-TEST-PACKAGE-2026-10-23.md
 * Campaign 6, Landing page. The directory sells the job (a pitch list for a
 * real release), not access to a list, so the entry asks for a release name
 * and date first. The entry is stored in this browser (the directory's save
 * actions already work from local storage), then the visitor drops into
 * the browse grid below to save contacts to the list.
 * TODO(WS12): emit directory pitch list events (pitch_list_created,
 * pitch_list_named_with_release) with the Part 1 attribution properties
 * through the WS12 client helper when it lands in tree. No WS12 landing
 * helper exists at build time; do not fork it here.
 */
const STORAGE_KEY = "ap-pitch-release";

const inputClass =
  "h-11 w-full rounded-[10px] border border-line bg-elevated px-3 text-sm text-ink focus:border-brand focus:outline-none";
const labelClass = "block text-sm font-semibold text-ink";

export function PitchListEntry() {
  const [releaseName, setReleaseName] = useState("");
  const [releaseDate, setReleaseDate] = useState("");
  const [started, setStarted] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const name = releaseName.trim();
    if (!name) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ name, date: releaseDate || null }),
      );
    } catch {
      /* private mode: the entry still works as a jump into the grid */
    }
    setStarted(name);
    document
      .getElementById("directory-browse")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <section
      aria-label="Start your pitch list"
      className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-14"
    >
      <div className="rounded-2xl bg-ink p-6 text-white shadow-ap-lg sm:p-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_420px] lg:items-start">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold">
              Start with your release
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold leading-tight sm:text-3xl">
              {DIRECTORY_TOTAL_LABEL} music industry contacts, turned into a
              pitch list for your next release
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base">
              A directory alone is just data. A pitch list built for a real
              release, on a real date, is a job getting done. Name the
              release, then search blogs, playlists, radio, sync, press and
              venues below and save your targets to the list.
            </p>
            <ol className="mt-5 space-y-2 text-sm text-white/85">
              {[
                "Search by category, genre or city in the grid below",
                "Save at least 5 contacts to your pitch list",
                "Work the list with the outreach checklist on each hub guide",
              ].map((step, i) => (
                <li key={step} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold text-xs font-bold text-ink">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
            <p className="mt-5 text-xs leading-relaxed text-white/60">
              Honest limits: this directory does not promise warm intros or
              replies, and contact data varies by listing. Searching and
              starting a list are free. All-Access is $20 per month, billed
              monthly, for full platform access and saved work across releases.
            </p>
          </div>
          <form
            onSubmit={submit}
            className="rounded-ap bg-white p-6 text-ink shadow-ap"
          >
            <h3 className="font-display text-lg font-bold">
              Build your first pitch list
            </h3>
            <div className="mt-4 grid gap-4">
              <div>
                <label htmlFor="pitch-release-name" className={labelClass}>
                  Release name
                </label>
                <input data-clarity-mask="true"
                  id="pitch-release-name"
                  type="text"
                  required
                  value={releaseName}
                  onChange={(e) => setReleaseName(e.target.value)}
                  placeholder="Your single, EP or album title"
                  className={`mt-1.5 ${inputClass}`}
                />
              </div>
              <div>
                <label htmlFor="pitch-release-date" className={labelClass}>
                  Release date
                </label>
                <input data-clarity-mask="true"
                  id="pitch-release-date"
                  type="date"
                  value={releaseDate}
                  onChange={(e) => setReleaseDate(e.target.value)}
                  className={`mt-1.5 ${inputClass}`}
                />
              </div>
            </div>
            <button
              type="submit"
              className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-xl bg-brand px-6 text-base font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
            >
              Build your first pitch list
            </button>
            {started ? (
              <p className="mt-3 text-sm font-medium text-emerald-700" role="status">
                Pitch list started for &ldquo;{started}&rdquo;. Save contacts
                from the grid below and they are kept in this browser.
              </p>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-ink-faint">
                Free to start. The list name and date stay in this browser
                until you sign in to save work across releases.
              </p>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarBlank, CheckCircle, Circle } from "@phosphor-icons/react";
import {
  clearRelease,
  countdownLabel,
  daysBucket,
  daysUntilRelease,
  isReadinessMoment,
  loadRelease,
  releaseChecklist,
  releasePhase,
  saveRelease,
  type ReleaseInfo,
} from "@/lib/activation/release";
import { emitActivationEvent } from "@/lib/activation/events";
import { ALL_ACCESS_PRICE_CENTS, ALL_ACCESS_SLUG, formatPriceCents } from "@/lib/products";
import { CheckoutButton } from "@/components/billing/CheckoutButton";

/**
 * Release-date trigger (WS3): the artist sets a release date, Home shows the
 * countdown, and the release checklist carries the upgrade framing at
 * release-readiness moments only (inside 30 days). No generic banner, and
 * nothing here ever gates free chat.
 *
 * Storage: localStorage today (fails graceful in private mode); the server
 * table in migration 033 stays unapplied until Patrick's tap.
 */
export function ReleaseCountdown({ onChange }: { onChange?: (info: ReleaseInfo | null) => void }) {
  const [info, setInfo] = useState<ReleaseInfo | null>(null);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const stored = loadRelease(typeof window !== "undefined" ? window.localStorage : null);
    setInfo(stored);
    setLoaded(true);
    onChange?.(stored);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const days = info ? daysUntilRelease(info.date) : null;
  const phase = releasePhase(days);
  const readiness = isReadinessMoment(days);

  function save() {
    if (!date) return;
    const next: ReleaseInfo = { title: title.trim(), date };
    if (!saveRelease(window.localStorage, next)) return;
    setInfo(next);
    setEditing(false);
    onChange?.(next);
    emitActivationEvent("release_set", { days_bucket: daysBucket(daysUntilRelease(date)), has_title: next.title.length > 0 });
  }

  function clear() {
    clearRelease(window.localStorage);
    setInfo(null);
    setTitle("");
    setDate("");
    setEditing(false);
    onChange?.(null);
  }

  if (!loaded) return null;

  return (
    <section className="rounded-ap border border-line bg-card p-5 shadow-ap" aria-label="Your next release">
      <div className="flex items-center gap-2">
        <CalendarBlank className="h-5 w-5 text-brand" aria-hidden />
        <h2 className="font-display text-lg font-bold text-ink">Your next release</h2>
      </div>

      {!info && !editing && (
        <div className="mt-3">
          <p className="text-sm leading-relaxed text-ink-soft">
            Releasing in the next 30 days? Set the date and this page counts you down to it, with the jobs that
            need doing before the pitch deadline lands.
          </p>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="mt-3 rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep"
          >
            Set a release date
          </button>
        </div>
      )}

      {editing && (
        <form
          className="mt-3 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <label className="block text-sm font-semibold text-ink">
            Release title (optional)
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              placeholder="Single, EP or album name"
              className="mt-1 w-full rounded-ap border border-line bg-bg px-3 py-2 text-sm font-normal text-ink"
            />
          </label>
          <label className="block text-sm font-semibold text-ink">
            Release date
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full rounded-ap border border-line bg-bg px-3 py-2 text-sm font-normal text-ink"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep">
              Save release date
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded-ap border border-line px-4 py-2 text-sm font-semibold text-ink"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {info && !editing && days !== null && (
        <div className="mt-3">
          <p className="font-display text-3xl font-bold text-ink">
            {countdownLabel(days)}
          </p>
          <p className="mt-1 text-sm text-ink-soft">
            {info.title ? `${info.title} · ` : ""}Release date {info.date}
            {phase === "pitch_window" ? " · The 7 day Spotify pitch window is open now." : ""}
            {phase === "today" ? " · Check registrations and splits are filed before you celebrate." : ""}
          </p>

          <ul className="mt-4 space-y-2.5">
            {releaseChecklist(days).map((item) => (
              <li key={item.id} className="flex items-start gap-2.5 text-sm">
                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
                <span>
                  <span className="font-semibold text-ink">{item.label}</span>
                  <span className="block text-xs leading-relaxed text-ink-soft">{item.detail}</span>
                </span>
              </li>
            ))}
          </ul>

          {readiness && (
            <div className="mt-4 rounded-ap border border-gold/50 bg-gold-soft/40 p-4">
              <p className="text-sm font-semibold text-ink">Release week is where All-Access earns its keep</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                Members get every release walked through registration, splits and the EPK, plus unlimited
                assistant runs while the deadline pressure is on. {formatPriceCents(ALL_ACCESS_PRICE_CENTS)}/mo,
                cancel anytime. Your free messages stay free either way.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <CheckoutButton
                  slug={ALL_ACCESS_SLUG}
                  label="Get All-Access"
                  className="rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep"
                />
                <Link href="/pricing" className="text-sm font-semibold text-brand hover:underline">
                  Compare plans
                </Link>
              </div>
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold">
            <button
              type="button"
              onClick={() => {
                setTitle(info.title);
                setDate(info.date);
                setEditing(true);
              }}
              className="text-brand hover:underline"
            >
              Change date
            </button>
            <button type="button" onClick={clear} className="text-ink-soft hover:text-ink">
              Remove
            </button>
          </div>
        </div>
      )}

      {info && days === null && (
        <p className="mt-3 flex items-center gap-2 text-sm text-ink-soft">
          <CheckCircle className="h-4 w-4 text-brand" aria-hidden /> Saved release date could not be read back.
          <button type="button" onClick={clear} className="font-semibold text-brand hover:underline">
            Clear it
          </button>
        </p>
      )}
    </section>
  );
}

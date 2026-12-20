"use client";

import { useMemo, useState } from "react";
import { ARR_TRAJECTORY, INFLUENCER_BARS, USE_OF_FUNDS } from "@/lib/investors/deck";

function polar(cx: number, cy: number, r: number, angle: number) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function donutSlice(cx: number, cy: number, rOuter: number, rInner: number, start: number, end: number) {
  const large = end - start > 180 ? 1 : 0;
  const o1 = polar(cx, cy, rOuter, start);
  const o2 = polar(cx, cy, rOuter, end);
  const i1 = polar(cx, cy, rInner, end);
  const i2 = polar(cx, cy, rInner, start);
  return [
    `M ${o1.x} ${o1.y}`,
    `A ${rOuter} ${rOuter} 0 ${large} 1 ${o2.x} ${o2.y}`,
    `L ${i1.x} ${i1.y}`,
    `A ${rInner} ${rInner} 0 ${large} 0 ${i2.x} ${i2.y}`,
    "Z",
  ].join(" ");
}

export function UseOfFundsChart() {
  const [active, setActive] = useState<string>(USE_OF_FUNDS[0].key);
  const slices = useMemo(() => {
    let cursor = 0;
    return USE_OF_FUNDS.map((row) => {
      const start = cursor;
      const sweep = (row.amount / 750_000) * 360;
      cursor += sweep;
      return { ...row, start, end: cursor };
    });
  }, []);
  const selected = USE_OF_FUNDS.find((row) => row.key === active) ?? USE_OF_FUNDS[0];

  return (
    <div className="grid items-center gap-5 lg:grid-cols-[220px_1fr]">
      <div className="relative mx-auto h-[220px] w-[220px]">
        <svg viewBox="0 0 220 220" className="h-full w-full" role="img" aria-label="Allocation of the $750,000 raise">
          {slices.map((slice) => (
            <path
              key={slice.key}
              d={donutSlice(110, 110, 96, 58, slice.start, slice.end - 0.6)}
              fill={slice.color}
              opacity={active === slice.key ? 1 : 0.38}
              className="cursor-pointer outline-none transition-opacity"
              onMouseEnter={() => setActive(slice.key)}
              onFocus={() => setActive(slice.key)}
              onClick={() => setActive(slice.key)}
              tabIndex={0}
              role="button"
              aria-label={`${slice.label}: ${slice.amountLabel}, ${slice.shareLabel}`}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <p className="font-display text-xl font-bold text-ink">{selected.amountLabel}</p>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-brand">{selected.shareLabel}</p>
        </div>
      </div>
      <ul className="space-y-2">
        {USE_OF_FUNDS.map((row) => (
          <li key={row.key}>
            <button
              type="button"
              onClick={() => setActive(row.key)}
              onMouseEnter={() => setActive(row.key)}
              className={`flex w-full items-start gap-3 rounded-xl border px-3 py-2 text-left transition-colors ${
                active === row.key ? "border-gold bg-gold-soft/60" : "border-line bg-white hover:border-gold/70"
              }`}
            >
              <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: row.color }} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-semibold text-ink">{row.short}</span>
                  <span className="shrink-0 text-sm font-semibold text-ink">
                    {row.amountLabel} · {row.shareLabel}
                  </span>
                </span>
                {active === row.key ? <span className="mt-1 block text-xs leading-relaxed text-ink-soft">{row.scope}</span> : null}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function InfluencerRoiChart() {
  const [active, setActive] = useState(2);
  const max = 520;
  const track = 132;
  return (
    <div>
      <div className="flex items-end gap-3 sm:gap-4" role="img" aria-label="Influencer net return versus $250 fee at a $40 average pledge">
        {INFLUENCER_BARS.map((bar, i) => {
          const height = Math.max(16, Math.round((bar.value / max) * track));
          const selected = active === i;
          return (
            <button
              key={bar.label}
              type="button"
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onClick={() => setActive(i)}
              className="flex min-w-0 flex-1 flex-col items-center gap-2"
              aria-pressed={selected}
            >
              <span className={`text-xs font-bold ${selected ? "text-brand" : "text-ink"}`}>{bar.display}</span>
              <span className="flex h-[132px] w-full items-end justify-center">
                <span
                  className="w-full max-w-[56px] rounded-t-md transition-all"
                  style={{
                    height: `${height}px`,
                    background: i === 0 ? "#1a1a1a" : selected ? "#c0272d" : "#f5c100",
                  }}
                />
              </span>
              <span className="text-center text-[10px] leading-tight text-ink-soft sm:text-[11px]">{bar.label}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-ink-faint">
        Planning model at $40 avg pledge (after 30% rev share & 9% fees). Conversion counts are planning assumptions, not historical results.
        Selected: {INFLUENCER_BARS[active].label} → {INFLUENCER_BARS[active].display} net.
      </p>
    </div>
  );
}

export function ArrTrajectoryChart() {
  const [active, setActive] = useState(5);
  const max = 2400;
  const track = 140;
  return (
    <div>
      <p className="mb-2 inline-flex rounded-full bg-gold-soft px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-gold-ink">
        Target Projections
      </p>
      <div className="flex items-end gap-2 sm:gap-3" role="img" aria-label="Target ARR run-rate trajectory, Q1 through Q6">
        {ARR_TRAJECTORY.map((row, i) => {
          const height = Math.max(14, Math.round((row.arr / max) * track));
          const selected = active === i;
          return (
            <button
              key={row.quarter}
              type="button"
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onClick={() => setActive(i)}
              className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
              aria-pressed={selected}
            >
              <span className={`text-[11px] font-bold sm:text-xs ${selected ? "text-brand" : "text-ink"}`}>{row.arrLabel}</span>
              <span className="flex h-[140px] w-full items-end justify-center">
                <span
                  className="w-full max-w-[48px] rounded-t-md"
                  style={{ height: `${height}px`, background: selected ? "#c0272d" : "#f5c100" }}
                />
              </span>
              <span className="text-[11px] font-semibold text-ink">{row.quarter}</span>
              <span className="hidden text-[10px] text-ink-faint sm:block">{row.artists}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-ink-faint">
        Target ARR run-rate ($K), Q1–Q6 (Months 1–18). {ARR_TRAJECTORY[active].quarter} ({ARR_TRAJECTORY[active].months}):{" "}
        {ARR_TRAJECTORY[active].arrLabel} · {ARR_TRAJECTORY[active].artists}. These figures are Target Projections, not historical results.
      </p>
    </div>
  );
}

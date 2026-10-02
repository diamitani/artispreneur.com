/**
 * One Must Act — calculator for Patrick Diamitani's goal theory.
 *
 *   100  = the goal          1 = the whole (a complete foundation)
 *   2–99 = the multipliers   0 = the start
 *   O = W × m1 × m2 × … × mk   (W = wholeness, 0–1)
 *
 * Pure functions, no dependencies: safe on the server, in the browser and in
 * any agent tool. See .claude/skills/one-must-act/SKILL.md for the method.
 */

export interface Multiplier {
  name: string;
  /** Effect on the outcome: > 1 helps, 1 is neutral, < 1 shrinks, 0 erases. */
  factor: number;
  /** Optional share of the distance this member carries (0–100). */
  share?: number;
}

export interface FoundationItem {
  item: string;
  done: boolean;
}

/** Wholeness W: the fraction of foundation items that are complete (0–1). */
export function wholeness(items: FoundationItem[]): number {
  if (!items.length) return 0;
  return items.filter((i) => i.done).length / items.length;
}

/** Total multiplier M = m1 × m2 × … (1 when there are none: 1 × 1 = 1). */
export function totalMultiplier(multipliers: Multiplier[]): number {
  return multipliers.reduce((m, x) => m * Math.max(0, x.factor), 1);
}

/** O = W × M. */
export function outcome(w: number, multipliers: Multiplier[]): number {
  return clamp01(w) * totalMultiplier(multipliers);
}

/** What multiplying before you are whole costs: (1 − W) × M. */
export function shortfall(w: number, multipliers: Multiplier[]): number {
  return (1 - clamp01(w)) * totalMultiplier(multipliers);
}

/** The total multiplier needed to reach the goal from wholeness W (Infinity at W = 0). */
export function requiredMultiplier(w: number, goal = 100): number {
  const x = clamp01(w);
  return x === 0 ? Infinity : goal / x;
}

/** Default share of the distance per member: goal ÷ n, where n = you + multipliers. */
export function shares(multiplierCount: number, goal = 100): { members: number; each: number } {
  const members = 1 + Math.max(0, Math.floor(multiplierCount));
  return { members, each: goal / members };
}

export type Stage = "0" | "1" | "2-99" | "100";

/** Where you are on the ladder. Multiplying only counts once W = 1. */
export function stage(w: number, result: number, goal = 100, threshold = goal): Stage {
  if (clamp01(w) < 1) return "0";
  if (result >= threshold) return "100";
  return result > 1 ? "2-99" : "1";
}

export interface Diagnosis {
  result: number;
  reached: boolean;
  causes: string[];
}

/** Mode 3 — why a result fell short of the threshold. */
export function diagnose(input: {
  foundation: FoundationItem[];
  multipliers: Multiplier[];
  goal?: number;
  threshold?: number;
  goalIsDefinite?: boolean;
  /** Actual measured result, when known (otherwise the model's outcome is used). */
  actual?: number;
}): Diagnosis {
  const goal = input.goal ?? 100;
  const threshold = input.threshold ?? goal;
  const w = wholeness(input.foundation);
  const result = input.actual ?? outcome(w, input.multipliers);
  const causes: string[] = [];
  if (input.goalIsDefinite === false) causes.push("The goal was not definite (no number or date), so it could not be hit or missed.");
  const missing = input.foundation.filter((i) => !i.done).map((i) => i.item);
  if (missing.length) causes.push(`Not yet whole (W = ${w.toFixed(2)}): missing ${missing.join(", ")}.`);
  for (const m of input.multipliers) {
    if (m.factor <= 0) causes.push(`${m.name} is a zero: it erases the whole product.`);
    else if (m.factor < 1) causes.push(`${m.name} is below 1 (×${m.factor}): it shrinks the result.`);
  }
  if (!causes.length && result < threshold) {
    causes.push(`Whole, with no weak multipliers, but the team is too small: a total multiplier of ${requiredMultiplier(w, goal).toFixed(0)} is needed and you have ${totalMultiplier(input.multipliers).toFixed(1)}.`);
  }
  return { result, reached: result >= threshold, causes };
}

function clamp01(n: number): number {
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0;
}

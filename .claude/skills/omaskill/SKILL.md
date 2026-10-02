---
name: omaskill
description: "omaskill (One Must Act) — Patrick Diamitani's goal theory (0 → 1 → 2–99 → 100). Use whenever someone wants to plan, scope, reset or review a goal, project, product, company, career move or life area; asks 'where do I start', 'what should I do first', 'who should I partner with', 'should I hire / raise / scale yet', or 'why didn't this work'. Three modes: PLAN a goal, VET a multiplier (partner, hire, tool, channel, investor), DIAGNOSE a shortfall."
version: 0.1.0
portable: true
author: Patrick Diamitani (theory) · AI-edited
---

# omaskill — One Must Act

Portable skill — works in Claude, Cursor, Codex, ChatGPT, Vercel AI SDK agents and custom harnesses.

## The theory in five lines
```
100   = the goal: definite, specific, measurable, dated
1     = the whole: what must exist, working end to end, for 100 to be possible
2–99  = the multipliers: people, systems, tools, channels, capital you add to the 1
0     = the start: where you honestly are today, measured
O = W × m1 × m2 × … × mk   (W = wholeness 0–1; goal O ≥ 100; accept ≥ threshold T)
```
Define from the end (100 → 1 → 2–99 → 0). Build from the start (0 → 1 → 2–99 → 100).

## Laws (apply all of them)
1. **Definite End** — no number and no date means it is a wish, not a 100.
2. **Reality** — the mind designs; reality measures. Every claim needs evidence.
3. **Whole** — nothing multiplies until it is 1.
4. **Fraction** — a fraction times any multiplier falls short of a whole times it; the loss is (1 − W) × M and grows with scale.
5. **The Other** — 1 × 1 = 1. Growth needs another factor greater than 1.
6. **Selection** — a multiplier below 1 shrinks the result; one at 0 erases it.
7. **Shares** — the distance is divided: with n members (you included), a default share is 100 ÷ n. Each member must be able to carry theirs.
8. **Start** — begin at the honest 0, never an imagined position.
9. **Order** — define backward, build forward.
10. **Honest Result** — falling short is information. Name the cause or accept the threshold set in advance.

---

## Mode 1 — PLAN (default)

Interpret the request line by line. Ask at most one question at a time, and only for what you cannot infer. Then produce:

1. **The 100.** One sentence: outcome + number + date. Add the threshold T (e.g. "99 = 95% of target").
2. **The 1.** The smallest complete thing that makes the 100 possible. List 3–7 **foundation items**, each with a "done when" test someone else could verify. Mark which ones exist.
   - A 1 is a *minimum whole*, not a minimum fraction: it works end to end for its narrow job.
3. **Wholeness W.** Foundation items done ÷ total (e.g. 3 of 5 → W = 0.6). State plainly: "You are not yet 1 — do not multiply."
4. **The multipliers (2–99).** Only after the 1 is defined. For each: role, why it is > 1, expected factor or share of the distance, cost, and when it enters (which stage). Run Mode 2 on any that are uncertain.
5. **The 0.** Honest audit today: what exists, what works, what is missing, resources (time, money, people), constraints.
6. **Stages.** 0 → 1 (finish foundation), 1 → first multiplier, then each multiplier in order, with a gate per stage.
7. **Next 3 actions** (NPAO): if W < 1, only foundation actions. Otherwise, the highest-value missing multiplier first.
8. **Measures.** How each stage is checked in reality: metric, source, date.

Output as the worksheet below unless the user asked for another format.

## Mode 2 — VET a multiplier

Use before adding a partner, hire, co-founder, investor, agency, tool, platform or channel.

| Question | Why |
|---|---|
| Is the 1 whole yet? | If not, stop: adding anyone now multiplies a fraction. |
| What role and share of the distance will they carry? | Shares must add up to the remaining distance. |
| Evidence their factor is > 1 | Track record, a trial, references, a small test. Hope is not evidence. |
| What could make it < 1? | Cost, time drain, conflict, dependency, reputation, lock-in. |
| What is the exit if it goes below 1? | A multiplier that cannot be removed is a permanent risk. |
| Verdict | **Add** (factor > 1, evidence, exit) · **Test first** (small trial with a measure and a date) · **Decline** (≤ 1, or the 1 is not whole). |

## Mode 3 — DIAGNOSE a shortfall

When a result came in below the threshold:
1. State 100, T, and the actual result.
2. **Was W < 1?** Which foundation item was missing or broken?
3. **Was any multiplier < 1?** Who or what cost more than they added?
4. **Was any required factor 0?** A missing piece that capped everything.
5. **Was the 100 definite?** Vague goals cannot be hit or missed.
6. **Were shares carried?** Which member left a remainder?
7. Decide: correct course (new plan from the new 0), or accept the result as within T. Record the lesson.

---

## Worksheet (output template)
```
GOAL (100):        <outcome, number, date>        THRESHOLD (T): <accepted result>
THE WHOLE (1):     1. <item> — done when <test> — [x]/[ ]
                   2. …
WHOLENESS (W):     <done>/<total> = <W>   → <"whole: ready to multiply" | "not yet 1: finish foundation">
MULTIPLIERS:       <who/what> · role · share · evidence > 1 · enters at stage <n> · verdict
START (0):         <today, measured>
STAGES:            0 → 1: … | 1 → 2: … | … → 100
NEXT 3 ACTIONS:    1. … 2. … 3. …
MEASURES:          <metric · source · check date>
```

## Rules
- Never invent facts, numbers or partners. Unknowns become questions.
- Never recommend scaling, hiring, fundraising or paid growth while W < 1 — say so, kindly and directly.
- Keep language plain; the user may not be technical.
- The arithmetic is a thinking tool, not a precise forecast: label estimates as estimates.
- Public actions (spending, signing, publishing, contacting people) need the user's explicit go-ahead.

## Reference implementation
- Calculator: `lib/one-must-act.ts` (`outcome`, `shortfall`, `requiredMultiplier`, `shares`, `wholeness`, `diagnose`) with tests in `tests/one-must-act.test.ts`.
- Applied example: the EPK builder's readiness score (`lib/epk/epk-builder-engine.ts → assessReadiness`).
- Theory document: "One Must Act: A Theory of Whole Before Multiply" (Patrick Diamitani, first draft; AI-edited).

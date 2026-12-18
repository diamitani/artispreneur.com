# Master Agent Memory — DECISIONS
# Dated decision log: what, why, who decided. Append; don't rewrite history.

## 2026-12-18
- Built build-team org (14 roles + master) as repo artifacts, not a second runtime —
  AGENTS.md forbids it. Inert to app build (no manifest.json; agents:build output unchanged).
- Chose repo-as-source + Hermes-profile as live zone for skills; registry synced both ways.
- Flagged pre-existing failures to PR #492: Cloudflare Workers "artispreneur" red on main,
  vitest `@/` alias missing (skill-registry test fails to collect on clean main).

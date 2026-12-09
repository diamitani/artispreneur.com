# Changelog

## 2.0.0 (2026-11-10)
- Now bundles all 48 Artist Shop skills as standalone skills (previously 5 wrapper skills that called the MCP server).
- Every skill rewritten into one strict template with trigger-rich descriptions, quality checks, guardrails, and hand-offs. Removed internal platform text, in-app tool calls, and prices so each skill works in any harness.
- Corrected the royalty model: SoundExchange is not a PRO; The MLC handles US streaming mechanicals; registration of copyright is optional; S-corp is a tax election, not an entity type.
- Added all 42 Label Team roles as skills (264 playbooks) from the repo's `agents/label-team/`: one skill per role with each playbook in `references/`, plus a `label-team` router skill.
- Added the real Artispreneur logo, README, and skills catalog.
- Removed the `find-artist-skills` helper (the skills now ship in the package). Kept `get-started`, `plan-release`, `check-release-readiness`, `draft-epk`, which fall back to full skills when the MCP server is not connected.

## 1.1.3
- Read-only MCP plugin with five helper skills.

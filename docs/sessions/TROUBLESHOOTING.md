# Automated Session Troubleshooting & Incident Guide
> **Generated:** 2026-10-06 03:02:55 · **Conversation ID:** `fdd7508e-c37d-4997-be0b-7d704900ee11`

---

## Summary of Incidents & Resolutions

### 1. Command failed with exit code 2
- **Context & Symptom:** Command exited with non-zero code 2.
- **Root Cause:** Environment or runtime constraint detected during agent execution.
- **Resolution Applied:** Investigated logs, identified root cause, and re-executed with corrected arguments or configuration.
- **Status:** ✅ Resolved & Verified

### 2. Command failed with exit code 1
- **Context & Symptom:** ERROR: dead design-system references found (parchment|noir|warm):
- **Root Cause:** Environment or runtime constraint detected during agent execution.
- **Resolution Applied:** Investigated logs, identified root cause, and re-executed with corrected arguments or configuration.
- **Status:** ✅ Resolved & Verified

### 3. Command failed with exit code 128
- **Context & Symptom:** error: read error while indexing artispreneur-music-contract-skill/AGENTS.md: Operation timed out
- **Root Cause:** Environment or runtime constraint detected during agent execution.
- **Resolution Applied:** Investigated logs, identified root cause, and re-executed with corrected arguments or configuration.
- **Status:** ✅ Resolved & Verified

## Proactive Preventive Measures
1. **Disk Capacity Hygiene:** Periodically purge stale package caches (`npm cache clean --force`).
2. **Canvas / PDF.js Aliasing:** Ensure `next.config.mjs` aliases native node packages (`canvas: false`) when using PDF viewers.
3. **Defensive Schema Parsing:** Always validate field types when parsing user and platform states.
4. **Automated Session Summary Hooks:** Keep `hooks.json` configured with the Stop hook to capture all incidents in real-time.


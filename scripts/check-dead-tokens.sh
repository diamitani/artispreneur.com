#!/usr/bin/env bash
#
# check-dead-tokens.sh — design-system drift guard (Phase 0 item 4).
#
# Fails the commit if dead theme references (parchment | noir | warm) appear in
# shipped source. The site runs the white "Signal" theme; those words only
# belong in intentional prose, never in code or user-visible copy.
#
# Wiring: no .husky in this repo, so run via `npm run precommit` before
# committing (or install husky and add this script to .husky/pre-commit).
#
# Scanned:  app/ components/ lib/ public/
# Skipped (intentional, not dead-theme code):
#   docs/, SYSTEM_GUIDE.md  — historical design records of the editorial/noir
#                             exploration; kept as documentation on purpose.
#   data/                   — course + listing copy where "warm" is legitimate
#                             prose (e.g. "warm relationship", "warm engagers").
#   scripts/                — this check itself mentions the pattern by design.
#   .git/ node_modules/ .next/ — generated / vendored, never committed source.
#
set -euo pipefail
cd "$(dirname "$0")/.."

PATTERN='parchment|noir|warm'
hits=$(grep -rniE --exclude-dir=epk-showcase "$PATTERN" app components lib public 2>/dev/null || true)

if [ -n "$hits" ]; then
  echo "ERROR: dead design-system references found (parchment|noir|warm):" >&2
  echo "$hits" >&2
  echo "" >&2
  echo "Map them to real Signal tokens (see tailwind.config.ts / app/globals.css)" >&2
  echo "or move intentional prose into docs/ or data/." >&2
  exit 1
fi

echo "design-token check OK — no dead theme references in source."

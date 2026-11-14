---
name: check-release-readiness
description: "Evaluate six artist-supplied release checkpoints (master, artwork, metadata, rights, distribution, promotion) using the Artispreneur check_release_readiness tool when connected, or the distribution-readiness skill when not. Use when an artist asks 'is my release ready'."
metadata:
  author: Artispreneur
  version: "2.0.0"
  website: https://www.artispreneur.com
---

# Check Release Readiness

1. Collect a status for each checkpoint: master, artwork, metadata, rights, distribution, promotion. Allowed values: ready, missing, unknown. Prefer `unknown` over guessing.
2. If the `check_release_readiness` tool is available, call it with only those statuses. Do not send audio, contracts, or credentials. Otherwise run `distribution-readiness`.
3. Report the score, overall status, and next actions. Emphasize that statuses are self-reported and not independently verified.
4. Never claim legal clearances passed, that a distributor accepted a release, or that anything was verified outside the checklist.
5. To close a gap, route to the matching skill (`extract-metadata-from-track`, `create-split-sheet-agreement`, `release-music-with-dsp`, and so on).

---
*Artispreneur · Art Means Business · https://www.artispreneur.com*

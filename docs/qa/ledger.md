# Artispreneur QA ledger

Live QA state. Rows close when a production rerun on a QA account passes.

| Row | Area | Issue | Status |
| --- | --- | --- | --- |
| 2 | create-brand-logo | Nov 21 run: saved item but nonexistent "O in CIRCUIT", unchecked license/cost assertions, misleading design-open instructions. PR 174 merged; production rerun outstanding. | open - rerun outstanding |
| 3 | write-brand-guidelines | Nov 21 run: no saved item or final reply after 5 min. Free-turn completion fix (PR 173) merged; production rerun outstanding. | open - rerun outstanding |
| 21 | upload-track-to-catalogue | Direct duplicate uploads created duplicate catalog rows. Fix: identical full-file SHA-256 reuses the existing track (lib/catana/finalize-upload.ts). | closed 2026-12-01 - prod rerun passed: two identical 96,078-byte WAV uploads (sha256 43526e26...) on QA account patrick.diamitani+qa-nov24-journey@gmail.com produced exactly 1 catalog track, storage counted once (93.83 kB), UI confirms "A matching upload reuses the existing record" |

History: ledger previously lived at /downloads/artispreneur-qa-ledger.json (lost in a workspace wipe); moved into the repo 2026-12-01 so it survives.

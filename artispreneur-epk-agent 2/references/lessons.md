# Lessons (test runs)

## Pat Dia (pat-dia_b4254871), the spec reference case
- Apple iTunes Lookup gives the cleanest catalog (dates, durations, genre tags, 30-second previews). Spotify pages are JS-heavy and can show 0 listeners; hide that.
- YouTube "Provided to YouTube by…" descriptions carry label, producer and composer, and found the "No Lie (Cold World)" production credit.
- The catalog is split across "Pat Dia" and "Patrick Diamitani", so match on aliases and ask for a profile merge.
- Sound Summary™ reproduces the spec exactly: 7 of 8 confident keys minor, 78 BPM, 1,897 Hz, 1:54 → "Warm, minor-key Alternative/Downtempo at a slow 78 BPM, mostly compact tracks."
- Only YouTube had engagement data → "Insufficient data" (the fixture has no social numbers at all).
- Stops at G1 (email not confirmed, no artist statement, 1 of 3 stated facts) and G6 (Q-WRITE, rates). It renders only as a preview.
- First-draft stat tiles were weak ("100% in-house"), so stats now come only from ledger facts.
- Album portraits used as a landscape hero look soft (640 px); the file check flags it.

## Nova Reyes (fictional fixture)
- Shows the full ready path: all gates pass, Engaged 68 (Instagram + TikTok + YouTube), Proof storyline from a recent highlight, DJ + producer modules.
- The rule-based bio came out at 111/199 words (short of 150/300), so the Writer is required. A Writer reply passed the audit on its first try.
- The booking view ran to 5 pages in print and auto-fit brought it to 4. Media printed press alone on page 2 until sections were kept whole.
- A QA false positive (a $1,500 rate matched a fee value) taught the privacy check to ignore amounts the artist opted to show.

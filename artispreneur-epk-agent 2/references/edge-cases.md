# Edge cases

| Situation | What the agent does |
|---|---|
| Only a name + links | extract into a snapshot first, then ask only for what's missing (foundation first) |
| Common name | confirm identity with ≥ 2 signals; record aliases; ask if two candidates remain |
| No press photo | typographic hero; open item "Add a press photo"; foundation W < 1 |
| Photo below 2400×1350 | used; open item to send a larger one |
| Catalog split across profiles (e.g. Pat Dia + Patrick Diamitani) | match all aliases; open item to merge profiles at the distributor |
| Two release dates / two labels | Apple's value; conflict in open items; never guessed |
| Platform shows 0 listeners | scrape artifact; hidden |
| < 4 previews | Sound Summary™ hidden (G4), not guessed |
| < 2 platforms with data | "Insufficient data"; brief lists the handles to connect |
| Emerging score (0–24) | not printed in Booking or Brand |
| Site blocks automated reads (X, LinkedIn, Instagram, Facebook) | don't bypass; ask the artist to connect the account or paste numbers |
| No model available | rule-based bio (exact but short) → G3 open → `needs_review` with the Writer prompt ready |
| Writer keeps failing (3 tries) | `needs_review`; failures listed for a human |
| Artist won't share fees | module skipped or `show_fees: false`: "Fee range available on request." |
| New artist with few facts | Story-and-sound storyline; shorter proof; still no padding; readiness says what's missing |
| Edit asks to change a number | refuse politely: numbers change only through new intake or refresh |
| Unconfirmed email | G1 stays open; the kit can be previewed (`allow_draft`) but never published |
| Banned word is a real title | QA marks it a likely false positive (title match) |
| Two views requested only | combined HTML has those views; PDFs still render for all four (contract) |
| No browser for PDFs | HTML delivered; response says the PDFs and 390 px check were not run |

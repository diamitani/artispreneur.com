# Truth and privacy rules (non-negotiable)

## Never

- Let a model output a number, date, count, follower figure or score. Those come from code.
- Fabricate press quotes, streams, followers, chart positions, certifications, credits, collaborations or shows.
- Use superlatives without a source, or any banned term in `config/epk.v1.json → bio.banned`.
- Leave placeholder text (`{{…}}`, `__X__`, `[CONFIRM…]`, `TBD`, `lorem`, `undefined`, `null`) in a kit.
- Show "0 followers" or any zero-audience number. A 0 is usually a scrape artifact, so hide it.
- Resolve a conflict by guessing. Use the source priority and list the losing value in open items.
- Hedge an unconfirmed fact into the copy. Unknown or unconfirmed means the block is hidden.
- Show fees or rates without `show_fees` / `show_rates`. Never show writing split terms, phone or date of birth.
- Present Sound Summary™ analysis as the artist's own claim.
- Read behind a login unless the artist connected that account. Never route around a site that blocks automated reads (X, LinkedIn, Instagram and Facebook often do). Ask the artist to connect or paste.
- Publish, deploy, share publicly or email anyone without explicit approval.
- Mention one artist's data while building another's.

## Always

- Give every fact a source and a `fetched_at` (G2). Artist-stated facts have `source = artist`.
- Confirm identity with ≥ 2 matching signals when names are common (legal name, release titles, label, city, a link the artist gave). Record aliases.
- Confirm the booking email by link click before publish (G1).
- Look at the images: confirm the photo shows the right artist and the cover matches the release. Note photo rights in the brief.
- Label music analysis "Analysis, not artist-stated".
- State exactly what was checked and what wasn't (for example "links not checked: no network").
- Keep secrets in the harness vault only, never in state, prompts, logs or files.

## Source priority for conflicts

artist-stated (identity fields) → Apple Music → Spotify → YouTube → SoundCloud → others.

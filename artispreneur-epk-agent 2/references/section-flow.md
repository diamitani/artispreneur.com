# Section flow (spec v1.0, deterministic)

Same intake + same platform snapshot → byte-identical HTML, PDFs, brief and CSV. Code computes every
fact first; the bio is written last because it draws on the catalog, the Sound Summary™ and the add-ons.
Thresholds live in `config/epk.v1.json` (version `epk.v1`). Engine: `scripts/flow.py`.

```
submission.json = intake (artist) + snapshot (platform reads, each with fetched_at) [+ writer_output]
  Stage 1 intake ............ G1  needs_input
  facts ledger .............. G2  needs_review
  Stage 3 catalog + sound ... G4  hide Sound block / needs_input (no release)
  Stage 4 social + score .... G5  "Insufficient data"
  Stage 5 add-ons ........... G6  needs_input
  Stage 2 bio: plan → Writer → audit ... G3  retry ≤ 3 → needs_review
  One Must Act plan → render (4 views, 4 PDFs) → G7 + Jev QA → ready | failed
```

## The ten determinism rules (spec)

1. **Facts come from code.** Counts, dates, followers, scores, ordering and band words are pure functions with tests. A model never outputs a number.
2. **Snapshots, not live reads.** Every platform read is saved with `fetched_at`; re-render uses the snapshot; only "refresh" re-reads.
3. **Model output is schema-locked.** Writer returns `{slot: {text, fact_ids[]}}` JSON, temperature 0; model id and prompt version saved in state.
4. **Words are cached.** Same plan hash (facts + slot plan + prompt version) → cached copy, no new call (`cache/writer/<plan_hash>.json` or `writer_output` in the submission).
5. **Fixed sort keys.** Every list has a primary sort and a tiebreaker (usually title A–Z). Only "Popular" keeps API order.
6. **Fixed rounding and formats.** Half-up rounding; thousands separators; dates "Mar 30, 2024"; durations m:ss.
7. **Unknown = hidden.** A missing or unconfirmed value hides its block and goes to open items.
8. **Conflicts are listed, not resolved by AI.** Priority: artist-stated (identity) → Apple → Spotify → YouTube → others; the losing value goes to open items.
9. **Versioned config.** One file; version printed in the brief.
10. **Edits can't touch facts.** Only whitelisted copy changes; facts change only by new intake or refresh.

## Stage 1: intake (form steps: identity and type → links → files → type questions → review)

| Field | Key | Required | Rule |
|---|---|---|---|
| Artist / stage name | `artist_name` | yes | 2–60 chars, trimmed |
| Legal name | `legal_name` | no | shown in copy only if `show_legal_name` |
| Also known as | `aliases[]` | no | up to 5; used to match platform profiles |
| Artist type | `artist_type[]` | yes | 1–2 of: solo_performer, band, dj, producer, songwriter, session_musician |
| Genres | `genres[]` | yes | 1–3, order kept, first = primary |
| Home city | `city` | yes | one place; conflicts go to open items |
| Booking email | `contact_email` + `email_confirmed` | yes | valid, not a placeholder, **confirmed by link click** |
| Team | `team[]` | no | name, role (Manager, Agent, Publicist, Label), email |
| Label | `label` | no | shown only if confirmed current |
| Artist statement | `artist_statement` | yes | 40–400 words, the artist's own words |
| Three facts only you know | `stated_facts[3]` | yes | 5–40 words each; source = artist |
| Career highlights | `highlights[]` | no | up to 8; each needs a date |
| Audience views | `views[]` | yes | default all four |
| Pronouns | `pronouns` | no | he/him, she/her, they/them (else the name is repeated) |

**Links** (`links.spotify / apple / youtube / soundcloud / instagram / tiktok / other[]`): https only, the
accepted host for that platform, artist pages for Spotify (`/artist/`) and Apple (`/artist/`), not a
private host, tracking parameters stripped, deduplicated. If `snapshot.link_checks[url]` is present it
must be 200; when absent, the brief says "link resolution not checked". A failed link is kept out and listed.

**Files:** `photo_landscape` (JPG/PNG/WEBP, 2400×1350, hero) · `photo_portrait` (1350×1800, About) ·
`logo` (SVG/PNG) · `cover_art[]` (1400², matched to releases by `release` or file name) · `stage_plot` ·
`input_list`. Below the minimum = used, with an open item. No landscape photo = typographic hero and an open item.

**Press:** https URL required; quote ≤ 40 exact words. **G1** = required fields + a resolving Spotify or
Apple Music artist link + confirmed email. Fail → `needs_input` with the exact fields.

## Facts ledger (G2)

`{id, key, value, source, source_url, fetched_at, confirmed}`. Ids are assigned in a fixed order:
identity → email → releases (newest first) → counts → credits → popular → sound → engagement → add-on answers.
G2 fails if any fact lacks a source or a timestamp. Conflicts (e.g. two release dates) use the priority
order and are listed in open items.

## Stage 3: discography + Sound Summary™

1. Rows for `artist_name` + `aliases` from Apple (primary) and Spotify (secondary). Secondary releases are added only when no primary release has the same normalized title; date differences become conflicts.
2. **One recording** = same normalized title (lowercase, no punctuation, no "feat." part) + duration within 2 s; the earliest date is kept.
3. **Classify:** Album ≥ 7 tracks (or labelled album with ≥ 3) · EP 3–6 · Single 1–2 · Credit (artist on someone else's release).
4. **Counts:** releases_total, recordings_total, albums, eps, singles, credits, first/latest release date.
5. **Display:** Featured latest (1 card, any format) · Featured albums/EPs newest first (2 cards) · Singles newest first, ties A–Z, 8 rows then "View all on Spotify" · Credits newest first, 5 rows · Popular: Spotify top tracks in API order, 5 rows. Card: cover · format · year · title · date · duration or track count · label if confirmed · one sentence (Writer `cards`, else a fixed format) · one link (Spotify → Apple → YouTube).
6. **Sound Summary™:** previews (≤ 12; extraction picks the newest 6 releases + top 6 popular, no duplicates). Per preview: key + mode + confidence, detected tempo, brightness (Hz), RMS. Felt tempo = detected ÷ 2 when detected > 130. Keys with confidence < 0.60 are marked low and left out of the mode count.

| Measure | Computed from | Bands |
|---|---|---|
| Mood | share of minor among confident keys | ≥ 70% minor-key · ≤ 30% major-key · else mixed-key |
| Tempo | median felt BPM | < 80 slow · 80–99 mid-tempo · 100–119 upbeat · ≥ 120 high-energy |
| Texture | median brightness | < 1,500 dark · 1,500–2,499 warm · ≥ 2,500 bright |
| Length | median recording duration | < 2:00 compact · 2:00–3:59 standard-length · ≥ 4:00 extended |
| Lane | top 3 genre tags by count | count order, ties A–Z |
| Themes | words in ≥ 2 titles | "themes from titles" |

Template: `{Texture}, {Mood} {Lane1}/{Lane2} at a {Tempo} {BPM} BPM, mostly {Length} tracks.`
**Pat Dia check:** 7 of 8 confident keys minor (88%), median 78 BPM, 1,897 Hz, 1:54 → *"Warm, minor-key
Alternative/Downtempo at a slow 78 BPM, mostly compact tracks."* (asserted by `test_agent.py`).
**G4:** ≥ 1 release; ≥ 4 previews or the Sound block is hidden; counts in the kit equal counts in state.

## Stage 4: social links + Engagement Score (engagement_v1)

Tile order: Spotify → Apple Music → YouTube → SoundCloud → Instagram → TikTok → Bandcamp → Website → others A–Z.
A tile's stat line prints only when the API returned it and it is ≥ 1,000 (`min_public_count`), unless
`show_small_counts`; otherwise "Listen" or "Follow".

A platform **has data** with an audience count and ≥ 3 posts in the last 90 days (up to 12 most recent),
counted back from the snapshot's `fetched_at`.

| Platform | Audience A | Interactions per post | Rate denominator |
|---|---|---|---|
| YouTube | subscribers | likes + comments | views per video |
| TikTok | followers | likes + comments + shares | views per video |
| Instagram | followers | likes + comments | followers |
| SoundCloud | followers | likes + comments + reposts | plays per track |
| Spotify, Apple Music | followers / monthly listeners | not public | not scored (reach only) |

E = rate ÷ 6% × 100 (cap 100) · C = avg comments ÷ A ÷ 0.5% × 100 · K = posts in 30 days ÷ 12 × 100 ·
G = 50 + 10 × 30-day growth %, clamped 0–100 (needs `audience_30d_ago`). S = 0.5E + 0.2C + 0.2K + 0.1G; with
no G, S = (0.5E + 0.2C + 0.2K) ÷ 0.9. **Score = round_half_up(Σ A_p ÷ ΣA × S_p).**

| Score | Tier | Fixed sentence (code fills numbers) |
|---|---|---|
| 75–100 | Highly engaged | "{artist}'s fans respond: {top_er}% engagement on {top_platform}, with {posts_30d} posts in the last 30 days." |
| 50–74 | Engaged | "{artist}'s audience interacts consistently: {top_er}% engagement on {top_platform}." |
| 25–49 | Building | "{artist} is building an active base across {n_platforms} platforms." |
| 0–24 | Emerging | not printed in Booking or Brand |
| < 2 platforms | Insufficient data | no score; the brief lists which handles to connect |

"Strongest on {platform}." names the highest S. **G5:** the printed number equals the recomputed number.

## Stage 5: add-ons by artist type

| Type | Technical rider | Hospitality | Performance fees | Production / session rates | Questions |
|---|---|---|---|---|---|
| Solo performer | yes | yes | yes | no | Q-PERF |
| Band / group | yes (full: inputs, monitors) | yes | yes | no | Q-PERF + Q-BAND |
| DJ | yes (DJ setup) | yes | yes | no | Q-PERF + Q-DJ |
| Producer / beatmaker | optional | optional | optional | yes | Q-PROD |
| Songwriter / topliner | no | no | no | yes | Q-WRITE |
| Session musician | optional | no | yes (day rate) | yes | Q-SESSION |

Two types = the union (yes beats optional). Rider fields: headcount, set_lengths (15/30/45/60/90),
setup_min, inputs[], monitors, backline[], brings[], dj {players, mixer, booth_monitor}, power, engineer.
Fees: local [min, max], travel [min, max], deposit_pct, travel_terms (buyer / included / negotiable),
show_fees. Rates: lease, exclusive, day, split_note (never public), show_rates. Question sets:
Q-PERF (shows_12mo*, notable_venues, largest_crowd, available_regions, willing_to_travel) ·
Q-BAND (members*, travel_party) · Q-DJ (genres_played*, residencies, mix_links) ·
Q-PROD (credits*, daw_gear, turnaround_days, stems_mixing; platform credits also satisfy credits) ·
Q-WRITE (pro*, publishing_admin, cuts) · Q-SESSION (instruments*, remote_recording, notable_sessions). (* = required)

**G6:** every "yes" module is complete or listed in `addons.skipped`; skipped modules are hidden, never
filled. Hidden fees print "Fee range available on request." Answers with a date or link become facts
(source = artist).

## Stage 2: bio (written last)

Storyline: highlight in the last 12 months → **Proof** · largest audience < 1,000 → **Story and sound** ·
< 50,000 → **Momentum** · else **Scale**. Beats Origin → Tension → Proof → Mission, each tied to fact ids.

| Slot | Short (50) | Standard (150) | Long (300) |
|---|---|---|---|
| S1 Identity | name, aka, city, role, genres | same | same + statement |
| S2 Sound | Sound Summary™ one-liner | same | + themes from titles, lane |
| S3 Catalog | release count + first year | first release, follow-ups by date | full arc by year |
| S4 Proof | — | top credit or highlight | up to 3 highlights / credits / press |
| S5 Now | — | latest release | latest + what's next (if stated) |
| S6 Beyond music | — | one stated fact | stated facts |

Outputs: bio.short / standard / long (±10%), one_line_pitch ≤ 25, tagline ≤ 15, each entry with `fact_ids`.
The audit (G3) is described in `references/writer.md`. The rule-based fallback fills every slot from facts;
it is exact but usually short of length. That is by design: the Writer has to do the writing.

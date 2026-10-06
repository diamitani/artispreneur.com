# Pat Dia · EPK brief

_slug `pat-dia_b4254871` · version 2 · schema epk.v1 · config epk.v1 · engagement engagement_v1 · writer writer_v1 (rule-based) · snapshot 2026-10-01T00:00:00Z_

## 1. Status and gates

**Status:** needs_input · **Jev verdict:** WARN

| Gate | Result | Detail |
|---|---|---|
| G1 | fail | artist_statement, stated_facts, email_confirmed |
| G2 | pass | 50 facts, all with source + time |
| G3 | fail | bio.long: 179 words (needs 270-330); bio.standard: 107 words (needs 135-165) |
| G4 | pass | 23 releases; Sound Summary™ shown |
| G5 | pass | printed None = recomputed None |
| G6 | fail | rates.lease|exclusive|day|split_note, Q-WRITE.pro |
| G7 | pass | 7 files, tokens, contrast, 390 px, PDF pages checked; links not checked |

## 2. One Must Act plan

- Decision: **draft** · W = 0.6
- 100: every requested view >= 90 (Label-Grade) with its audience requirement; G1-G7 pass; Jev verdict PASS
- Booking view: 30 / 100 · Needs Work · needs real shows (Q-PERF or highlights) and a complete technical rider → not yet
- Media view: 30 / 100 · Needs Work · needs a real press quote → not yet
- Brand Partnership view: 30 / 100 · Needs Work · needs an Engagement Score (2+ platforms with data) → not yet
- General view: 30 / 100 · Needs Work · needs a real press quote or real shows → not yet
- Foundation:
  - [ ] Identity + confirmed booking email — Pat Dia · gptpat123@gmail.com · confirmed=False
  - [x] Press photo — landscape photo supplied
  - [x] Latest release — Sunshine · 2024-05-01
  - [x] A place to listen — 4 streaming link(s)
  - [ ] Real bio (artist's words + audited copy) — G3 fail; statement/facts missing
- Next actions (NPAO):
  - [Necessity] Provide: Identity + confirmed booking email
  - [Necessity] Provide: Real bio (artist's words + audited copy)
  - [Necessity] Q-WRITE: complete it or mark it skipped (missing Q-WRITE.pro).
- Rejected multipliers (kept out of the kit):
  - Engagement Score: insufficient data (0 platform(s) with data, 2 needed); not printed
  - file_below_min: cover_art: 1200×630px is below the 1400×1400px minimum; it is used but may look soft. Send a larger file.
  - file_below_min: cover_art: 640×640px is below the 1400×1400px minimum; it is used but may look soft. Send a larger file.
  - file_below_min: cover_art: 720×720px is below the 1400×1400px minimum; it is used but may look soft. Send a larger file.
  - file_below_min: photo_landscape: 640×640px is below the 2400×1350px minimum; it is used but may look soft. Send a larger file.
  - file_below_min: photo_portrait: 1080×1080px is below the 1350×1800px minimum; it is used but may look soft. Send a larger file.
  - split_profiles: The catalog is split across 2 artist profiles (Pat Dia, Patrick Diamitani). Ask the distributor to merge them so counts combine.

## 3. Facts ledger

| id | key | value | source | fetched |
|---|---|---|---|---|
| f_001 | artist_name | Pat Dia | artist | 2026-10-01 |
| f_002 | legal_name | Patrick Diamitani | artist | 2026-10-01 |
| f_003 | aliases | ["Patrick Diamitani"] | artist | 2026-10-01 |
| f_004 | city | Chicago, IL | artist | 2026-10-01 |
| f_005 | artist_type | ["producer", "songwriter"] | artist | 2026-10-01 |
| f_006 | genres | ["Hip-Hop", "Downtempo", "Alternative"] | artist | 2026-10-01 |
| f_007 | stated_fact_1 | Producer and songwriter. Founder of Artispreneur, Inc. | artist | 2026-10-01 |
| f_008 | contact_email | gptpat123@gmail.com | artist (unconfirmed) | 2026-10-01 |
| f_009 | release_1 | {"title": "Sunshine", "format": "single", "date": "2024-05-01", "tracks": 1} | apple | 2026-10-01 |
| f_010 | release_2 | {"title": "Harp About It", "format": "single", "date": "2024-04-13", "tracks": 1} | apple | 2026-10-01 |
| f_011 | release_3 | {"title": "Sway", "format": "single", "date": "2024-04-12", "tracks": 1} | apple | 2026-10-01 |
| f_012 | release_4 | {"title": "Deep", "format": "single", "date": "2024-04-07", "tracks": 1} | apple | 2026-10-01 |
| f_013 | release_5 | {"title": "Go West Young Man", "format": "single", "date": "2024-03-30", "tracks": 1} | apple | 2026-10-01 |
| f_014 | release_6 | {"title": "Into the Night", "format": "single", "date": "2023-06-08", "tracks": 1} | apple | 2026-10-01 |
| f_015 | release_7 | {"title": "No Lie (Cold World) [feat. Marty Baller]", "format": "single", "date": "2023-04… | apple | 2026-10-01 |
| f_016 | release_8 | {"title": "Birthday Song", "format": "single", "date": "2022-03-08", "tracks": 1} | apple | 2026-10-01 |
| f_017 | release_9 | {"title": "Burn Me", "format": "single", "date": "2022-03-08", "tracks": 1} | apple | 2026-10-01 |
| f_018 | release_10 | {"title": "I Wish I Never I Did Tho (F**k It)", "format": "single", "date": "2022-03-08", … | apple | 2026-10-01 |
| f_019 | release_11 | {"title": "You Can't Get Through to Him", "format": "single", "date": "2021-08-11", "track… | apple | 2026-10-01 |
| f_020 | release_12 | {"title": "It Tells a Story", "format": "single", "date": "2021-07-19", "tracks": 1} | apple | 2026-10-01 |
| f_021 | release_13 | {"title": "We Funky", "format": "single", "date": "2021-07-19", "tracks": 1} | apple | 2026-10-01 |
| f_022 | release_14 | {"title": "The Begending", "format": "single", "date": "2021-07-17", "tracks": 1} | apple | 2026-10-01 |
| f_023 | release_15 | {"title": "Let's Roll", "format": "single", "date": "2021-07-10", "tracks": 1} | apple | 2026-10-01 |
| f_024 | release_16 | {"title": "I Keep Thinking of Her", "format": "single", "date": "2021-06-20", "tracks": 1} | apple | 2026-10-01 |
| f_025 | release_17 | {"title": "Trap Jazz", "format": "single", "date": "2021-06-20", "tracks": 1} | apple | 2026-10-01 |
| f_026 | release_18 | {"title": "Big Dog", "format": "single", "date": "2021-06-02", "tracks": 1} | apple | 2026-10-01 |
| f_027 | release_19 | {"title": "Don't Tell My Mom (Instrumentals)", "format": "album", "date": "2021-06-02", "t… | apple | 2026-10-01 |
| f_028 | release_20 | {"title": "Gas.", "format": "single", "date": "2021-06-02", "tracks": 1} | apple | 2026-10-01 |
| f_029 | release_21 | {"title": "The Matri", "format": "single", "date": "2021-06-02", "tracks": 1} | apple | 2026-10-01 |
| f_030 | release_22 | {"title": "God Did It (Gdi)", "format": "single", "date": "2021-04-23", "tracks": 1} | apple | 2026-10-01 |
| f_031 | release_23 | {"title": "Too Original", "format": "album", "date": "2020-12-25", "tracks": 10} | apple | 2026-10-01 |
| f_032 | releases_total | 23 | computed | 2026-10-01 |
| f_033 | recordings_total | 41 | computed | 2026-10-01 |
| f_034 | albums | 2 | computed | 2026-10-01 |
| f_035 | eps | 0 | computed | 2026-10-01 |
| f_036 | singles | 21 | computed | 2026-10-01 |
| f_037 | first_release_date | 2020-12-25 | computed | 2026-10-01 |
| f_038 | latest_release_date | 2024-05-01 | computed | 2026-10-01 |
| f_039 | credit_1 | {"title": "No Lie (Cold World)", "artist": "Dexter Curry (TruTunez) ft. Marty Baller", "ro… | youtube | 2026-10-01 |
| f_040 | popular_1 | Believe in Everything | spotify | 2026-10-01 |
| f_041 | popular_2 | In Art We Trust | spotify | 2026-10-01 |
| f_042 | popular_3 | When They Come | spotify | 2026-10-01 |
| f_043 | popular_4 | Come to Age | spotify | 2026-10-01 |
| f_044 | popular_5 | Silent Night | spotify | 2026-10-01 |
| f_045 | sound_one_liner | Warm, minor-key Alternative/Downtempo at a slow 78 BPM, mostly compact tracks. | computed | 2026-10-01 |
| f_046 | sound_bands | {"mood": "minor-key", "tempo": "slow", "texture": "warm", "length": "compact"} | computed | 2026-10-01 |
| f_047 | sound_median_bpm | 78 | computed | 2026-10-01 |
| f_048 | sound_previews_n | 12 | computed | 2026-10-01 |
| f_049 | title_themes | ["come", "god", "keep", "night", "song"] | computed | 2026-10-01 |
| f_050 | genre_lane | ["Alternative", "Downtempo", "Electronic"] | computed | 2026-10-01 |

## 4. Catalog

23 releases (2 albums, 0 EPs, 21 singles) · 41 recordings · 1 credits · first Dec 25, 2020 · latest May 1, 2024 · profiles: Pat Dia, Patrick Diamitani

Full list: `_discography.csv`.

## 5. Sound Summary™ (analysis)

**Warm, minor-key Alternative/Downtempo at a slow 78 BPM, mostly compact tracks.**

- Mood minor-key (7 of 8 confident keys minor, 88%) · Tempo slow (median felt 78 BPM) · Texture warm (median 1,897 Hz) · Length compact (median 1:54)
- Lane: Alternative (19), Downtempo (10), Electronic (8) · themes from titles: come, god, keep, night, song
- Indicative: based on 12 thirty-second previews. Tempo > 130 BPM halved; key confidence < 0.60 left out of the mode count.

| Preview | Key | Conf | Detected BPM | Felt BPM | Brightness Hz |
|---|---|---|---|---|---|
| Afrikan King | A# minor | 0.91 | 143.6 | 71.8 | 1,922 |
| Anthem | D minor | 0.8 | 86.1 | 86.1 | 2,284 |
| Believe in Everything | A minor | 0.66 | 99.4 | 99.4 | 2,544 |
| Burn Me | D minor | 0.59 low | 92.3 | 92.3 | 2,970 |
| Go West Young Man | B minor | 0.88 | 161.5 | 80.8 | 1,950 |
| Into the Night | C minor | 0.88 | 69.8 | 69.8 | 1,794 |
| Make Me Melt | G minor | 0.76 | 76.0 | 76.0 | 1,630 |
| No Lie (Cold World) | F minor | 0.59 low | 172.3 | 86.2 | 1,816 |
| Silent Night | G minor | 0.58 low | 172.3 | 86.2 | 1,872 |
| Sunshine | D# major | 0.82 | 143.6 | 71.8 | 753 |
| Sway | G major | 0.56 low | 152.0 | 76.0 | 1,690 |
| Trap Jazz | G minor | 0.63 | 143.6 | 71.8 | 2,873 |

## 6. Engagement Score (engagement_v1)

**Insufficient data.** 0 platforms with data (needs 2). Connect youtube, tiktok, instagram, soundcloud to unlock the score. Handles to connect: youtube, tiktok, instagram, soundcloud.

## 7. Copy

Storyline: **Story and sound** (lead: Origin + sound) · plan hash `d30e95443bad` · writer: rule-based

**Tagline:** Chicago producer and songwriter making hip-hop, downtempo and alternative records.  
**One-line pitch:** Pat Dia is a Chicago producer and songwriter; latest release "Sunshine" (May 1, 2024).

**Short** (48 words)

- S1 Patrick Diamitani is a Chicago producer and songwriter who releases music as Pat Dia. His work moves between hip-hop, downtempo and alternative.  _[f_001, f_002, f_004, f_005, f_006]_
- S2 Across 12 analyzed previews, the music measures as warm, minor-key Alternative/Downtempo at a slow 78 BPM, mostly compact tracks.  _[f_045, f_048]_
- S3 He has released 23 records since 2020.  _[f_032, f_037]_

**Standard** (106 words)

- S1 Patrick Diamitani is a Chicago producer and songwriter who releases music as Pat Dia. His work moves between hip-hop, downtempo and alternative.  _[f_001, f_002, f_004, f_005, f_006]_
- S2 Across 12 analyzed previews, the music measures as warm, minor-key Alternative/Downtempo at a slow 78 BPM, mostly compact tracks.  _[f_045, f_048]_
- S3 His catalog began on Dec 25, 2020 with the album Too Original, followed by Don't Tell My Mom (Instrumentals) in 2021, plus 21 singles through 2024.  _[f_031, f_027, f_036, f_038]_
- S4 He produced "No Lie (Cold World)" for Dexter Curry (TruTunez) ft. Marty Baller (Apr 11, 2023).  _[f_039]_
- S5 His latest release is "Sunshine", a single released on May 1, 2024.  _[f_009]_
- S6 In his own words: “Producer and songwriter. Founder of Artispreneur, Inc.”  _[f_007]_

**Long** (177 words)

- S1 Patrick Diamitani is a Chicago producer and songwriter who releases music as Pat Dia. His work moves between hip-hop, downtempo and alternative.  _[f_001, f_002, f_004, f_005, f_006]_
- S2 Across 12 analyzed previews, the music measures as warm, minor-key Alternative/Downtempo at a slow 78 BPM, mostly compact tracks.  _[f_045, f_048]_
- S2 Recurring words in the song titles include come, god, keep and night.  _[f_049]_
- S3 His catalog began on Dec 25, 2020 with the album Too Original, followed by Don't Tell My Mom (Instrumentals) in 2021, plus 21 singles through 2024.  _[f_031, f_027, f_036, f_038]_
- S3 In 2020, he released 1 album, including Too Original.  _[f_031]_
- S3 In 2021, he released 1 album and 11 singles, including You Can't Get Through to Him.  _[f_030, f_026, f_027, f_028, f_029, f_024, f_025, f_023, f_022, f_020, f_021, f_019]_
- S3 In 2022, he released 3 singles, including I Wish I Never I Did Tho (F**k It).  _[f_016, f_017, f_018]_
- S3 In 2023, he released 2 singles, including Into the Night.  _[f_015, f_014]_
- S3 In 2024, he released 5 singles, including Sunshine.  _[f_013, f_012, f_011, f_010, f_009]_
- S4 He produced "No Lie (Cold World)" for Dexter Curry (TruTunez) ft. Marty Baller (Apr 11, 2023).  _[f_039]_
- S5 His latest release is "Sunshine", a single released on May 1, 2024.  _[f_009]_
- S6 In his own words: “Producer and songwriter. Founder of Artispreneur, Inc.”  _[f_007]_

## 8. Add-ons

Types: Producer / beatmaker, Songwriter / topliner · modules: rider optional_empty, hospitality optional_empty, fees optional_empty, rates missing, Q-PROD complete, Q-WRITE missing

## 9. Open items

- **[blocking]** Q-WRITE: complete it or mark it skipped (missing Q-WRITE.pro).
- **[blocking]** rates: complete it or mark it skipped (missing rates.lease|exclusive|day|split_note).
- **[blocking]** Artist statement: 0 words (needs 40-400, in the artist's own words).
- **[blocking]** Bio audit (G3) failed: bio.long: 179 words (needs 270-330); bio.standard: 107 words (needs 135-165)
- **[blocking]** Confirm the booking email (gptpat123@gmail.com) by clicking the confirmation link. Required before publish.
- **[blocking]** Three facts only you know: 1 of 3 given.
- Engagement Score: insufficient data. 0 platforms with data (needs 2). Connect youtube, tiktok, instagram, soundcloud to unlock the score.
- cover_art: 1200×630px is below the 1400×1400px minimum; it is used but may look soft. Send a larger file.
- cover_art: 640×640px is below the 1400×1400px minimum; it is used but may look soft. Send a larger file.
- cover_art: 720×720px is below the 1400×1400px minimum; it is used but may look soft. Send a larger file.
- photo_landscape: 640×640px is below the 2400×1350px minimum; it is used but may look soft. Send a larger file.
- photo_portrait: 1080×1080px is below the 1350×1800px minimum; it is used but may look soft. Send a larger file.
- The catalog is split across 2 artist profiles (Pat Dia, Patrick Diamitani). Ask the distributor to merge them so counts combine.

## 10. QA (Jev adjudication)

Verdict **WARN** — confirmed findings with 0.40 <= p(risk) < 0.75 · judge: priors

Verified: G7 seven files, G7 hex colours within theme tokens, G7 contrast AA, content: placeholders, content: banned words, content: zero numbers, content: alt text, https links, content: head + a11y basics, content: private data stays private, G4 counts in kit == state, G5 printed score == state score, G1 contact, G7 390 px, all views, G7 PDF pages per view. Not checked: G7 links return 200 (run with --check-links where the network allows)

- [G1] Booking email not confirmed (required before publish) (p 0.42, sev 3, owner artist)

---
name: extract-metadata-from-track
display_name: Metadata Extractor
desk: release
agent: Release Manager
version: 2.0.0
category: Catalogue
tier: free
requires_approval: false
capabilities: [upload, audio-analysis]
tools: [ingest_catalog_audio, export_master_catalogue, create_document]
outputs: [doc, xlsx]
typical_minutes: 10
source: Catana Project Overview + Master Catalogue Template + Publishing Manager soul
---
# Metadata Extractor

Clean, complete metadata for every track in your catalog.

## When to use
- Triggers: "Extract the metadata from my track"
- Runs on: Release Manager (your AI agent team), workflow `catalog-ingest`

## Inputs
| Input | Required | Source | Notes |
|---|---|---|---|
| The audio file (MP3, WAV, FLAC, AAC/M4A, OGG) or a link | yes | upload | never guessed |
| Credits and splits | yes | artist | never guessed |
| Release details (ISRC, UPC, date) if not in the tags | if available | artist | never guessed |

Ask for every missing required input in ONE message. Unknown stays unknown.

## Steps
1. Upload or ingest the track
2. Read embedded tags and the container
3. Analyse tempo and key (WAV)
4. Look up the ISRC on MusicBrainz
5. Score completeness and list fixes
6. Deliver the sheet

### Workflow acceptance checks (Catalog agent (Catana) — upload, extract, organize)
1. **Upload the audio** — in: MP3, WAV, FLAC, AAC/M4A, OGG → out: Stored file + SHA-256. Accept: Size and format checked; duplicates found by hash (`/api/catalog/upload → finalizeCatalogUpload`)
2. **Extract embedded metadata** — in: Audio buffer → out: Title, artist, album, genre, year, ISRC, BPM, key, duration, sample rate, bitrate. Accept: Every field carries its source (tag, container, filename, analysis); nothing is defaulted or guessed (`lib/catana/metadata-pipeline extractCatalogMetadata (music-metadata)`)
3. **Analyse the audio** — in: PCM (WAV) → out: Tempo, key + confidence, loudness, brightness. Accept: Key only kept at ≥ 0.60 confidence; the deep scan (`/api/catalog/[id]/deep-scan`, ffmpeg) decodes compressed audio and music videos and adds tuning Hz, low end, frequency balance, LUFS and a draft lyric transcription (`lib/catana/pcm-analysis analyseWav`)
4. **Enrich from public databases** — in: ISRC or title + artist → out: MusicBrainz recording, release, year. Accept: Only exact ISRC matches or ≥ 95 score; source recorded (`enrichFromMusicBrainz`)
5. **Score completeness and list next fixes** — in: Sourced fields → out: Completeness %, missing fields, next fixes. Accept: Weights follow the Master Catalogue Template; registration blockers (ISRC, writers, splits, PRO) listed first (`metadata-pipeline completeness`)
6. **Organize the catalogue** — in: Track rows → out: Catalogue row, folders, sheet export. Accept: Artist reviews before anything is registered or distributed (`catalog_tracks + export`)

## Guardrails
- Every value carries its source (tag, file, analysis, MusicBrainz); nothing is defaulted or guessed
- Keys under 60% confidence are left blank
- The Catalogue deep scan decodes every format (MP3, M4A, FLAC, OGG, WAV and music videos) for tempo, key, tuning in Hz, low end, frequency balance and LUFS; analysis never overwrites the artist's or the tags' values
- Nothing external happens without the artist's explicit approval.

## Self-check (must pass before "done")
- [ ] Every number/name/link came from the artist, the file, or a cited source
- [ ] Every metadata field shows its source; gaps are listed, not filled
- [ ] Output saved and the tool returned success

## Deliverables
- Metadata read from the file (tags, format, duration, sample rate) with the source of every field
- Tempo and key from audio analysis (WAV) with confidence
- Completeness score and missing-field report
- Distributor-ready metadata sheet

## Agent playbook
```text
Goal: complete, sourced metadata for each track.
1. Get the audio: the artist uploads it in the Catalogue (or gives a link for ingest_catalog_audio).
2. The catalog pipeline reads tags and the container (music-metadata), analyses WAV audio for tempo (felt tempo halves above 130 BPM) and key with confidence, and looks the ISRC up on MusicBrainz. Report each value with its source.
3. Normalize: title casing, featured artist format, credits (writers, producers, performers), ISRC, UPC, genre, explicit flag, release date, language.
4. Show the completeness score and the missing fields, registration blockers first (ISRC, writers, splits, PRO).
5. Never fill a gap with a guess; ask. Deliver the metadata table (export_master_catalogue or create_document, type "doc").
```

## Outside the app (MCP / instructions-only)
Return a draft in the conversation from supplied facts only; mark missing facts [CONFIRM];
do not call app-only tools, save, send, publish, file, sign or pay.

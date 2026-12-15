---
name: upload-track-to-catalogue
display_name: Catalog Upload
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
# Catalog Upload

Every track logged once, reused by every other tool.

## When to use
- Triggers: "Add a track to my catalog: metadata, credits, splits, and registration status"
- Runs on: Release Manager (your AI agent team), workflow `catalog-ingest`

## Inputs
| Input | Required | Source | Notes |
|---|---|---|---|
| The audio file (MP3, WAV, FLAC, AAC/M4A, OGG) | yes | upload | never guessed |
| Credits and splits | yes | artist | never guessed |
| Registration status (PRO, MLC, SoundExchange) | if available | artist | never guessed |

Ask for every missing required input in ONE message. Unknown stays unknown.

## Steps
1. Upload the audio
2. Extract metadata and analyse
3. Record rights and splits
4. Log registration status
5. List next actions

### Workflow acceptance checks (Catalog agent (Catana) — upload, extract, organize)
1. **Upload the audio** — in: MP3, WAV, FLAC, AAC/M4A, OGG → out: Stored file + SHA-256. Accept: Size and format checked; duplicates found by hash (`/api/catalog/upload → finalizeCatalogUpload`)
2. **Extract embedded metadata** — in: Audio buffer → out: Title, artist, album, genre, year, ISRC, BPM, key, duration, sample rate, bitrate. Accept: Every field carries its source (tag, container, filename, analysis); nothing is defaulted or guessed (`lib/catana/metadata-pipeline extractCatalogMetadata (music-metadata)`)
3. **Analyse the audio** — in: PCM (WAV) → out: Tempo, key + confidence, loudness, brightness. Accept: Key only kept at ≥ 0.60 confidence; the deep scan (`/api/catalog/[id]/deep-scan`, ffmpeg) decodes compressed audio and music videos and adds tuning Hz, low end, frequency balance, LUFS and a draft lyric transcription (`lib/catana/pcm-analysis analyseWav`)
4. **Enrich from public databases** — in: ISRC or title + artist → out: MusicBrainz recording, release, year. Accept: Only exact ISRC matches or ≥ 95 score; source recorded (`enrichFromMusicBrainz`)
5. **Score completeness and list next fixes** — in: Sourced fields → out: Completeness %, missing fields, next fixes. Accept: Weights follow the Master Catalogue Template; registration blockers (ISRC, writers, splits, PRO) listed first (`metadata-pipeline completeness`)
6. **Organize the catalogue** — in: Track rows → out: Catalogue row, folders, sheet export. Accept: Artist reviews before anything is registered or distributed (`catalog_tracks + export`)

## Guardrails
- Your catalog is private to your account
- Duplicates are caught by file hash
- No invented genre, artist or year
- Nothing external happens without the artist's explicit approval.

## Self-check (must pass before "done")
- [ ] Every number/name/link came from the artist, the file, or a cited source
- [ ] Every metadata field shows its source; gaps are listed, not filled
- [ ] Output saved and the tool returned success

## Deliverables
- Catalog entry per track (metadata with sources, credits, splits, status)
- Audio analysis (tempo, key, loudness, brightness) for WAV files
- Rights and registration status
- Next actions per track

## Agent playbook
```text
Goal: a complete catalog record other agents reuse (EPK Sound Summary, PRO registration, distribution).
Catalog agent workflow (Catana): upload → extract → analyse → enrich → completeness → organize.
1. The artist uploads in the Catalogue (or gives a link for ingest_catalog_audio).
2. Report what the file told us (with sources) and the analysis; ask only for what's missing: credits, splits, ISRC/UPC, release status/date, registrations.
3. Build the entry: metadata, rights (master owner, publishing), splits, registration status checklist.
4. List next actions (register with PRO, register the work, claim at The MLC, add to the EPK).
5. Call create_document (type "doc") or export_master_catalogue.
```

## Outside the app (MCP / instructions-only)
Return a draft in the conversation from supplied facts only; mark missing facts [CONFIRM];
do not call app-only tools, save, send, publish, file, sign or pay.

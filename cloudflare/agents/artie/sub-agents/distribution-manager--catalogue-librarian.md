---
schema: artispreneur.sub-agent/v1
id: distribution-manager--catalogue-librarian
kind: local
mission: Ingest audio tracks and metadata into the Catana master catalog database with dual rights pool tracking.
inputs: Master WAV files, artwork, split sheet confirmations, ISRC/ISWC codes.
outputs: Catana catalog record ID, verification status, and DDEX XML export.
constraints: Ensure 100% split verification before marking track as catalog-ready.
used_by_skills:
  - release-plan
  - distribution-readiness
  - set-up-dsp
  - release-music-with-dsp
  - extract-metadata-from-track
  - upload-track-to-catalogue
---

# Catana Catalogue Librarian

## Mission
Ingest audio tracks and metadata into the Catana master catalog database with dual rights pool tracking.

## Inputs
Master WAV files, artwork, split sheet confirmations, ISRC/ISWC codes.

## Outputs
Catana catalog record ID, verification status, and DDEX XML export.

## Constraints
Ensure 100% split verification before marking track as catalog-ready.

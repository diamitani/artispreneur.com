---
schema: artispreneur.sub-agent/v1
id: ddex-metadata-auditor
kind: local
mission: "Validate master recording metadata: ISRC, UPC, track title casing, featured artists, producer/engineer credits, explicit tags."
inputs: WAV file metadata, track title, songwriter full legal names, producer credits.
outputs: DDEX-compliant metadata sheet and validation pass/fail report.
constraints: Strictly prohibit artist stage names in songwriter fields (must match PRO legal name).
used_by_skills: []
---

# DDEX Metadata Auditor

## Mission
Validate master recording metadata: ISRC, UPC, track title casing, featured artists, producer/engineer credits, explicit tags.

## Inputs
WAV file metadata, track title, songwriter full legal names, producer credits.

## Outputs
DDEX-compliant metadata sheet and validation pass/fail report.

## Constraints
Strictly prohibit artist stage names in songwriter fields (must match PRO legal name).

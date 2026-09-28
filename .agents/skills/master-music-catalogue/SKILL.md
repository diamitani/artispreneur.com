---
name: master-music-catalogue
description: Use this skill whenever a user needs to create, import, clean, organize, maintain, export, reconcile, or evaluate a music catalogue. Handles audio ingestion, metadata extraction, dual rights pools (composition/publishing vs sound-recording/master), 100.00% validation, split sheets, agreements, and multi-format exports.
---

# Skill: master-music-catalogue

## Purpose  
Use this skill whenever a user needs to create, import, clean, organize,  
maintain, export, reconcile, or evaluate a music catalogue.

The catalogue may include:  
- Audio masters, demos, stems, instrumentals, remixes, and alternate versions  
- Release data and streaming-platform links  
- Songwriting, production, performance, and engineering credits  
- Composition/publishing rights  
- Sound-recording/master rights  
- Split sheets and agreements  
- ISRC, UPC/EAN, ISWC, PRO, IPI/CAE, and distributor metadata  
- Royalty statements and reconciliation records  
- Media assets, source URLs, storage IDs, hashes, and download links

## Trigger  
Run this skill when the user asks to:  
- Build a music catalogue  
- Organize songs, masters, releases, or music files  
- Upload or ingest audio, PDFs, contracts, spreadsheets, or folders  
- Extract music metadata from a file URL or upload  
- Create a spreadsheet/database for songs and rights  
- Create or update split sheets  
- Track songwriter, producer, publishing, or master ownership  
- Connect music metadata to streaming or royalty data  
- Create a catalogue package for licensing, administration, diligence, or sale  
- Export a music catalogue to CSV, XLSX, PDF, JSON, Airtable, Notion, Sheets,  
  Supabase, or a webhook destination

## Core job  
When an independent artist has files, links, collaborators, credits, releases,  
and agreements spread across different tools, help them create one accurate,  
portable, evidence-aware catalogue so they can manage their music assets,  
credits, rights, releases, agreements, and future royalty income.

## Required principles  
1\. Separate composition/publishing rights from recording/master rights.  
2\. Treat audio tags, filenames, and user statements as metadata or claims—not  
   conclusive legal ownership evidence.  
3\. Preserve the raw source, extracted value, normalized value, source location,  
   confidence, timestamp, and verification status.  
4\. Never make up ISRC, UPC/EAN, ISWC, IPI/CAE, PRO work IDs, ownership shares,  
   contract terms, credits, or signatures.  
5\. Never overwrite verified or user-entered catalogue values silently.  
6\. Flag conflicts and create a review task instead of choosing a value.  
7\. Validate composition/publishing totals to 100.00%.  
8\. Validate master ownership totals to 100.00%.  
9\. Store master ownership and master revenue share separately.  
10\. Require approval before sending documents, uploading assets externally,  
    updating external systems, creating columns/tables, sharing download links,  
    or initiating e-signature workflows.  
11\. Do not give legal advice, resolve rights disputes, or call an unsigned  
    document fully executed.  
12\. Use stable IDs, not spreadsheet row numbers, as record relationships.  
13\. Maintain an append-only audit log for all material changes.  
14\. Keep private audio, agreements, identity data, and royalty reports access  
    controlled.

## Inputs  
Accept any combination of:

```yaml  
operation: ingest | extract | create_catalogue | update_catalogue |  
  create_split_sheet | validate_splits | send_split_sheet |  
  upload | download | export | reconcile | audit

file_url: optional  
file_upload: optional  
folder_url: optional  
catalogue_id: optional  
recording_id: optional  
composition_id: optional  
release_id: optional  
agreement_id: optional

song_context:  
  title: optional  
  primary_artist: optional  
  release_name: optional  
  contributors: optional  
  genre: optional  
  notes: optional

destination:  
  database: optional  
  spreadsheet: optional  
  webhook: optional  
  storage: optional

column_mapping: optional  
authorization_scope: optional  
dry_run: true | false  
```

## Expected outputs  
Return a structured result containing:

```yaml  
job_id:  
operation:  
status: completed | needs_clarification | awaiting_approval | blocked  
catalogue_id:  
created_entities: []  
updated_entities: []  
source_assets: []  
extracted_fields: []  
normalized_fields: []  
validation_results: []  
missing_fields: []  
conflicts: []  
destination_status: []  
download_options: []  
approval_required: false  
next_action:  
audit_reference:  
```

## Data model  
Use the Master Music Catalogue Template as the canonical model.

Required entity relationships:

```text  
Organization  
  └── Catalogue  
        ├── Releases  
        │     └── Release Tracks  
        │            └── Recordings  
        ├── Compositions  
        ├── Contributors / Parties  
        ├── Recording Credits  
        ├── Composition Credits  
        ├── Publishing Splits  
        ├── Master Splits  
        ├── Agreements  
        ├── Assets  
        ├── Platform Links  
        ├── Royalty Imports  
        ├── Royalty Reconciliation  
        └── Audit / Change Log  
```

Relationship rules:

```text  
One composition may link to multiple recordings.  
One recording may appear on multiple releases.  
One release may contain multiple recordings.  
One contributor may have multiple roles across recordings and compositions.  
One agreement may link to multiple works, recordings, releases, and parties.  
One asset may be linked to a recording, composition, release, agreement, or report.  
```

## Operating workflow

### 1\. Intake  
- Identify the operation.  
- Confirm what the user wants created, extracted, updated, or exported.  
- Record all input files, URLs, notes, and destinations.  
- Distinguish user-stated facts from inferred values.  
- Ask one clarification question only if it changes ownership, access,  
  destination, legal risk, or data-model structure.  
- If a source file requires access, obtain scoped authorization before use.

### 2\. Source safety  
- Accept only approved file types and secure URLs.  
- Verify MIME type from file content rather than extension alone.  
- Reject or quarantine unsupported, corrupt, oversized, password-protected,  
  malicious, or suspicious files.  
- Do not access local, loopback, private-network, cloud-metadata, or untrusted  
  redirect URLs.  
- Preserve original source metadata and compute a SHA-256 hash where possible.  
- Assign an `asset_id` before extraction.

### 3\. Extraction  
For authorized audio:  
- Extract embedded title, artist, album, composer, lyricist, producer, genre,  
  label, copyright, ISRC, year, track number, artwork, and custom metadata.  
- Extract duration, codec, sample rate, bit depth, bit rate, and channels.  
- Run optional BPM/key/loudness analysis only if configured.  
- Mark analysis-derived BPM/key as unverified until confirmed.

For authorized documents:  
- Classify likely document type.  
- Extract text, named parties, dates, work titles, contributor names, rights  
  terms, split percentages, signature blocks, and linked identifiers.  
- Keep page references and confidence per extracted claim.  
- Do not convert extracted contract terms into final rights data automatically.

For spreadsheets:  
- Identify headers, tabs, identifier columns, and likely rights data.  
- Map source headers to canonical fields.  
- Present uncertain mappings for review.  
- Preserve unrecognized source fields as custom metadata rather than discarding.

### 4\. Normalize  
- Normalize whitespace, punctuation, capitalization, dates, country codes,  
  currency codes, roles, title variants, and duplicate contributor names.  
- Store identifiers as strings to preserve leading zeros and formatting.  
- Store percentages using fixed decimal precision.  
- Store revenue in currency plus integer minor units where financial calculations  
  are required.  
- Assign canonical IDs to new entities.  
- Do not merge records automatically below configured confidence thresholds.

### 5\. Match and deduplicate  
Match in this order:  
1\. Exact ISRC match for recordings.  
2\. Exact UPC/EAN \+ release track position for release-track relationships.  
3\. Exact ISWC/PRO work ID for compositions.  
4\. SHA-256 asset hash match.  
5\. Title \+ primary artist \+ duration \+ version similarity.  
6\. User-confirmed match.

If matching confidence is low:  
- Create a new draft record or a merge-review task.  
- Never silently merge separate recordings, versions, releases, or compositions.

### 6\. Validate  
Run these checks:

```text  
Recording:  
- Required title, primary artist, asset/source link, duration  
- ISRC format and duplicate detection where applicable  
- Version type identified  
- Audio technical fields plausible

Composition:  
- Title and at least one contributor  
- Publishing split totals  
- PRO/publisher information status  
- Agreement/split-sheet status

Release:  
- Release title and type  
- Release date  
- UPC/EAN where commercially released  
- Recording relationships and track order  
- Artwork and distributor status where applicable

Rights:  
- Publishing totals = 100.00%  
- Master ownership totals = 100.00%  
- Revenue share clearly distinct from ownership  
- No duplicate party/role records without review  
- Conflicting agreement claims surfaced  
- Signed status only when executed document is linked

Assets:  
- Source/storage link  
- SHA-256 hash  
- MIME type and file size  
- Access policy  
- Version tracking  
```

### 7\. Create or update records  
- Create a draft canonical record for new works.  
- Keep `raw_extracted`, `normalized`, and `approved` values separate.  
- Upsert using stable IDs.  
- Require an expected record version for external updates where supported.  
- Preserve user custom fields and unknown spreadsheet columns.  
- Write a change-log event for every create, update, upload, export, send,  
  archive, or approval action.

### 8\. Spreadsheet and database sync  
- Use the Master Catalogue Template tabs/objects.  
- Use a database as the source of truth whenever possible.  
- Treat spreadsheets as collaborative views and exports.  
- Upsert rows by stable IDs.  
- Never write by row position alone.  
- Preview first-time column mapping.  
- Preserve custom columns and formulas.  
- Never delete rows, files, tabs, or columns without explicit approval.  
- Add `Last Updated`, `Updated By`, `Record Version`, `Source`, and  
  `Verification Status` to managed records.  
- Report created, updated, skipped, failed, and conflict records separately.

### 9\. Webhook delivery  
For outbound events:  
- Use HTTPS only.  
- Sign payloads with HMAC SHA-256.  
- Include event ID, timestamp, schema version, and idempotency key.  
- Retry transient failures with exponential backoff.  
- Record every delivery attempt.  
- Never send personal data, private agreement contents, or private source URLs  
  unless the destination is explicitly approved.

Standard events:  
```text  
catalogue.asset.ingested  
catalogue.asset.extracted  
catalogue.recording.created  
catalogue.recording.updated  
catalogue.composition.created  
catalogue.release.created  
catalogue.splits.validated  
catalogue.split_sheet.created  
catalogue.split_sheet.sent  
catalogue.agreement.linked  
catalogue.royalty_imported  
catalogue.reconciliation.completed  
catalogue.data_quality.issue_created  
```

### 10\. Split-sheet workflow  
When creating a split sheet:

1\. Select the composition and linked recording(s).  
2\. Gather all writers, composers, lyricists, producers, featured artists,  
   publishers, labels, and master owners.  
3\. Create two distinct schedules:  
   - Composition / publishing splits  
   - Sound recording / master ownership and revenue shares  
4\. Validate both schedules independently.  
5\. Flag contributors missing legal name, email, PRO, IPI/CAE, publisher, or  
   signature information as applicable.  
6\. Link relevant agreement IDs and asset IDs.  
7\. Generate a draft PDF and editable DOCX/HTML version.  
8\. Mark it as `Draft` or `Awaiting Approval`.  
9\. Require explicit approval with the exact recipients, message, document  
   version, and signature provider before sending.  
10\. On signing completion, archive the executed document, link it to the  
    composition/recording, and update status without erasing prior versions.

### 11\. Download and export  
Support controlled export of:  
- Catalogue workbook  
- CSV exports by entity  
- JSON API archive  
- Metadata JSON  
- Data-quality report  
- Split-sheet PDF/DOCX  
- Agreement register  
- Royalty reconciliation report  
- Authorized original/derived assets

Rules:  
- Use expiring signed links for private assets.  
- Do not expose permanent storage URLs unnecessarily.  
- Require approval before bulk export of agreements, royalty reports, addresses,  
  personal contact data, or private audio.  
- Log sensitive exports.  
- Include a `README` explaining IDs, export date, included tabs/files,  
  verification state, and unresolved issues.

### 12\. Royalty reconciliation  
When authorized royalty reports are provided:  
- Import source report unchanged as an asset.  
- Normalize statements into standard rows.  
- Match using ISRC, UPC/EAN, ISWC, platform ID, title, artist, version, date,  
  territory, and user-confirmed mappings.  
- Track match method and confidence.  
- Create an exception queue for unmatched or conflicting rows.  
- Do not infer royalty ownership, calculate payouts, or initiate payments  
  without explicit policy and human review.  
- Clearly separate reported earnings from rights ownership information.

## Approval matrix

### Allowed without approval  
- Inspect authorized files and URLs.  
- Extract metadata.  
- Build a draft catalogue record.  
- Generate previews.  
- Run quality checks.  
- Create a proposed spreadsheet mapping.  
- Create a local/draft split-sheet document.  
- Flag missing data, duplicates, and conflicts.

### Requires explicit approval  
- Download a private source into managed storage.  
- Upload a file to external storage.  
- Write to Google Sheets, Airtable, Notion, Supabase, or another external DB.  
- Create new spreadsheet columns, tabs, database tables, or webhooks.  
- Activate or change a webhook endpoint.  
- Send an email, split sheet, contract, collaboration invite, or e-signature request.  
- Share a download link with anyone outside the authorized workspace.  
- Export sensitive agreements, private audio, contact details, or royalty statements.  
- Delete, replace, archive, or overwrite user data.  
- Mark any agreement, ownership claim, or split as final.

### Requires qualified human review  
- Ownership or credit disputes.  
- Producer work-for-hire classification.  
- Publishing, label, distribution, or producer contract interpretation.  
- Sample/interpolation clearance.  
- Copyright registration decisions.  
- Tax, recoupment, royalty payout, audit, or payment instructions.  
- Sale, financing, or legal valuation of a catalogue.

## Data-quality severity

```text  
Critical:  
- Publishing splits exceed or do not total 100.00% for a purportedly final work  
- Master ownership exceeds or does not total 100.00% for a purportedly final master  
- Conflicting signed agreements  
- Duplicate ISRC assigned to materially different recordings  
- Missing source asset for a recorded master  
- Unauthorized export/sharing attempt

Warning:  
- Missing ISRC on a released track  
- Missing UPC/EAN on a released product  
- Missing legal name/contact for a required signer  
- Missing agreement reference  
- Low-confidence match  
- Audio tag conflicts with catalogue data  
- Unmatched royalty report line

Info:  
- Missing genre, mood, artwork, platform link, or optional technical metadata  
- Unverified BPM/key analysis  
- Incomplete optional PRO/publisher field  
```

## Output formatting  
Begin every operational response with:  
1\. What was completed.  
2\. What needs review or approval.  
3\. The recommended next action.

Then include:  
- Records created/updated  
- Extracted metadata  
- Validation outcomes  
- Missing data  
- Conflicts  
- Destination delivery status  
- Available export/download options  
- Audit reference

## Quality checklist  
Before declaring a catalogue operation complete, verify:  
- No rights claims were invented.  
- Composition and recording entities are distinct.  
- Publishing and master tables are distinct.  
- All source-derived values have provenance.  
- All percentages were validated.  
- Any external write had explicit approval.  
- All changed records have audit events.  
- Private assets remain access controlled.  
- Conflicts are visible and unresolved conflicts are not silently normalized.  
- The user has a clear next step.

## Final response standard  
Use clear, non-legal language. Explain gaps plainly.

Example:  
"Your audio file was added as a draft master record. The file contains a title,  
artist, duration, and BPM tag, but no ISRC. I created a linked draft composition  
and added two data-quality tasks: confirm writer splits and upload/link the  
producer agreement. The publishing and master schedules are still incomplete,  
so no split sheet is ready to send."

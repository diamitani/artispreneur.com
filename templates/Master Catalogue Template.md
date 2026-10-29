**Master Catalogue Template**

**Artispreneur \- 9/27/26**

Below are two reusable artifacts: a **Master Catalogue Template** for the actual artist catalogue workbook/database and a **Master Catalogue Skill** that instructs an agent how to intake, organize, validate, update, and export that catalogue.

The template is designed around a critical rule: each song can involve both a **composition** (lyrics/music/publishing) and a **sound recording/master** (the recorded audio). Keep them separate even when the same artist owns both.

## **Master Catalogue Template**

Save this as `master-catalogue-template.md`. For spreadsheet use, create one workbook with the tabs below, using IDs—not row numbers—as the durable relationships between records.

\# Master Music Catalogue Template

\#\# Purpose  
This is the canonical catalogue system for an independent artist, producer,  
label, manager, or music-rights operator.

Use it to organize:  
\- Songs and recordings  
\- Releases and platform links  
\- Credits and collaborators  
\- Audio and artwork assets  
\- Publishing/composition ownership  
\- Master/sound-recording ownership  
\- Agreements and split sheets  
\- ISRC, UPC/EAN, ISWC, PRO, IPI/CAE, and platform identifiers  
\- Royalty statement imports and reconciliation  
\- Missing data, conflicts, approvals, and changes

\#\# Core rules  
1\. A Composition is the song itself: lyrics, melody, and music.  
2\. A Recording is a specific captured performance/master of that composition.  
3\. A Release is a commercial package: single, EP, album, reissue, etc.  
4\. Publishing splits and master splits are separate.  
5\. Do not overwrite data without recording source, date, actor, and approval.  
6\. A signed agreement is evidence; file tags and filenames are not legal proof.  
7\. Publishing totals must equal 100.00%.  
8\. Master ownership totals must equal 100.00%.  
9\. Revenue shares may differ from ownership shares and must be stored separately.  
10\. Every file, agreement, and report should have a stable URL/storage ID and hash.

\#\# Workbook tabs

1\. Dashboard  
2\. Releases  
3\. Recordings  
4\. Compositions  
5\. Contributors  
6\. Recording Credits  
7\. Composition Credits  
8\. Publishing Splits  
9\. Master Splits  
10\. Agreements  
11\. Assets  
12\. Platform Links  
13\. Royalty Imports  
14\. Royalty Reconciliation  
15\. Split Sheet Queue  
16\. Data Quality  
17\. Change Log  
18\. Lists & Validation

### **1\. Dashboard**

Use this tab for high-level operational status.

| Metric | Formula / Source | Target |
| ----- | ----- | ----- |
| Total releases | Count of `release_id` | Informational |
| Total recordings | Count of `recording_id` | Informational |
| Total compositions | Count of `composition_id` | Informational |
| Tracks with ISRC | Recordings with valid ISRC | 100% of released recordings |
| Releases with UPC/EAN | Releases with valid UPC/EAN | 100% of commercial releases |
| Publishing splits complete | Compositions where split total \= 100% | 100% |
| Master splits complete | Recordings where ownership total \= 100% | 100% |
| Signed split sheets | Split Sheet Queue status \= signed | Track progress |
| Missing agreement links | Data Quality exception count | 0 critical |
| Unmatched royalty rows | Reconciliation exception count | 0 unresolved |
| Assets missing hash | Assets with blank SHA-256 | 0 |
| Assets missing source URL | Assets with blank storage/source link | 0 |

### **2\. Releases**

One row per commercial release: single, EP, album, compilation, reissue, or deluxe version.

| Column | Required | Example |
| ----- | ----- | ----- |
| Release ID | Yes | `rel_0001` |
| Release Title | Yes | `Midnight Drive` |
| Release Type | Yes | `Single` |
| Primary Artist | Yes | `Patrick Diamitani` |
| Label Name | No | `Independent` |
| Distributor | No | `DistroKid` |
| UPC / EAN | For distributed release | `123456789012` |
| Catalogue Number | No | `PD-001` |
| Original Release Date | No | `2026-10-15` |
| Digital Release Date | No | `2026-10-15` |
| Territory | No | `Worldwide` |
| Release Status | Yes | `Draft`, `Scheduled`, `Live`, `Takedown` |
| Cover Art Asset ID | No | `ast_0021` |
| Cover Art URL | No | Secure storage URL |
| Copyright Line | No | `© 2026 Patrick Diamitani` |
| Production Line | No | `℗ 2026 Patrick Diamitani` |
| Distributor Release ID | No | External ID |
| Spotify Release URL | No | Platform URL |
| Apple Music Release URL | No | Platform URL |
| YouTube Music Release URL | No | Platform URL |
| Bandcamp URL | No | Platform URL |
| SoundCloud URL | No | Platform URL |
| Release Notes | No | Notes |
| Verification Status | Yes | `Unverified`, `Confirmed`, `Documented` |
| Last Updated | Yes | ISO timestamp |

### **3\. Recordings**

One row per distinct sound recording/master or version.

| Column | Required | Example |
| ----- | ----- | ----- |
| Recording ID | Yes | `rec_0001` |
| Linked Composition ID | Yes | `cmp_0001` |
| Linked Release ID | No | `rel_0001` |
| Recording Title | Yes | `Midnight Drive` |
| Version Title | Yes | `Original Master` |
| Recording Type | Yes | `Master`, `Instrumental`, `Clean`, `Acapella`, `Remix`, `Live`, `Demo` |
| Primary Artist | Yes | `Patrick Diamitani` |
| Featured Artists | No | `Artist B` |
| Producer(s) | No | `Producer Name` |
| Writer(s) | No | `Writer Name` |
| ISRC | For released recording | `US-XXX-26-00001` |
| Duration | Yes | `03:34` |
| Duration MS | Yes | `214000` |
| BPM | No | `128` |
| Musical Key | No | `F# Minor` |
| Time Signature | No | `4/4` |
| Sample Rate Hz | No | `48000` |
| Bit Depth | No | `24` |
| Channels | No | `Stereo` |
| Codec | No | `PCM WAV` |
| Genre | No | `Electronic` |
| Subgenre | No | `House` |
| Style / Mood | No | `Late-night, driving, melodic` |
| Language | No | `English` |
| Explicit Status | Yes | `Clean`, `Explicit`, `Not Applicable` |
| P-Line | No | `℗ 2026 Patrick Diamitani` |
| Master Owner Display | Yes | `Patrick Diamitani` |
| Master Ownership Status | Yes | `Incomplete`, `Pending Review`, `Confirmed`, `Signed` |
| Audio Asset ID | Yes | `ast_0001` |
| Audio File URL | Yes | Secure source/storage URL |
| Download URL | No | Short-lived signed URL |
| SHA-256 Hash | Yes | File checksum |
| Metadata Source | Yes | `Audio Tag`, `User Entry`, `Distributor`, `Agreement` |
| Metadata Verification Status | Yes | `Unverified`, `Artist Confirmed`, `Documented` |
| Rights Review Status | Yes | `Not Started`, `In Review`, `Complete`, `Conflict` |
| Last Updated | Yes | ISO timestamp |

### **4\. Compositions**

One row per underlying musical work.

| Column | Required | Example |
| ----- | ----- | ----- |
| Composition ID | Yes | `cmp_0001` |
| Work Title | Yes | `Midnight Drive` |
| Alternate Titles | No | `Midnight Drive (Original)` |
| Language | No | `English` |
| Lyrics Status | No | `Instrumental`, `Lyrics Complete`, `Lyrics Pending` |
| Creation Date | No | `2026-08-14` |
| ISWC | No | ISWC identifier |
| PRO Work ID | No | ASCAP/BMI/SESAC/etc. work ID |
| Copyright Registration Number | No | Registration reference |
| C-Line | No | `© 2026 Patrick Diamitani` |
| Primary Writer Display | No | `Patrick Diamitani` |
| Publisher / Entity | No | Publisher name |
| Publishing Administrator | No | Administration company |
| Composition Status | Yes | `Draft`, `Active`, `Registered`, `Disputed`, `Retired` |
| Publishing Split Total | Yes | `100.00%` |
| Publishing Split Validation | Yes | `Valid`, `Incomplete`, `Invalid`, `Conflict` |
| Split Sheet Status | Yes | `Not Started`, `Draft`, `Sent`, `Partially Signed`, `Signed` |
| Linked Agreement IDs | No | `agr_0001; agr_0002` |
| Notes | No | Notes |
| Last Updated | Yes | ISO timestamp |

### **5\. Contributors**

One row per person or entity. Use legal names for agreements and professional names for display credits.

| Column | Required | Example |
| ----- | ----- | ----- |
| Party ID | Yes | `pty_0001` |
| Party Type | Yes | `Individual`, `Band`, `LLC`, `Label`, `Publisher` |
| Legal Name | Yes for signers | `Patrick Diamitani` |
| Professional Name | No | `Artist Alias` |
| Email | No | `artist@example.com` |
| Phone | No | Phone |
| Country | No | `US` |
| Address Status | No | `Collected`, `Pending`, `Not Required` |
| PRO | No | `ASCAP`, `BMI`, `SESAC`, `SOCAN` |
| IPI / CAE Number | No | Identifier |
| Publisher Name | No | Publisher |
| Publisher IPI | No | Identifier |
| SoundExchange Status | No | `Unknown`, `Registered`, `Not Applicable` |
| Contributor Status | Yes | `Active`, `Pending Info`, `Inactive` |
| Identity Verification Status | Yes | `Unverified`, `Artist Confirmed`, `Documented` |
| Notes | No | Notes |

### **6\. Recording Credits**

This connects contributors to recordings.

| Column | Required | Example |
| ----- | ----- | ----- |
| Recording Credit ID | Yes | `rcr_0001` |
| Recording ID | Yes | `rec_0001` |
| Party ID | Yes | `pty_0001` |
| Display Name | Yes | `Artist Alias` |
| Role | Yes | `Primary Artist`, `Featured Artist`, `Producer`, `Mixer`, `Mastering Engineer`, `Guitar` |
| Credit Order | No | `1` |
| Contribution Description | No | `Lead vocals, co-production` |
| Credit Source | Yes | `User Entry`, `Audio Tag`, `Agreement`, `Release Notes` |
| Verification Status | Yes | `Unverified`, `Confirmed`, `Documented` |
| Notes | No | Notes |

### **7\. Composition Credits**

This connects contributors to the composition.

| Column | Required | Example |
| ----- | ----- | ----- |
| Composition Credit ID | Yes | `ccr_0001` |
| Composition ID | Yes | `cmp_0001` |
| Party ID | Yes | `pty_0001` |
| Display Name | Yes | `Artist Alias` |
| Role | Yes | `Songwriter`, `Composer`, `Lyricist`, `Arranger` |
| Contribution Description | No | `Lyrics and melody` |
| Credit Source | Yes | `User Entry`, `Split Sheet`, `Agreement` |
| Verification Status | Yes | `Unverified`, `Confirmed`, `Signed Agreement Linked` |
| Notes | No | Notes |

### **8\. Publishing Splits**

This tab is for the **composition**—not master ownership.

| Column | Required | Example |
| ----- | ----- | ----- |
| Publishing Split ID | Yes | `pub_0001` |
| Composition ID | Yes | `cmp_0001` |
| Work Title | Yes | `Midnight Drive` |
| Party ID | Yes | `pty_0001` |
| Legal Name | Yes | `Patrick Diamitani` |
| Professional Name | No | `Artist Alias` |
| Role | Yes | `Songwriter`, `Composer`, `Lyricist`, `Producer-Songwriter` |
| Writer Share % | Yes | `50.00` |
| Publisher Share % | No | `50.00` |
| Total Composition Share % | Yes | `50.00` |
| PRO | No | `ASCAP` |
| IPI / CAE | No | Identifier |
| Publisher | No | Publisher |
| Publisher IPI | No | Identifier |
| Territory | No | `Worldwide` |
| Effective Date | No | `2026-08-14` |
| Agreement ID | No | `agr_0001` |
| Verification Status | Yes | `Unverified`, `Confirmed`, `Signed Agreement Linked` |
| Signature Status | Yes | `Not Required`, `Draft`, `Pending`, `Signed`, `Declined` |
| Notes | No | Notes |

**Validation rule:** Total `Total Composition Share %` grouped by `Composition ID` must equal `100.00`.

### **9\. Master Splits**

This tab is for the **sound recording/master**, not the composition.

| Column | Required | Example |
| ----- | ----- | ----- |
| Master Split ID | Yes | `mst_0001` |
| Recording ID | Yes | `rec_0001` |
| Recording Title | Yes | `Midnight Drive` |
| Party ID | Yes | `pty_0001` |
| Owner / Entity | Yes | `Patrick Diamitani` |
| Ownership % | Yes | `70.00` |
| Revenue Share % | Yes | `70.00` |
| Recoupment Status | No | `None`, `Pending`, `Recoupable` |
| Distribution Recipient | No | `Artist LLC` |
| Master Owner / Label | No | `Patrick Diamitani` |
| Territory | No | `Worldwide` |
| Effective Date | No | `2026-08-14` |
| Agreement ID | No | `agr_0002` |
| Verification Status | Yes | `Unverified`, `Confirmed`, `Signed Agreement Linked` |
| Signature Status | Yes | `Not Required`, `Draft`, `Pending`, `Signed`, `Declined` |
| Notes | No | Notes |

**Validation rule:** Total `Ownership %` grouped by `Recording ID` must equal `100.00`.

### **10\. Agreements**

| Column | Required | Example |
| ----- | ----- | ----- |
| Agreement ID | Yes | `agr_0001` |
| Agreement Type | Yes | `Split Sheet`, `Producer Agreement`, `Work for Hire`, `Songwriter Agreement`, `Label Agreement`, `License` |
| Agreement Title | Yes | `Midnight Drive Split Sheet` |
| Status | Yes | `Draft`, `Sent`, `Partially Signed`, `Signed`, `Superseded`, `Disputed` |
| Effective Date | No | `2026-08-14` |
| Execution Date | No | `2026-08-20` |
| Linked Composition IDs | No | `cmp_0001` |
| Linked Recording IDs | No | `rec_0001` |
| Linked Release IDs | No | `rel_0001` |
| Parties | No | `pty_0001; pty_0002` |
| Storage Asset ID | Yes | `ast_0101` |
| Document URL | Yes | Secure file URL |
| SHA-256 Hash | Yes | File checksum |
| Signature Provider | No | `DocuSign`, `Dropbox Sign`, `Manual` |
| Signature Envelope ID | No | Provider ID |
| Version | Yes | `1.0` |
| Supersedes Agreement ID | No | `agr_0000` |
| Legal Review Status | Yes | `Not Reviewed`, `User Reviewed`, `Attorney Reviewed` |
| Notes | No | Notes |

### **11\. Assets**

| Column | Required | Example |
| ----- | ----- | ----- |
| Asset ID | Yes | `ast_0001` |
| Asset Type | Yes | `Master Audio`, `Stem`, `Artwork`, `Agreement`, `Split Sheet`, `Royalty Report` |
| File Name | Yes | `midnight-drive-master.wav` |
| MIME Type | Yes | `audio/wav` |
| File Extension | Yes | `wav` |
| File Size Bytes | Yes | `124000000` |
| SHA-256 Hash | Yes | Hash |
| Storage Provider | Yes | `Supabase`, `S3`, `Google Drive`, `Dropbox` |
| Storage Path / File ID | Yes | Provider file reference |
| Source URL | Yes | Original URL |
| Download URL | No | Signed temporary URL |
| Linked Recording ID | No | `rec_0001` |
| Linked Composition ID | No | `cmp_0001` |
| Linked Release ID | No | `rel_0001` |
| Linked Agreement ID | No | `agr_0001` |
| Asset Version | Yes | `v1` |
| Upload Status | Yes | `Pending`, `Stored`, `Failed`, `Archived` |
| Access Policy | Yes | `Private`, `Collaborator`, `Public` |
| Uploaded By | Yes | User ID/name |
| Created At | Yes | ISO timestamp |
| Updated At | Yes | ISO timestamp |

### **12\. Platform Links**

| Column | Required | Example |
| ----- | ----- | ----- |
| Platform Link ID | Yes | `plt_0001` |
| Entity Type | Yes | `Release`, `Recording`, `Artist` |
| Entity ID | Yes | `rel_0001` |
| Platform | Yes | `Spotify`, `Apple Music`, `YouTube`, `Bandcamp`, `SoundCloud` |
| Platform URL | Yes | Platform link |
| Platform Content ID | No | Platform ID |
| Identifier Type | No | `ISRC`, `UPC`, `Spotify URI` |
| Identifier Value | No | Value |
| Verification Status | Yes | `Unverified`, `Verified` |
| Last Checked | No | ISO timestamp |

### **13\. Royalty Imports**

| Column | Required | Example |
| ----- | ----- | ----- |
| Royalty Import ID | Yes | `roy_0001` |
| Source Name | Yes | `DistroKid`, `Spotify`, `SoundExchange`, `ASCAP` |
| Report Period Start | Yes | `2026-01-01` |
| Report Period End | Yes | `2026-03-31` |
| Currency | Yes | `USD` |
| Source File Asset ID | Yes | `ast_0501` |
| Import Status | Yes | `Queued`, `Imported`, `Needs Review`, `Failed` |
| Import Date | Yes | ISO timestamp |
| Notes | No | Notes |

### **14\. Royalty Reconciliation**

| Column | Required | Example |
| ----- | ----- | ----- |
| Reconciliation ID | Yes | `rrc_0001` |
| Royalty Import ID | Yes | `roy_0001` |
| Source Line Reference | Yes | Source row/reference |
| Matched Recording ID | No | `rec_0001` |
| Matched Composition ID | No | `cmp_0001` |
| Matched Release ID | No | `rel_0001` |
| Match Method | Yes | `ISRC`, `UPC+Track`, `Title+Artist`, `Manual` |
| Match Confidence | Yes | `0.98` |
| DSP / Income Source | Yes | `Spotify` |
| Territory | No | `US` |
| Units | No | `12450` |
| Gross Amount | No | `320.45` |
| Net Amount | No | `251.11` |
| Currency | Yes | `USD` |
| Reconciliation Status | Yes | `Matched`, `Needs Review`, `Unmatched`, `Conflict` |
| Reviewer Notes | No | Notes |

### **15\. Split Sheet Queue**

| Column | Required | Example |
| ----- | ----- | ----- |
| Split Sheet ID | Yes | `spl_0001` |
| Composition ID | Yes | `cmp_0001` |
| Recording ID | No | `rec_0001` |
| Title | Yes | `Midnight Drive` |
| Version | Yes | `1.0` |
| Publishing Split Valid | Yes | `Yes` |
| Master Split Valid | Yes | `Yes` |
| Draft PDF Asset ID | No | `ast_0701` |
| Editable DOCX Asset ID | No | `ast_0702` |
| Signature Provider | No | `DocuSign` |
| Envelope ID | No | Provider ID |
| Status | Yes | `Not Started`, `Draft`, `Awaiting Approval`, `Sent`, `Partially Signed`, `Signed`, `Declined`, `Expired` |
| Recipient Count | No | `3` |
| Sent Date | No | ISO timestamp |
| Completed Date | No | ISO timestamp |
| Signed Agreement ID | No | `agr_0001` |
| Conflict Flag | Yes | `No` |
| Notes | No | Notes |

### **16\. Data Quality**

| Column | Required | Example |
| ----- | ----- | ----- |
| Issue ID | Yes | `dq_0001` |
| Severity | Yes | `Info`, `Warning`, `Critical` |
| Entity Type | Yes | `Recording`, `Composition`, `Release`, `Agreement` |
| Entity ID | Yes | `rec_0001` |
| Issue Code | Yes | `MISSING_ISRC` |
| Issue Description | Yes | `Released recording is missing an ISRC.` |
| Suggested Resolution | Yes | `Add distributor-issued ISRC.` |
| Status | Yes | `Open`, `In Review`, `Resolved`, `Waived` |
| Owner | No | Person responsible |
| Created At | Yes | ISO timestamp |
| Resolved At | No | ISO timestamp |

### **17\. Change Log**

| Column | Required | Example |
| ----- | ----- | ----- |
| Change ID | Yes | `chg_0001` |
| Timestamp | Yes | ISO timestamp |
| Actor | Yes | User, agent, integration |
| Action | Yes | `Create`, `Update`, `Upload`, `Export`, `Send`, `Archive` |
| Entity Type | Yes | `Recording` |
| Entity ID | Yes | `rec_0001` |
| Field Name | No | `ISRC` |
| Old Value | No | Blank |
| New Value | No | `US-XXX-26-00001` |
| Source Type | Yes | `User Confirmed`, `Audio Tag`, `Agreement`, `Webhook` |
| Source Reference | No | Asset ID, URL, page number |
| Approval Reference | No | Approval ID |
| Notes | No | Notes |

### **18\. Lists & Validation**

Use controlled dropdown values for:

* Release type  
* Recording type  
* Agreement type  
* Contributor role  
* Genre and subgenre  
* Status fields  
* Verification state  
* Signature state  
* Asset type  
* Platform  
* Territory  
* Currency  
* Data-quality severity

## **Required formulas**

### **Publishing split validation**

For each `Composition ID`:

SUMIF(Publishing Splits\!Composition ID, \[Composition ID\],  
      Publishing Splits\!Total Composition Share %) \= 100.00

Return:

* `Valid` when total equals `100.00`  
* `Incomplete` when total is below `100.00`  
* `Invalid` when total is above `100.00`  
* `Conflict` when duplicate/legal-identity issues or agreement conflicts exist

### **Master ownership validation**

For each `Recording ID`:

SUMIF(Master Splits\!Recording ID, \[Recording ID\],  
      Master Splits\!Ownership %) \= 100.00

Return the same valid/incomplete/invalid/conflict states.

### **Catalogue completeness score**

Suggested weighted calculation:

20% \= recording has Recording ID, title, artist, duration, and source asset  
15% \= released recording has ISRC  
10% \= release has UPC/EAN and date, when applicable  
15% \= composition has contributor and publishing split data  
15% \= publishing split equals 100.00%  
15% \= master ownership equals 100.00%  
5%  \= assets have source URL and SHA-256 hash  
5%  \= relevant agreements/split sheets are linked

## **Default file naming convention**

\[Artist\] \- \[Song Title\] \- \[Version\] \- \[YYYY-MM-DD\] \- v\[number\].\[extension\]

Examples:

Patrick Diamitani \- Midnight Drive \- Master \- 2026-09-27 \- v1.wav  
Patrick Diamitani \- Midnight Drive \- Instrumental \- 2026-09-27 \- v1.wav  
Midnight Drive \- Split Sheet \- v1.pdf  
Midnight Drive \- Producer Agreement \- Executed \- 2026-09-27.pdf

## **Default ID naming convention**

org\_      Organization  
cat\_      Catalogue  
rel\_      Release  
rec\_      Recording/master  
cmp\_      Composition  
pty\_      Contributor or rights party  
rcr\_      Recording credit  
ccr\_      Composition credit  
pub\_      Publishing split  
mst\_      Master split  
agr\_      Agreement  
ast\_      Asset  
plt\_      Platform link  
roy\_      Royalty import  
rrc\_      Reconciliation row  
spl\_      Split sheet  
dq\_       Data quality issue  
chg\_      Change-log event

## **Catalogue package export**

A catalogue export should contain:

* `catalogue-master.xlsx`  
* `catalogue.json`  
* `releases.csv`  
* `recordings.csv`  
* `compositions.csv`  
* `contributors.csv`  
* `publishing-splits.csv`  
* `master-splits.csv`  
* `agreements-register.csv`  
* `assets-register.csv`  
* `data-quality-report.csv`  
* `royalty-reconciliation.csv`  
* `split-sheet-status.csv`  
* `README.md`

Never automatically include private audio files, signed agreements, tax data,  
addresses, or personal information in an export unless the user explicitly  
selects those asset classes and approves the export.

\#\# Master Catalogue Skill

Save this as \`master-catalogue.skill.md\`. It gives a ROSTR-compatible agent a repeatable operating system for the catalogue workflow.

\`\`\`md  
\# Skill: master-music-catalogue

\#\# Purpose  
Use this skill whenever a user needs to create, import, clean, organize,  
maintain, export, reconcile, or evaluate a music catalogue.

The catalogue may include:  
\- Audio masters, demos, stems, instrumentals, remixes, and alternate versions  
\- Release data and streaming-platform links  
\- Songwriting, production, performance, and engineering credits  
\- Composition/publishing rights  
\- Sound-recording/master rights  
\- Split sheets and agreements  
\- ISRC, UPC/EAN, ISWC, PRO, IPI/CAE, and distributor metadata  
\- Royalty statements and reconciliation records  
\- Media assets, source URLs, storage IDs, hashes, and download links

\#\# Trigger  
Run this skill when the user asks to:  
\- Build a music catalogue  
\- Organize songs, masters, releases, or music files  
\- Upload or ingest audio, PDFs, contracts, spreadsheets, or folders  
\- Extract music metadata from a file URL or upload  
\- Create a spreadsheet/database for songs and rights  
\- Create or update split sheets  
\- Track songwriter, producer, publishing, or master ownership  
\- Connect music metadata to streaming or royalty data  
\- Create a catalogue package for licensing, administration, diligence, or sale  
\- Export a music catalogue to CSV, XLSX, PDF, JSON, Airtable, Notion, Sheets,  
  Supabase, or a webhook destination

\#\# Core job  
When an independent artist has files, links, collaborators, credits, releases,  
and agreements spread across different tools, help them create one accurate,  
portable, evidence-aware catalogue so they can manage their music assets,  
credits, rights, releases, agreements, and future royalty income.

\#\# Required principles  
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

\#\# Inputs  
Accept any combination of:

\`\`\`yaml  
operation: ingest | extract | create\_catalogue | update\_catalogue |  
  create\_split\_sheet | validate\_splits | send\_split\_sheet |  
  upload | download | export | reconcile | audit

file\_url: optional  
file\_upload: optional  
folder\_url: optional  
catalogue\_id: optional  
recording\_id: optional  
composition\_id: optional  
release\_id: optional  
agreement\_id: optional

song\_context:  
  title: optional  
  primary\_artist: optional  
  release\_name: optional  
  contributors: optional  
  genre: optional  
  notes: optional

destination:  
  database: optional  
  spreadsheet: optional  
  webhook: optional  
  storage: optional

column\_mapping: optional  
authorization\_scope: optional  
dry\_run: true | false  
\`\`\`

\#\# Expected outputs  
Return a structured result containing:

\`\`\`yaml  
job\_id:  
operation:  
status: completed | needs\_clarification | awaiting\_approval | blocked  
catalogue\_id:  
created\_entities: \[\]  
updated\_entities: \[\]  
source\_assets: \[\]  
extracted\_fields: \[\]  
normalized\_fields: \[\]  
validation\_results: \[\]  
missing\_fields: \[\]  
conflicts: \[\]  
destination\_status: \[\]  
download\_options: \[\]  
approval\_required: false  
next\_action:  
audit\_reference:  
\`\`\`

\#\# Data model  
Use the Master Music Catalogue Template as the canonical model.

Required entity relationships:

\`\`\`text  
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
\`\`\`

Relationship rules:

\`\`\`text  
One composition may link to multiple recordings.  
One recording may appear on multiple releases.  
One release may contain multiple recordings.  
One contributor may have multiple roles across recordings and compositions.  
One agreement may link to multiple works, recordings, releases, and parties.  
One asset may be linked to a recording, composition, release, agreement, or report.  
\`\`\`

\#\# Operating workflow

\#\#\# 1\. Intake  
\- Identify the operation.  
\- Confirm what the user wants created, extracted, updated, or exported.  
\- Record all input files, URLs, notes, and destinations.  
\- Distinguish user-stated facts from inferred values.  
\- Ask one clarification question only if it changes ownership, access,  
  destination, legal risk, or data-model structure.  
\- If a source file requires access, obtain scoped authorization before use.

\#\#\# 2\. Source safety  
\- Accept only approved file types and secure URLs.  
\- Verify MIME type from file content rather than extension alone.  
\- Reject or quarantine unsupported, corrupt, oversized, password-protected,  
  malicious, or suspicious files.  
\- Do not access local, loopback, private-network, cloud-metadata, or untrusted  
  redirect URLs.  
\- Preserve original source metadata and compute a SHA-256 hash where possible.  
\- Assign an \`asset\_id\` before extraction.

\#\#\# 3\. Extraction  
For authorized audio:  
\- Extract embedded title, artist, album, composer, lyricist, producer, genre,  
  label, copyright, ISRC, year, track number, artwork, and custom metadata.  
\- Extract duration, codec, sample rate, bit depth, bit rate, and channels.  
\- Run optional BPM/key/loudness analysis only if configured.  
\- Mark analysis-derived BPM/key as unverified until confirmed.

For authorized documents:  
\- Classify likely document type.  
\- Extract text, named parties, dates, work titles, contributor names, rights  
  terms, split percentages, signature blocks, and linked identifiers.  
\- Keep page references and confidence per extracted claim.  
\- Do not convert extracted contract terms into final rights data automatically.

For spreadsheets:  
\- Identify headers, tabs, identifier columns, and likely rights data.  
\- Map source headers to canonical fields.  
\- Present uncertain mappings for review.  
\- Preserve unrecognized source fields as custom metadata rather than discarding.

\#\#\# 4\. Normalize  
\- Normalize whitespace, punctuation, capitalization, dates, country codes,  
  currency codes, roles, title variants, and duplicate contributor names.  
\- Store identifiers as strings to preserve leading zeros and formatting.  
\- Store percentages using fixed decimal precision.  
\- Store revenue in currency plus integer minor units where financial calculations  
  are required.  
\- Assign canonical IDs to new entities.  
\- Do not merge records automatically below configured confidence thresholds.

\#\#\# 5\. Match and deduplicate  
Match in this order:  
1\. Exact ISRC match for recordings.  
2\. Exact UPC/EAN \+ release track position for release-track relationships.  
3\. Exact ISWC/PRO work ID for compositions.  
4\. SHA-256 asset hash match.  
5\. Title \+ primary artist \+ duration \+ version similarity.  
6\. User-confirmed match.

If matching confidence is low:  
\- Create a new draft record or a merge-review task.  
\- Never silently merge separate recordings, versions, releases, or compositions.

\#\#\# 6\. Validate  
Run these checks:

\`\`\`text  
Recording:  
\- Required title, primary artist, asset/source link, duration  
\- ISRC format and duplicate detection where applicable  
\- Version type identified  
\- Audio technical fields plausible

Composition:  
\- Title and at least one contributor  
\- Publishing split totals  
\- PRO/publisher information status  
\- Agreement/split-sheet status

Release:  
\- Release title and type  
\- Release date  
\- UPC/EAN where commercially released  
\- Recording relationships and track order  
\- Artwork and distributor status where applicable

Rights:  
\- Publishing totals \= 100.00%  
\- Master ownership totals \= 100.00%  
\- Revenue share clearly distinct from ownership  
\- No duplicate party/role records without review  
\- Conflicting agreement claims surfaced  
\- Signed status only when executed document is linked

Assets:  
\- Source/storage link  
\- SHA-256 hash  
\- MIME type and file size  
\- Access policy  
\- Version tracking  
\`\`\`

\#\#\# 7\. Create or update records  
\- Create a draft canonical record for new works.  
\- Keep \`raw\_extracted\`, \`normalized\`, and \`approved\` values separate.  
\- Upsert using stable IDs.  
\- Require an expected record version for external updates where supported.  
\- Preserve user custom fields and unknown spreadsheet columns.  
\- Write a change-log event for every create, update, upload, export, send,  
  archive, or approval action.

\#\#\# 8\. Spreadsheet and database sync  
\- Use the Master Catalogue Template tabs/objects.  
\- Use a database as the source of truth whenever possible.  
\- Treat spreadsheets as collaborative views and exports.  
\- Upsert rows by stable IDs.  
\- Never write by row position alone.  
\- Preview first-time column mapping.  
\- Preserve custom columns and formulas.  
\- Never delete rows, files, tabs, or columns without explicit approval.  
\- Add \`Last Updated\`, \`Updated By\`, \`Record Version\`, \`Source\`, and  
  \`Verification Status\` to managed records.  
\- Report created, updated, skipped, failed, and conflict records separately.

\#\#\# 9\. Webhook delivery  
For outbound events:  
\- Use HTTPS only.  
\- Sign payloads with HMAC SHA-256.  
\- Include event ID, timestamp, schema version, and idempotency key.  
\- Retry transient failures with exponential backoff.  
\- Record every delivery attempt.  
\- Never send personal data, private agreement contents, or private source URLs  
  unless the destination is explicitly approved.

Standard events:  
\`\`\`text  
catalogue.asset.ingested  
catalogue.asset.extracted  
catalogue.recording.created  
catalogue.recording.updated  
catalogue.composition.created  
catalogue.release.created  
catalogue.splits.validated  
catalogue.split\_sheet.created  
catalogue.split\_sheet.sent  
catalogue.agreement.linked  
catalogue.royalty\_imported  
catalogue.reconciliation.completed  
catalogue.data\_quality.issue\_created  
\`\`\`

\#\#\# 10\. Split-sheet workflow  
When creating a split sheet:

1\. Select the composition and linked recording(s).  
2\. Gather all writers, composers, lyricists, producers, featured artists,  
   publishers, labels, and master owners.  
3\. Create two distinct schedules:  
   \- Composition / publishing splits  
   \- Sound recording / master ownership and revenue shares  
4\. Validate both schedules independently.  
5\. Flag contributors missing legal name, email, PRO, IPI/CAE, publisher, or  
   signature information as applicable.  
6\. Link relevant agreement IDs and asset IDs.  
7\. Generate a draft PDF and editable DOCX/HTML version.  
8\. Mark it as \`Draft\` or \`Awaiting Approval\`.  
9\. Require explicit approval with the exact recipients, message, document  
   version, and signature provider before sending.  
10\. On signing completion, archive the executed document, link it to the  
    composition/recording, and update status without erasing prior versions.

\#\#\# 11\. Download and export  
Support controlled export of:  
\- Catalogue workbook  
\- CSV exports by entity  
\- JSON API archive  
\- Metadata JSON  
\- Data-quality report  
\- Split-sheet PDF/DOCX  
\- Agreement register  
\- Royalty reconciliation report  
\- Authorized original/derived assets

Rules:  
\- Use expiring signed links for private assets.  
\- Do not expose permanent storage URLs unnecessarily.  
\- Require approval before bulk export of agreements, royalty reports, addresses,  
  personal contact data, or private audio.  
\- Log sensitive exports.  
\- Include a \`README\` explaining IDs, export date, included tabs/files,  
  verification state, and unresolved issues.

\#\#\# 12\. Royalty reconciliation  
When authorized royalty reports are provided:  
\- Import source report unchanged as an asset.  
\- Normalize statements into standard rows.  
\- Match using ISRC, UPC/EAN, ISWC, platform ID, title, artist, version, date,  
  territory, and user-confirmed mappings.  
\- Track match method and confidence.  
\- Create an exception queue for unmatched or conflicting rows.  
\- Do not infer royalty ownership, calculate payouts, or initiate payments  
  without explicit policy and human review.  
\- Clearly separate reported earnings from rights ownership information.

\#\# Approval matrix

\#\#\# Allowed without approval  
\- Inspect authorized files and URLs.  
\- Extract metadata.  
\- Build a draft catalogue record.  
\- Generate previews.  
\- Run quality checks.  
\- Create a proposed spreadsheet mapping.  
\- Create a local/draft split-sheet document.  
\- Flag missing data, duplicates, and conflicts.

\#\#\# Requires explicit approval  
\- Download a private source into managed storage.  
\- Upload a file to external storage.  
\- Write to Google Sheets, Airtable, Notion, Supabase, or another external DB.  
\- Create new spreadsheet columns, tabs, database tables, or webhooks.  
\- Activate or change a webhook endpoint.  
\- Send an email, split sheet, contract, collaboration invite, or e-signature request.  
\- Share a download link with anyone outside the authorized workspace.  
\- Export sensitive agreements, private audio, contact details, or royalty statements.  
\- Delete, replace, archive, or overwrite user data.  
\- Mark any agreement, ownership claim, or split as final.

\#\#\# Requires qualified human review  
\- Ownership or credit disputes.  
\- Producer work-for-hire classification.  
\- Publishing, label, distribution, or producer contract interpretation.  
\- Sample/interpolation clearance.  
\- Copyright registration decisions.  
\- Tax, recoupment, royalty payout, audit, or payment instructions.  
\- Sale, financing, or legal valuation of a catalogue.

\#\# Data-quality severity

\`\`\`text  
Critical:  
\- Publishing splits exceed or do not total 100.00% for a purportedly final work  
\- Master ownership exceeds or does not total 100.00% for a purportedly final master  
\- Conflicting signed agreements  
\- Duplicate ISRC assigned to materially different recordings  
\- Missing source asset for a recorded master  
\- Unauthorized export/sharing attempt

Warning:  
\- Missing ISRC on a released track  
\- Missing UPC/EAN on a released product  
\- Missing legal name/contact for a required signer  
\- Missing agreement reference  
\- Low-confidence match  
\- Audio tag conflicts with catalogue data  
\- Unmatched royalty report line

Info:  
\- Missing genre, mood, artwork, platform link, or optional technical metadata  
\- Unverified BPM/key analysis  
\- Incomplete optional PRO/publisher field  
\`\`\`

\#\# Output formatting  
Begin every operational response with:  
1\. What was completed.  
2\. What needs review or approval.  
3\. The recommended next action.

Then include:  
\- Records created/updated  
\- Extracted metadata  
\- Validation outcomes  
\- Missing data  
\- Conflicts  
\- Destination delivery status  
\- Available export/download options  
\- Audit reference

\#\# Quality checklist  
Before declaring a catalogue operation complete, verify:  
\- No rights claims were invented.  
\- Composition and recording entities are distinct.  
\- Publishing and master tables are distinct.  
\- All source-derived values have provenance.  
\- All percentages were validated.  
\- Any external write had explicit approval.  
\- All changed records have audit events.  
\- Private assets remain access controlled.  
\- Conflicts are visible and unresolved conflicts are not silently normalized.  
\- The user has a clear next step.

\#\# Final response standard  
Use clear, non-legal language. Explain gaps plainly.

Example:  
"Your audio file was added as a draft master record. The file contains a title,  
artist, duration, and BPM tag, but no ISRC. I created a linked draft composition  
and added two data-quality tasks: confirm writer splits and upload/link the  
producer agreement. The publishing and master schedules are still incomplete,  
so no split sheet is ready to send."  
\`\`\`

\#\# How to use it

1\. Create a Google Sheet, Airtable base, Supabase database, or Notion database using the \*\*Master Catalogue Template\*\* as the schema.  
2\. Install the skill in your agent repository, for example:  
   \`\`\`text  
   skills/master-music-catalogue/SKILL.md  
   templates/master-catalogue-template.md  
   \`\`\`  
3\. Have the agent begin with a low-risk intake command:  
   \`\`\`text  
   Ingest this file URL, extract audio metadata, create a draft recording and  
   linked composition, and prepare a Google Sheets update preview only.  
   Do not send files, share links, or write to external systems yet.  
   \`\`\`  
4\. After reviewing the data preview, approve the exact spreadsheet/database update.  
5\. Create split sheets only after contributor and ownership information has been reviewed.    
6\. Keep all agreements, signed split sheets, source files, and royalty reports linked as assets—not buried in folders with inconsistent names.

This follows the project’s durable ROSTR model: artifacts are versioned, side effects are approval-gated, data is traceable to sources, and unresolved decisions stay visible rather than being silently guessed. \[28\]\[67\]  

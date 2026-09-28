# Master Music Catalogue Template

## Purpose  
This is the canonical catalogue system for an independent artist, producer,  
label, manager, or music-rights operator.

Use it to organize:  
- Songs and recordings  
- Releases and platform links  
- Credits and collaborators  
- Audio and artwork assets  
- Publishing/composition ownership  
- Master/sound-recording ownership  
- Agreements and split sheets  
- ISRC, UPC/EAN, ISWC, PRO, IPI/CAE, and platform identifiers  
- Royalty statement imports and reconciliation  
- Missing data, conflicts, approvals, and changes

## Core rules  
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

## Workbook tabs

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
| Publishing splits complete | Compositions where split total = 100% | 100% |
| Master splits complete | Recordings where ownership total = 100% | 100% |
| Signed split sheets | Split Sheet Queue status = signed | Track progress |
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

SUMIF(Publishing Splits!Composition ID, [Composition ID],  
      Publishing Splits!Total Composition Share %) = 100.00

Return:

* `Valid` when total equals `100.00`  
* `Incomplete` when total is below `100.00`  
* `Invalid` when total is above `100.00`  
* `Conflict` when duplicate/legal-identity issues or agreement conflicts exist

### **Master ownership validation**

For each `Recording ID`:

SUMIF(Master Splits!Recording ID, [Recording ID],  
      Master Splits!Ownership %) = 100.00

Return the same valid/incomplete/invalid/conflict states.

### **Catalogue completeness score**

Suggested weighted calculation:

20% = recording has Recording ID, title, artist, duration, and source asset  
15% = released recording has ISRC  
10% = release has UPC/EAN and date, when applicable  
15% = composition has contributor and publishing split data  
15% = publishing split equals 100.00%  
15% = master ownership equals 100.00%  
5%  = assets have source URL and SHA-256 hash  
5%  = relevant agreements/split sheets are linked

## **Default file naming convention**

[Artist] - [Song Title] - [Version] - [YYYY-MM-DD] - v[number].[extension]

Examples:

Patrick Diamitani - Midnight Drive - Master - 2026-09-27 - v1.wav  
Patrick Diamitani - Midnight Drive - Instrumental - 2026-09-27 - v1.wav  
Midnight Drive - Split Sheet - v1.pdf  
Midnight Drive - Producer Agreement - Executed - 2026-09-27.pdf

## **Default ID naming convention**

org_      Organization  
cat_      Catalogue  
rel_      Release  
rec_      Recording/master  
cmp_      Composition  
pty_      Contributor or rights party  
rcr_      Recording credit  
ccr_      Composition credit  
pub_      Publishing split  
mst_      Master split  
agr_      Agreement  
ast_      Asset  
plt_      Platform link  
roy_      Royalty import  
rrc_      Reconciliation row  
spl_      Split sheet  
dq_       Data quality issue  
chg_      Change-log event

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

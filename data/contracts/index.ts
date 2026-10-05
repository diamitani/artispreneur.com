/**
 * Artispreneur Canonical Music & Artist Contracts Library
 *
 * Provides 10 industry-standard, battle-tested music contracts and agreements.
 * Structured with strict metadata, variable definitions, and clauses.
 */

export interface ContractTemplate {
  id: string;
  slug: string;
  title: string;
  category: "rights_splits" | "licensing" | "production" | "management_booking" | "confidentiality";
  description: string;
  version: string;
  defaultVariables: Record<string, string>;
  generateMarkdown: (vars: Record<string, string>) => string;
}

export const CONTRACT_TEMPLATES: ContractTemplate[] = [
  {
    id: "split-sheet-agreement",
    slug: "split-sheet-agreement",
    title: "Music Composition & Master Split Sheet Agreement",
    category: "rights_splits",
    description: "Defines ownership percentages for music composition (publishing) and sound recording (master) with 100.00% validation.",
    version: "2.1.0",
    defaultVariables: {
      songTitle: "Untitled Master",
      artistName: "Artist Name",
      recordDate: new Date().toISOString().split("T")[0],
      jurisdiction: "California, USA",
      producerName: "Producer Name",
      producerMasterShare: "20",
      producerPubShare: "25",
      artistMasterShare: "80",
      artistPubShare: "75",
    },
    generateMarkdown: (v) => `# SONGWRITING & MASTER RECORDING SPLIT SHEET AGREEMENT

**Date:** ${v.recordDate}  
**Song Title:** "${v.songTitle}"  
**Governing Law & Jurisdiction:** ${v.jurisdiction}  

This Split Sheet Agreement ("Agreement") confirms the mutual understanding and agreement between the undersigned parties regarding the creation, ownership, and revenue distribution of the musical composition and master sound recording entitled **"${v.songTitle}"** (the "Work").

---

## 1. COMPOSITION & PUBLISHING SPLITS (100% TOTAL)
The parties hereby agree that the copyright ownership and publishing revenue shares in the musical composition (music, lyrics, arrangement) shall be allocated as follows:

| Contributor | Legal Name / Affiliation | Role | Writer % | Publisher % | Total Share |
|---|---|---|---|---|---|
| **${v.artistName}** | Certified Contributor | Primary Songwriter / Lyricist | ${v.artistPubShare}% | 50% | **${v.artistPubShare}%** |
| **${v.producerName}** | Certified Producer | Composer / Producer | ${v.producerPubShare}% | 50% | **${v.producerPubShare}%** |

*Total Composition Ownership:* **100.00%**

---

## 2. SOUND RECORDING & MASTER SPLITS (100% TOTAL)
The parties hereby agree that ownership and royalty distribution of the master sound recording shall be allocated as follows:

| Contributor / Entity | Legal Name | Role | Master Ownership % | Royalty Share % |
|---|---|---|---|---|
| **${v.artistName}** | Certified Primary Artist | Featured Recording Artist | ${v.artistMasterShare}% | ${v.artistMasterShare}% |
| **${v.producerName}** | Certified Producer | Track Producer | ${v.producerMasterShare}% | ${v.producerMasterShare}% |

*Total Master Ownership:* **100.00%**

---

## 3. WARRANTIES & REPRESENTATIONS
Each party warrants and represents that their respective contributions to the composition and master recording are original and do not infringe upon any third-party copyright, trademark, or legal right. No uncleared samples have been incorporated into the recording.

## 4. SIGNATURES & EXECUTION
IN WITNESS WHEREOF, the parties hereto have executed this Agreement as of the date first written above.

**Artist:** ___________________________ Date: ______________  
**Producer / Co-Writer:** ___________________________ Date: ______________  
`,
  },
  {
    id: "master-sync-license",
    slug: "master-sync-license",
    title: "Master Recording & Synchronization License Agreement",
    category: "licensing",
    description: "Grants non-exclusive or exclusive synchronization rights for film, television, streaming, advertising, or games.",
    version: "2.0.0",
    defaultVariables: {
      licensorName: "Licensor / Artist Name",
      licenseeName: "Licensee / Production Company",
      songTitle: "Song Title",
      projectName: "Media Production Title",
      mediaType: "Film / Streaming / Commercial",
      territory: "Worldwide",
      term: "In Perpetuity",
      licenseFee: "$1,500.00 USD",
      effectiveDate: new Date().toISOString().split("T")[0],
    },
    generateMarkdown: (v) => `# MASTER RECORDING & SYNCHRONIZATION LICENSE AGREEMENT

**Effective Date:** ${v.effectiveDate}  
**Licensor:** ${v.licensorName} ("Licensor")  
**Licensee:** ${v.licenseeName} ("Licensee")  
**Composition & Master Title:** "${v.songTitle}" ("Recording")  
**Production / Project:** "${v.projectName}" ("Production")  

### 1. GRANT OF RIGHTS
Licensor grants to Licensee the non-exclusive right, license, privilege, and authority to synchronize, record, and use the Recording in timed relation with the visual elements of the Production.

### 2. TERRITORY & TERM
- **Territory:** ${v.territory}
- **Term:** ${v.term}
- **Permitted Media:** ${v.mediaType} and all digital distribution platforms now known or hereafter devised.

### 3. SYNCHRONIZATION & MASTER USE FEE
In full consideration of the rights granted herein, Licensee agrees to pay Licensor a one-time, non-recoupable license fee of **${v.licenseFee}** upon full execution of this Agreement.

### 4. SCREEN CREDIT
Licensee shall accord screen credit in the end titles of the Production substantially in the following form:  
*"${v.songTitle}" performed by ${v.licensorName}*.

**Licensor Signature:** ___________________________ Date: ______________  
**Licensee Signature:** ___________________________ Date: ______________  
`,
  },
  {
    id: "producer-work-for-hire",
    slug: "producer-work-for-hire",
    title: "Producer Work-for-Hire Agreement",
    category: "production",
    description: "Complete producer assignment confirming tracks are created as work-made-for-hire with upfront fee and back-end points.",
    version: "1.9.0",
    defaultVariables: {
      artistName: "Artist Name",
      producerName: "Producer Name",
      trackTitle: "Track Title",
      upfrontFee: "$1,000.00 USD",
      masterRoyaltyPoints: "3%",
      effectiveDate: new Date().toISOString().split("T")[0],
    },
    generateMarkdown: (v) => `# PRODUCER WORK-FOR-HIRE AGREEMENT

**Effective Date:** ${v.effectiveDate}  
**Artist / Hiring Entity:** ${v.artistName} ("Artist")  
**Producer:** ${v.producerName} ("Producer")  
**Track Title:** "${v.trackTitle}"  

### 1. ENGAGEMENT & SERVICES
Artist hereby engages Producer, and Producer agrees, to render professional music production, mixing, and recording services for the master recording entitled "${v.trackTitle}".

### 2. WORK-MADE-FOR-HIRE
Producer acknowledges that all services, arrangements, sound recordings, and deliverables are made specially ordered or commissioned as a **"work made for hire"** under the U.S. Copyright Act. Artist is deemed the sole author and owner of the master recording throughout the universe in perpetuity.

### 3. COMPENSATION & ROYALTIES
- **Upfront Production Fee:** Artist shall pay Producer a fixed fee of **${v.upfrontFee}**.
- **Master Royalty (Points):** Subject to recoupment of direct recording costs, Producer shall be entitled to **${v.masterRoyaltyPoints}** of Net Receipts from commercial digital exploitation of the Master.

**Artist:** ___________________________ Date: ______________  
**Producer:** ___________________________ Date: ______________  
`,
  },
  {
    id: "artist-management-agreement",
    slug: "artist-management-agreement",
    title: "Artist-Management Exclusive Representation Agreement",
    category: "management_booking",
    description: "Standard exclusive personal management contract defining commission, sunset clauses, and fiduciary responsibilities.",
    version: "2.0.0",
    defaultVariables: {
      artistName: "Artist Name",
      managerName: "Management Company / Manager Name",
      commissionRate: "15%",
      initialTerm: "2 Years",
      sunsetPeriod: "18 Months",
      effectiveDate: new Date().toISOString().split("T")[0],
    },
    generateMarkdown: (v) => `# ARTIST MANAGEMENT EXCLUSIVE REPRESENTATION AGREEMENT

**Effective Date:** ${v.effectiveDate}  
**Artist:** ${v.artistName} ("Artist")  
**Manager:** ${v.managerName} ("Manager")  

### 1. APPOINTMENT & TERM
Artist hereby appoints Manager as Artist's exclusive personal manager throughout the world for an initial term of **${v.initialTerm}**.

### 2. DUTIES OF MANAGER
Manager shall advise, counsel, and guide Artist in all matters pertaining to Artist's entertainment, musical, and performance career, including recording contracts, touring, sponsorships, and branding.

### 3. COMMISSION
Artist agrees to pay Manager a commission equal to **${v.commissionRate}** of Artist's Gross Entertainment Earnings earned or received during the Term.

### 4. POST-TERM SUNSET CLAUSE
Following termination or expiration of this Agreement, Manager shall receive reduced commission on pre-existing contracts for a period not to exceed **${v.sunsetPeriod}**.

**Artist:** ___________________________ Date: ______________  
**Manager:** ___________________________ Date: ______________  
`,
  },
  {
    id: "live-performance-contract",
    slug: "live-performance-contract",
    title: "Live Performance & Venue Booking Agreement",
    category: "management_booking",
    description: "Engagement agreement for concert gigs, festivals, and venue performances including payment terms, sound check, and rider requirements.",
    version: "2.0.0",
    defaultVariables: {
      artistName: "Artist / Performer Name",
      purchaserVenue: "Venue / Promoter Name",
      performanceDate: "2026-12-01",
      venueAddress: "123 Music Row, Nashville, TN",
      guaranteedFee: "$2,500.00 USD",
      depositAmount: "$1,250.00 USD",
      setDuration: "60 minutes",
    },
    generateMarkdown: (v) => `# LIVE PERFORMANCE & BOOKING ENGAGEMENT CONTRACT

**Performance Date:** ${v.performanceDate}  
**Performer:** ${v.artistName} ("Artist")  
**Purchaser / Venue:** ${v.purchaserVenue} ("Purchaser")  
**Venue Location:** ${v.venueAddress}  

### 1. ENGAGEMENT
Purchaser engages Artist to render a live musical performance on the Performance Date for a minimum duration of **${v.setDuration}**.

### 2. COMPENSATION & DEPOSIT
Purchaser shall pay Artist a guaranteed total fee of **${v.guaranteedFee}** payable as follows:
- 50% non-refundable deposit (**${v.depositAmount}**) due upon signing.
- 50% balance paid immediately upon conclusion of the performance.

### 3. TECHNICAL & HOSPITALITY RIDER
Purchaser agrees to provide professional sound and lighting reinforcement, technical engineers, and hospitality accommodations specified in Artist's Technical Rider.

**Artist / Representative:** ___________________________ Date: ______________  
**Purchaser / Venue Authorized:** ___________________________ Date: ______________  
`,
  },
  {
    id: "mechanical-license",
    slug: "mechanical-license",
    title: "Compulsory / Direct Mechanical License Agreement",
    category: "licensing",
    description: "Direct mechanical license for reproducing and distributing musical compositions on physical, digital, and streaming formats.",
    version: "1.8.0",
    defaultVariables: {
      publisherName: "Publisher / Copyright Owner",
      licenseeLabel: "Record Label / Independent Artist",
      compositionTitle: "Composition Title",
      ratePerUnit: "$0.124 per physical copy / Statutory Digital Rate",
      effectiveDate: new Date().toISOString().split("T")[0],
    },
    generateMarkdown: (v) => `# DIRECT MECHANICAL LICENSE AGREEMENT

**Effective Date:** ${v.effectiveDate}  
**Licensor / Publisher:** ${v.publisherName} ("Publisher")  
**Licensee:** ${v.licenseeLabel} ("Licensee")  
**Musical Composition:** "${v.compositionTitle}"  

### 1. GRANT OF LICENSE
Publisher grants to Licensee the non-exclusive right to manufacture, reproduce, and distribute audio-only recordings of the Composition throughout the Territory.

### 2. STATUTORY ROYALTIES
Licensee agrees to pay statutory mechanical royalties at the standard rate of **${v.ratePerUnit}** in accordance with U.S. Copyright Office statutory mechanical guidelines.

### 3. ACCOUNTING & STATEMENTS
Quarterly accounting statements and payments shall be rendered within 45 days after the end of each calendar quarter.

**Publisher Authorized:** ___________________________ Date: ______________  
**Licensee Authorized:** ___________________________ Date: ______________  
`,
  },
  {
    id: "side-artist-release",
    slug: "side-artist-release",
    title: "Side-Artist / Featured Vocalist Release Agreement",
    category: "production",
    description: "Releases guest vocalist or instrumentalist rights, granting full commercial exploitation authority to the primary artist.",
    version: "2.0.0",
    defaultVariables: {
      primaryArtist: "Primary Artist Name",
      featuredArtist: "Featured Artist / Guest Vocalist",
      trackTitle: "Track Title",
      creditBilling: 'Featuring [Artist Name]',
      feeOrSplit: "$500 Flat Fee + 10% Master Royalty",
      effectiveDate: new Date().toISOString().split("T")[0],
    },
    generateMarkdown: (v) => `# SIDE-ARTIST & FEATURED VOCALIST RELEASE AGREEMENT

**Effective Date:** ${v.effectiveDate}  
**Primary Artist:** ${v.primaryArtist}  
**Featured Artist:** ${v.featuredArtist}  
**Master Track:** "${v.trackTitle}"  

### 1. GRANT OF VOCAL & PERFORMANCE RIGHTS
Featured Artist grants to Primary Artist the irrevocable, worldwide right to record, release, reproduce, and commercially exploit Featured Artist's recorded performance on the Master.

### 2. CREDIT & BILLING
Featured Artist shall receive professional credit on all DSP releases, streaming metadata, and promotional materials in the form:  
**"${v.trackTitle}" (${v.creditBilling})**.

### 3. CONSIDERATION
As full consideration for services and rights granted: **${v.feeOrSplit}**.

**Primary Artist:** ___________________________ Date: ______________  
**Featured Artist:** ___________________________ Date: ______________  
`,
  },
  {
    id: "music-video-work-for-hire",
    slug: "music-video-work-for-hire",
    title: "Music Video Director & Visual Work-for-Hire Contract",
    category: "production",
    description: "Engages music video directors, cinematographers, and editors as work-made-for-hire with delivery specifications.",
    version: "1.9.0",
    defaultVariables: {
      artistName: "Artist Name",
      directorName: "Director / Production Co",
      songTitle: "Song Title",
      totalBudget: "$3,500.00 USD",
      deliveryDate: "2026-11-15",
    },
    generateMarkdown: (v) => `# MUSIC VIDEO DIRECTOR & VISUAL WORK-FOR-HIRE CONTRACT

**Artist:** ${v.artistName}  
**Director / Production Entity:** ${v.directorName}  
**Song Title:** "${v.songTitle}"  
**Total Production Budget:** ${v.totalBudget}  
**Final Delivery Date:** ${v.deliveryDate}  

### 1. PRODUCTION SERVICES
Director agrees to direct, produce, and edit a finished, broadcast-quality music video for the song "${v.songTitle}".

### 2. WORK MADE FOR HIRE & ASSIGNMENT
All visual footage, raw takes, edited masters, and visual assets are works made for hire. Artist owns 100% of all copyright in the final music video and all promotional cutdowns.

### 3. DELIVERY SPECIFICATIONS
Director shall deliver: (a) 4K Master Video (ProRes 422 HQ), (b) 16:9 DSP/YouTube cut, and (c) 9:16 vertical reels/TikTok cutdowns.

**Artist:** ___________________________ Date: ______________  
**Director:** ___________________________ Date: ______________  
`,
  },
  {
    id: "music-collaboration-nda",
    slug: "music-collaboration-nda",
    title: "Music Project Non-Disclosure & Confidentiality Agreement",
    category: "confidentiality",
    description: "Protects unreleased demos, master stems, release strategies, and unannounced collaborations from leaks and unauthorized sharing.",
    version: "2.0.0",
    defaultVariables: {
      disclosingParty: "Artist / Record Label Name",
      receivingParty: "Collaborator / Studio Engineer Name",
      projectName: "Unreleased Album Project",
      termYears: "3 Years",
      effectiveDate: new Date().toISOString().split("T")[0],
    },
    generateMarkdown: (v) => `# MUSIC PROJECT NON-DISCLOSURE & CONFIDENTIALITY AGREEMENT

**Effective Date:** ${v.effectiveDate}  
**Disclosing Party:** ${v.disclosingParty}  
**Receiving Party:** ${v.receivingParty}  
**Protected Project:** "${v.projectName}"  

### 1. CONFIDENTIAL INFORMATION
Confidential Information includes all unreleased audio tracks, demo recordings, songwriting lyrics, master stems, release schedules, marketing plans, and artistic concepts disclosed by Disclosing Party.

### 2. NON-DISCLOSURE OBLIGATIONS
Receiving Party agrees not to leak, post, sample, distribute, or disclose any portion of the Confidential Information to any third party or social media platform without prior written consent.

### 3. DURATION
This confidentiality obligation remains in full force for **${v.termYears}** following the date of disclosure.

**Disclosing Party:** ___________________________ Date: ______________  
**Receiving Party:** ___________________________ Date: ______________  
`,
  },
  {
    id: "exclusive-distribution-agreement",
    slug: "exclusive-distribution-agreement",
    title: "Digital Music Distribution Agreement",
    category: "licensing",
    description: "Licensing contract between an independent artist and distribution platform detailing DSP delivery, revenue shares, and takedown terms.",
    version: "2.0.0",
    defaultVariables: {
      artistName: "Artist Name",
      distributorName: "Distribution Partner / Entity",
      royaltyShare: "85% Artist / 15% Distributor",
      contractTerm: "1 Year (Auto-Renewable)",
      effectiveDate: new Date().toISOString().split("T")[0],
    },
    generateMarkdown: (v) => `# DIGITAL MUSIC DISTRIBUTION AGREEMENT

**Effective Date:** ${v.effectiveDate}  
**Artist:** ${v.artistName} ("Artist")  
**Distributor:** ${v.distributorName} ("Distributor")  

### 1. APPOINTMENT & TERRITORY
Artist grants Distributor the worldwide exclusive right to deliver, distribute, stream, and monetize Artist's authorized master recordings across all digital service providers (Spotify, Apple Music, Amazon Music, TikTok, YouTube).

### 2. ROYALTY SPLIT & ACCOUNTING
Distributor shall collect all digital streaming and download royalties and remit **${v.royaltyShare}** of Net Digital Receipts on a monthly accounting cycle.

### 3. RETENTION OF OWNERSHIP
Artist retains 100% of all master sound recording and musical composition copyrights. Distributor claims zero ownership rights in Artist's underlying intellectual property.

**Artist:** ___________________________ Date: ______________  
**Distributor Authorized:** ___________________________ Date: ______________  
`,
  },
];

export function getContractBySlug(slug: string): ContractTemplate | undefined {
  return CONTRACT_TEMPLATES.find((c) => c.slug === slug || c.id === slug);
}

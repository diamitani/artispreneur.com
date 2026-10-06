/**
 * Artispreneur Music Industry Creative Economy & Services Engine
 *
 * Powers the two-sided marketplace where artists, beatmakers, session players,
 * recording engineers, and studios list their fees and book paid creative sessions.
 *
 * Supported Creative Domains:
 * 1. Features & Vocal Performances (Verses, Hooks, Toplines, Adlibs)
 * 2. Beat Production & Stems (Leases, Exclusives, Custom Track Production)
 * 3. Session Instrumentalists (Guitarists, Pianists/Keys, Bassists, Drummers, Horns, Strings)
 * 4. Studio Bookings & Audio Engineering (Hourly/Block Studio Time, Mixing, Mastering, Vocal Tuning)
 * 5. Creative Collaborations (Co-writing, Production Consultation, Song Critiques)
 */

export type ServiceCategory =
  | "features"
  | "beats"
  | "session_musician"
  | "studio_booking"
  | "audio_engineering"
  | "collaboration";

export interface ServiceDomainMeta {
  id: ServiceCategory;
  name: string;
  tagline: string;
  icon: string;
  subcategories: Array<{ id: string; name: string; defaultDeliverables: string[] }>;
}

export const SERVICE_DOMAINS: ServiceDomainMeta[] = [
  {
    id: "features",
    name: "Features & Vocals",
    tagline: "Hire verified vocalists, rappers, and topliners for your next record.",
    icon: "🎙️",
    subcategories: [
      {
        id: "verse_feature",
        name: "16-Bar Verse Feature",
        defaultDeliverables: ["Raw Lead Vocal WAV (Dry)", "Tuned & Processed Vocal (Wet)", "Backing & Harmony Stems"],
      },
      {
        id: "hook_chorus",
        name: "Chorus & Hook Performance",
        defaultDeliverables: ["Main Hook Lead WAV", "Doubles & Harmony Stems", "Adlib Track"],
      },
      {
        id: "topline_writing",
        name: "Complete Topline & Vocals",
        defaultDeliverables: ["Full Song Lead Stems", "Lyric Sheet & Melody Guide", "Vocal Arrangement Session"],
      },
      {
        id: "adlibs_spoken",
        name: "Adlibs, Drops & Voice Intros",
        defaultDeliverables: ["Custom Producer Tag / Intro", "Isolated Adlib FX Stems"],
      },
    ],
  },
  {
    id: "beats",
    name: "Beats & Production",
    tagline: "License industry-ready instrumentals, buy out exclusives, or commission custom tracks.",
    icon: "🎹",
    subcategories: [
      {
        id: "beat_lease",
        name: "Non-Exclusive Beat Lease",
        defaultDeliverables: ["Master 24-bit WAV", "320kbps MP3", "Commercial Distribution License"],
      },
      {
        id: "stem_trackout",
        name: "Full Stem Trackout License",
        defaultDeliverables: ["Individual Instrument Stems (Drums, Bass, Synths)", "Unmastered Mixdown WAV", "MIDI Files"],
      },
      {
        id: "exclusive_buyout",
        name: "Exclusive Beat Buyout",
        defaultDeliverables: ["100% Exclusive Rights Transfer", "Full Lossless WAV Stems", "Project Session Archive"],
      },
      {
        id: "custom_production",
        name: "Custom Beat from Scratch",
        defaultDeliverables: ["Bespoke Instrumental to your Reference", "Unlimited Instruments & Stems", "Arrangement Collaboration"],
      },
    ],
  },
  {
    id: "session_musician",
    name: "Session Instrumentalists",
    tagline: "Book premier guitarists, keys players, live bassists, drummers, and horn sections.",
    icon: "🎸",
    subcategories: [
      {
        id: "guitar",
        name: "Session Guitar (Electric & Acoustic)",
        defaultDeliverables: ["DI Raw Signal WAV", "Amped/Mic'd Stereo Tracks", "Lead Solos & Rhythm Layers"],
      },
      {
        id: "keys_piano",
        name: "Pianos, Rhodes & Synth Layers",
        defaultDeliverables: ["High-Res Stereo Audio Stems", "MIDI Files", "Synthesizer Patch Notes"],
      },
      {
        id: "bass",
        name: "Session Bass (Live & Synth)",
        defaultDeliverables: ["Clean DI Bass WAV", "Amped Bass Tone", "Isolated 808/Sub Stems"],
      },
      {
        id: "drums_percussion",
        name: "Live Drums & Percussion",
        defaultDeliverables: ["Multi-mic Drum Stems (Kick, Snare, Overheads, Rooms)", "One-shot Samples", "Percussion Loops"],
      },
      {
        id: "brass_horns",
        name: "Horns & Brass Section",
        defaultDeliverables: ["Trumpet / Sax / Trombone Stems", "Arranged Horn Stabs", "Harmonized Section WAVs"],
      },
      {
        id: "strings",
        name: "Violin, Cello & String Arrangements",
        defaultDeliverables: ["Multi-tracked Solo String Passes", "Full String Ensemble Mixdown", "Sheet Music / MIDI"],
      },
    ],
  },
  {
    id: "studio_booking",
    name: "Studio Bookings",
    tagline: "Reserve hourly or day blocks at top recording facilities with in-house engineers.",
    icon: "🎛️",
    subcategories: [
      {
        id: "studio_hourly",
        name: "Hourly Recording Studio Time",
        defaultDeliverables: ["Studio Facility Access", "In-House Tracking Engineer", "Raw Session Audio Export"],
      },
      {
        id: "studio_day_block",
        name: "Full-Day Lockout (8-12 Hours)",
        defaultDeliverables: ["Full Facility Lockout", "Live Room & Iso Booth Access", "Complete Multi-track Backup"],
      },
      {
        id: "podcast_voiceover",
        name: "Podcast / Voiceover Suite",
        defaultDeliverables: ["Broadcast Microphone Setup", "Multi-person Headphone Feeds", "Clean Audio WAVs"],
      },
    ],
  },
  {
    id: "audio_engineering",
    name: "Mixing & Mastering",
    tagline: "Get your tracks radio-ready, streaming-optimized, and mixed in stereo or Dolby Atmos.",
    icon: "🎧",
    subcategories: [
      {
        id: "stereo_mix",
        name: "Full Track Stereo Mixing",
        defaultDeliverables: ["24-bit 48kHz Pre-Master WAV", "Instrumental Mix", "Acapella & TV Tracks", "Vocal Up/Down Mixes"],
      },
      {
        id: "mastering",
        name: "Audio Mastering (Streaming & Vinyl)",
        defaultDeliverables: ["Apple Digital Masters Spec WAV", "16-bit 44.1kHz CD WAV", "DDP Image / Vinyl Pre-master"],
      },
      {
        id: "dolby_atmos",
        name: "Dolby Atmos Spatial Audio Mix",
        defaultDeliverables: ["ADM BWF Spatial Audio File", "Binaural Stereo Render", "Channel-bed Stems"],
      },
      {
        id: "vocal_tuning",
        name: "Vocal Tuning & Timing Alignment",
        defaultDeliverables: ["Natural Pitch Correction (Melodyne)", "Pocket Timing Alignment", "Processed Clean Lead Stems"],
      },
    ],
  },
  {
    id: "collaboration",
    name: "Songwriting & Co-Production",
    tagline: "Partner with established writers and producers on song concepts and split agreements.",
    icon: "🤝",
    subcategories: [
      {
        id: "songwriting_session",
        name: "Co-Writing Song Session",
        defaultDeliverables: ["Full Lyrics & Rhyme Schemes", "Chord Chart & Harmonic Guide", "Agreed Split Sheet Draft"],
      },
      {
        id: "ar_critique",
        name: "A&R Consultation & Mix Review",
        defaultDeliverables: ["Detailed Written Production Notes", "DSP Release Strategy Recommendations"],
      },
    ],
  },
];

export interface ArtistServiceItem {
  id: string;
  userId: string;
  stripeAccountId: string;
  artistName: string;
  artistHandle?: string;
  artistAvatarUrl?: string;
  title: string;
  category: ServiceCategory;
  subcategory: string;
  description: string;
  priceCents: number;
  currency: string;
  pricingUnit: "fixed" | "per_hour" | "per_day" | "per_track" | "per_verse";
  turnaroundDays: number;
  revisionsIncluded: number;
  audioSampleUrl?: string;
  coverImageUrl?: string;
  deliverables: string[];
  requirementsPrompt?: string;
  splitSheetPercentage?: number;
  location?: string;
  rating?: number;
  reviewCount?: number;
  isActive: boolean;
  createdAt: string;
}

/**
 * Curated seed catalog of premier music industry services to populate the grand economy out of the box.
 */
export const SEED_MARKETPLACE_SERVICES: ArtistServiceItem[] = [
  {
    id: "srv_feature_verse_01",
    userId: "artist_kendall_vocal",
    stripeAccountId: "acct_1QseedFeature01",
    artistName: "Kendall Vance",
    artistHandle: "kendallvance",
    title: "16-Bar Hip-Hop / R&B Verse Feature",
    category: "features",
    subcategory: "verse_feature",
    description: "Billboard-charting guest verse recorded on a Neumann U87 through Neve 1073 preamp. Includes full dry and wet stems, punchy delivery, and custom adlibs.",
    priceCents: 45000, // $450.00
    currency: "usd",
    pricingUnit: "per_verse",
    turnaroundDays: 4,
    revisionsIncluded: 2,
    audioSampleUrl: "https://assets.artispreneur.com/audio/demos/verse-demo.mp3",
    deliverables: ["24-bit 48kHz Dry Lead Vocal", "Processed Melodyne Stems", "Custom Adlibs & Doubles", "Split Sheet Agreement Draft"],
    requirementsPrompt: "Please provide track BPM, Key signature, song topic, and backing instrumental WAV.",
    splitSheetPercentage: 20.00,
    location: "Atlanta, GA / Remote",
    rating: 4.9,
    reviewCount: 38,
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: "srv_session_guitar_01",
    userId: "artist_mateo_guitar",
    stripeAccountId: "acct_1QseedGuitar01",
    artistName: "Mateo Silva",
    artistHandle: "mateosilvamusic",
    title: "Session Electric Guitar Solo & Neo-Soul Rhythms",
    category: "session_musician",
    subcategory: "guitar",
    description: "Lush chord voicings, melodic lead fills, and soaring solos on Fender Custom Shop Stratocaster & Gibson 335. Analog tone with Kemper / Universal Audio Apollo.",
    priceCents: 17500, // $175.00
    currency: "usd",
    pricingUnit: "per_track",
    turnaroundDays: 2,
    revisionsIncluded: 3,
    audioSampleUrl: "https://assets.artispreneur.com/audio/demos/guitar-demo.mp3",
    deliverables: ["Stereo Mic'd Amp WAV", "Clean 24-bit DI Track", "Lead Solo Stem", "Rhythm Strumming Pass"],
    requirementsPrompt: "Send your instrumental rough mix, BPM, and chord chart (or guide audio).",
    splitSheetPercentage: 0.00,
    location: "Nashville, TN / Remote",
    rating: 5.0,
    reviewCount: 64,
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: "srv_beat_exclusive_01",
    userId: "producer_apex_beats",
    stripeAccountId: "acct_1QseedBeats01",
    artistName: "Apex Audio Labs",
    artistHandle: "apexaudio",
    title: "Exclusive Hard Trap & Dark Cinematic Beat (Full Buyout)",
    category: "beats",
    subcategory: "exclusive_buyout",
    description: "Hard-hitting 808s, orchestral brass chops, and crisp drums. Full ownership transfer — once purchased, this instrumental is removed from all stores forever.",
    priceCents: 75000, // $750.00
    currency: "usd",
    pricingUnit: "fixed",
    turnaroundDays: 1,
    revisionsIncluded: 2,
    deliverables: ["Exclusive Master WAV", "Full Uncompressed Trackout Stems", "Signed Master Rights Transfer Agreement", "MIDI Drum Patterns"],
    requirementsPrompt: "No brief required. Download files immediately or request custom key/tempo adjustments.",
    splitSheetPercentage: 50.00,
    location: "Los Angeles, CA",
    rating: 4.95,
    reviewCount: 92,
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: "srv_studio_booking_01",
    userId: "studio_sound_haven",
    stripeAccountId: "acct_1QseedStudio01",
    artistName: "Sound Haven Studios",
    artistHandle: "soundhavenla",
    title: "Studio A Tracking Lockout w/ Senior Tracking Engineer",
    category: "studio_booking",
    subcategory: "studio_hourly",
    description: "Book our flagship Studio A featuring SSL 4000 G+ Console, Tube Tech CL1B, Sony C800G, and Augspurger Main Monitors. In-house tracking engineer included.",
    priceCents: 12000, // $120.00 / hour
    currency: "usd",
    pricingUnit: "per_hour",
    turnaroundDays: 1,
    revisionsIncluded: 1,
    deliverables: ["Pro Tools Ultimate Session Archive", "Consolidated WAV Multi-tracks", "Studio Mixdown"],
    requirementsPrompt: "Specify booking date, requested hours, number of band members, and technical rider.",
    location: "Burbank, CA (Physical Booking)",
    rating: 5.0,
    reviewCount: 110,
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: "srv_mix_master_01",
    userId: "engineer_elena_mix",
    stripeAccountId: "acct_1QseedMix01",
    artistName: "Elena Rostova (Grammy-Nominated Engineer)",
    artistHandle: "elenamixing",
    title: "Analog Hybrid Mix & DSP Master (Stereo + Dolby Atmos)",
    category: "audio_engineering",
    subcategory: "stereo_mix",
    description: "Broadcast-ready analog hybrid mix summing through Rupert Neve 5088 and SSL bus compressor. Perfectly balanced low-end, vocal warmth, and radio-ready punch.",
    priceCents: 35000, // $350.00
    currency: "usd",
    pricingUnit: "per_track",
    turnaroundDays: 3,
    revisionsIncluded: 3,
    deliverables: ["24-bit 48kHz Master WAV", "Streaming Optimized WAV (-14 LUFS)", "Dolby Atmos ADM BWF", "Instrumental & TV Tracks"],
    requirementsPrompt: "Please send consolidated stems starting at 0:00 (no clipping), rough mix, and 2 reference tracks.",
    location: "London, UK / Remote",
    rating: 4.98,
    reviewCount: 145,
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: "srv_session_keys_01",
    userId: "artist_darius_keys",
    stripeAccountId: "acct_1QseedKeys01",
    artistName: "Darius King",
    artistHandle: "dariuskeys",
    title: "Vintage Rhodes Mk1 & Acoustic Grand Piano Tracking",
    category: "session_musician",
    subcategory: "keys_piano",
    description: "Authentic 1973 Fender Rhodes and Steinway Model B grand piano recordings. Rich jazz, neo-soul, R&B, or pop chord progressions and melodic improvisation.",
    priceCents: 15000, // $150.00
    currency: "usd",
    pricingUnit: "per_track",
    turnaroundDays: 2,
    revisionsIncluded: 2,
    deliverables: ["High-Res Stereo Audio Stems", "Quantized & Unquantized MIDI", "Analog Tape Emulation WAV"],
    requirementsPrompt: "Send track audio, BPM, and mood reference (e.g. Robert Glasper, Herbie Hancock, D'Angelo).",
    location: "Chicago, IL / Remote",
    rating: 4.94,
    reviewCount: 42,
    isActive: true,
    createdAt: new Date().toISOString(),
  },
];

/**
 * Retrieves the human-readable domain metadata for a given category.
 */
export function getServiceDomain(category: ServiceCategory): ServiceDomainMeta | undefined {
  return SERVICE_DOMAINS.find((d) => d.id === category);
}

/**
 * Calculates platform application fee and creator earnings for a service transaction.
 *
 * @param {number} amountCents - Total service fee in cents
 * @param {number} [takeRatePercent=10] - Platform commission percentage (default 10%)
 * @returns {{ applicationFeeCents: number; sellerPayoutCents: number }}
 */
export function calculateServiceEconomics(
  amountCents: number,
  takeRatePercent: number = 10,
): { applicationFeeCents: number; sellerPayoutCents: number } {
  const applicationFeeCents = Math.round(amountCents * (takeRatePercent / 100));
  const sellerPayoutCents = amountCents - applicationFeeCents;
  return { applicationFeeCents, sellerPayoutCents };
}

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

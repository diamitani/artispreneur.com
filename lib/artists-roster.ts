/**
 * Independent Artist Roster & Directory Data
 *
 * Showcases sovereign artists on Artispreneur with verifiable streaming metrics,
 * sound samples, EPK assets, and booking links.
 */

export interface FeaturedArtist {
  id: string;
  slug: string;
  name: string;
  genre: string;
  city: string;
  bio: string;
  monthlyListeners: string;
  listenersDelta: string;
  verified: boolean;
  avatarUrl?: string;
  coverUrl?: string;
  featuredTrack: {
    title: string;
    duration: string;
    audioUrl?: string;
  };
  socials: {
    instagram?: string;
    tiktok?: string;
    youtube?: string;
    spotify?: string;
  };
  topTracks: { title: string; streams: string; duration: string }[];
  bookingEmail: string;
}

export const FEATURED_ARTISTS: FeaturedArtist[] = [
  {
    id: "jay-rivers",
    slug: "jay-rivers",
    name: "Jay Rivers",
    genre: "R&B / Soul",
    city: "Chicago, IL",
    bio: "Jay Rivers is a genre-blending R&B artist from Chicago whose music explores love, loss, and growth. With soulful vocals and raw storytelling, he creates songs that speak directly to the heart.",
    monthlyListeners: "24.8K",
    listenersDelta: "+18%",
    verified: true,
    featuredTrack: {
      title: "Late Nights",
      duration: "3:42",
    },
    socials: {
      instagram: "https://instagram.com",
      tiktok: "https://tiktok.com",
      spotify: "https://spotify.com",
    },
    topTracks: [
      { title: "Late Nights", streams: "142.5K", duration: "3:42" },
      { title: "Southside Frequency", streams: "98.2K", duration: "2:58" },
      { title: "Cold Rain", streams: "45.1K", duration: "3:15" },
    ],
    bookingEmail: "booking@jayriversmusic.com",
  },
  {
    id: "luh-kel",
    slug: "luh-kel",
    name: "Luh Kel",
    genre: "Hip-Hop / Melodic Rap",
    city: "St. Louis, MO",
    bio: "Platinum recording artist capturing raw youth culture through infectious melodic hooks and emotional vulnerability.",
    monthlyListeners: "1.5M",
    listenersDelta: "+24%",
    verified: true,
    featuredTrack: {
      title: "Wrong",
      duration: "3:12",
    },
    socials: {
      instagram: "https://instagram.com",
      youtube: "https://youtube.com",
      spotify: "https://spotify.com",
    },
    topTracks: [
      { title: "Wrong (Platinum)", streams: "185M", duration: "3:12" },
      { title: "BRB", streams: "92M", duration: "2:45" },
      { title: "Pull Up", streams: "74M", duration: "3:01" },
    ],
    bookingEmail: "booking@frvrinternational.com",
  },
  {
    id: "nia-simone",
    slug: "nia-simone",
    name: "Nia Simone",
    genre: "Neo-Soul / Jazz",
    city: "Atlanta, GA",
    bio: "Multi-instrumentalist and vocalist merging vintage Rhodes richness with contemporary Atlanta groove and socially conscious songwriting.",
    monthlyListeners: "68.4K",
    listenersDelta: "+31%",
    verified: true,
    featuredTrack: {
      title: "Honey & Timber",
      duration: "4:05",
    },
    socials: {
      instagram: "https://instagram.com",
      spotify: "https://spotify.com",
    },
    topTracks: [
      { title: "Honey & Timber", streams: "310K", duration: "4:05" },
      { title: "Auburn Avenue", streams: "185K", duration: "3:30" },
      { title: "Sundown Sanctuary", streams: "94K", duration: "4:22" },
    ],
    bookingEmail: "contact@niasimonemusic.com",
  },
  {
    id: "marcus-vance",
    slug: "marcus-vance",
    name: "Marcus Vance",
    genre: "Indie Pop / Alternative",
    city: "Austin, TX",
    bio: "Self-produced multi-instrumentalist crafting cinematic indie anthems for late-night drives and festival sunset sets.",
    monthlyListeners: "42.1K",
    listenersDelta: "+12%",
    verified: false,
    featuredTrack: {
      title: "Electric Horizon",
      duration: "3:28",
    },
    socials: {
      instagram: "https://instagram.com",
      spotify: "https://spotify.com",
    },
    topTracks: [
      { title: "Electric Horizon", streams: "215K", duration: "3:28" },
      { title: "Guadalupe St. Fade", streams: "88K", duration: "3:10" },
    ],
    bookingEmail: "mgmt@marcusvance.com",
  },
  {
    id: "elena-cruz",
    slug: "elena-cruz",
    name: "Elena Cruz",
    genre: "Latin Electronic / Afro-Cuban",
    city: "Miami, FL",
    bio: "Fusing deep sub bass with traditional batá percussion and Cuban vocal cadences. A resident sound of underground Miami nightlife.",
    monthlyListeners: "89.3K",
    listenersDelta: "+45%",
    verified: true,
    featuredTrack: {
      title: "Fuego Lento",
      duration: "3:55",
    },
    socials: {
      instagram: "https://instagram.com",
      tiktok: "https://tiktok.com",
      spotify: "https://spotify.com",
    },
    topTracks: [
      { title: "Fuego Lento", streams: "540K", duration: "3:55" },
      { title: "Calle Ocho Riddim", streams: "390K", duration: "3:18" },
    ],
    bookingEmail: "booking@elenacruzsounds.com",
  },
];

export function getArtistBySlug(slug: string): FeaturedArtist | undefined {
  return FEATURED_ARTISTS.find(
    (a) => a.slug.toLowerCase() === slug.toLowerCase() || a.id.toLowerCase() === slug.toLowerCase()
  );
}

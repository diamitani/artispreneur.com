import type { EpkSubmissionInputs } from "./epk-builder-engine";

/**
 * Fictional artist used for the EPK builder's visual preview (wizard and
 * /epk-showcase/v2-preview.html). Clearly sample content — never shown as a
 * real person's facts. No photos, so the preview shows the gradient fallback.
 */
export const PREVIEW_ARTIST: EpkSubmissionInputs = {
  artistName: "Sample Artist",
  genreMain: "Hip-Hop / Lo-Fi",
  genreAdditional: "Alternative",
  artistType: ["Producer", "Songwriter"],
  currentCity: "Chicago, IL",
  yearStarted: "2017",
  artistIdentity: "An artist who builds the record from the beat up.",
  musicTheme: "Moody instrumentals that grow into full songs.",
  influences: "the artists you name in the form",
  labelName: "Your Label",
  emailAddress: "booking@example.com",
  spotifyLink: "https://open.spotify.com/",
  appleMusicLink: "https://music.apple.com/",
  youtubeLink: "https://www.youtube.com/",
  soundcloudLink: "https://soundcloud.com/",
  releases: [
    { title: "Latest Single", type: "Single", date: "2026-03-30", label: "Your Label", credits: "Produced and composed by Sample Artist", url: "https://www.youtube.com/" },
    { title: "Debut Album", type: "Album", year: "2024", trackCount: 10, notes: "Your strongest project goes here.", url: "https://open.spotify.com/" },
    { title: "Instrumental Tape", type: "Album", year: "2025", url: "https://music.apple.com/" },
    { title: "Earlier Single", type: "Single", year: "2023" },
  ],
  popularTracks: ["Track One", "Track Two", "Track Three"],
  pressQuotes: [{ quote: "Real quotes from real outlets appear here.", outlet: "Press outlet" }],
  shows: [{ date: "2026-11-14", venue: "Your next show", city: "Your city" }],
  technicalRider: "Your inputs, mics and monitors",
};

import type { EpkSubmissionInputs } from "../../lib/epk/epk-builder-engine";

/** A fully filled-in, fictional artist used to exercise every section. */
export const FULL_ARTIST: EpkSubmissionInputs = {
  artistName: "Nova Reyes",
  legalName: "Novalee Reyes",
  genreMain: "Hip-Hop / Lo-Fi",
  genreAdditional: "Alternative",
  artistType: ["Producer", "Songwriter"],
  currentCity: "Chicago, IL",
  yearStarted: "2017",
  proRegistered: "BMI",
  artistIdentity: "An artist who builds the record from the beat up.",
  musicTheme: "Moody instrumentals that grow into full songs.",
  influences: "J Dilla, Madlib",
  pastCollaborations: "Marty Baller on \"No Lie (Cold World)\"",
  labelName: "Delaly Records",
  emailAddress: "booking@novareyes.example",
  phoneNumber: "555-0100",
  spotifyLink: "https://open.spotify.com/artist/example",
  appleMusicLink: "https://music.apple.com/us/artist/example/1",
  youtubeLink: "https://www.youtube.com/@novareyes",
  soundcloudLink: "https://soundcloud.com/novareyes",
  instagramLink: "https://instagram.com/novareyes",
  heroImageUrl: "https://images.example.com/nova-hero.jpg",
  bioImageUrl: "https://images.example.com/nova-bio.jpg",
  releases: [
    { title: "Go West Young Man", type: "Single", date: "2024-03-30", label: "Delaly Records", duration: "2:08", credits: "Produced and composed by Novalee Reyes", url: "https://www.youtube.com/watch?v=example", coverUrl: "https://images.example.com/gowest.jpg" },
    { title: "Too Original", type: "Album", date: "2020-12-25", trackCount: 10, notes: "Includes \"Believe in Everything.\"", url: "https://open.spotify.com/album/example" },
    { title: "Don't Tell My Mom (Instrumentals)", type: "Album", year: "2021", url: "https://music.apple.com/us/album/example" },
    { title: "Into the Night", type: "Single", year: "2023" },
    { title: "Birthday Song", type: "Single", year: "2022" },
  ],
  popularTracks: ["Believe in Everything", "In Art We Trust"],
  pressQuotes: [{ quote: "Patient, warm and built to last.", outlet: "Example Music Weekly", url: "https://press.example.com/review" }],
  shows: [{ date: "2026-11-14", venue: "The Empty Bottle", city: "Chicago, IL" }],
  technicalRider: "2 XLR inputs, 1 DI, stereo monitors",
};

export const SPARSE_ARTIST: EpkSubmissionInputs = {
  artistName: "Solis",
  genreMain: "Indie R&B",
  artistType: [],
  emailAddress: "solis@example.com",
};

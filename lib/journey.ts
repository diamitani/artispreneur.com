import { getSkill } from "@/lib/skills/catalog";

export type JourneyStage = {
  id: "start" | "run" | "grow";
  step: string;
  label: string;
  title: string;
  summary: string;
  points: string[];
  slugs: string[];
};

/** Start / Run / Grow. Every slug is a real playbook in the skills catalog (see tests/journey.test.ts). */
export const JOURNEY: JourneyStage[] = [
  {
    id: "start",
    step: "01",
    label: "Start",
    title: "Make It Official",
    summary: "Build your music business foundation with guided setup, agreements and rights registration.",
    points: ["EIN and business setup guidance", "Split sheets and contract review", "PRO and royalty registration guidance"],
    slugs: ["get-ein", "create-llc", "legal-business-checklist", "create-split-sheet-agreement", "contract-intake", "register-with-pro"],
  },
  {
    id: "run",
    step: "02",
    label: "Run",
    title: "Get Ready to Reach Out",
    summary: "Build your press kit, organize your music and research the right people and places for your goals.",
    points: ["Audience-specific EPK and artist bio", "Venue, press and playlist research", "Catalog and release preparation"],
    slugs: ["create-an-epk", "create-an-artist-bio", "directory-search", "upload-track-to-catalogue", "extract-metadata-from-track", "release-music-with-dsp"],
  },
  {
    id: "grow",
    step: "03",
    label: "Grow",
    title: "Expand Your Reach",
    summary: "Prepare targeted pitches, manage submissions and follow up with the people who can help your music travel.",
    points: ["Press, playlist and venue pitches", "Track contacts and submissions", "Review before sending or publishing"],
    slugs: ["booking-outreach", "media-outreach", "playlist-outreach", "add-music-to-collaborative-playlist", "create-content-calendar", "write-music-video-treatment"],
  },
];

export function getJourneyStage(id: string) {
  return JOURNEY.find((s) => s.id === id);
}

export function journeyCards(stage: JourneyStage) {
  return stage.slugs.map((slug) => {
    const sk = getSkill(slug)!;
    return { slug, name: sk.name, tagline: sk.tagline, href: `/services/${slug}`, icon: sk.icon, category: sk.category, price: sk.price };
  });
}

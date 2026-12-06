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
    summary: "Set up the business side of your music: entity, registrations and the basics of your brand.",
    points: ["EIN & LLC / business setup guidance", "PRO, MLC & SoundExchange registrations", "Brand identity & EPK essentials"],
    slugs: ["get-ein", "create-llc", "legal-business-checklist", "register-with-pro", "write-brand-guidelines", "create-an-epk"],
  },
  {
    id: "run",
    step: "02",
    label: "Run",
    title: "Protect Your Catalog",
    summary: "Keep your songs, splits and royalties in order so you get paid for what you own.",
    points: ["Catalog & ISRC metadata checks", "Split sheets & contract clause reviews", "Royalty sweeps & business finances"],
    slugs: ["upload-track-to-catalogue", "extract-metadata-from-track", "create-split-sheet-agreement", "contract-intake", "claim-tracks-with-pro", "track-royalties-on-dsps"],
  },
  {
    id: "grow",
    step: "03",
    label: "Grow",
    title: "Expand Your Reach",
    summary: "Put your music in front of the right curators, press and venues, and keep content moving.",
    points: ["Curated press, playlist & venue outreach", "Content calendars & video treatments"],
    slugs: ["add-music-to-collaborative-playlist", "media-outreach", "booking-outreach", "directory-search", "create-content-calendar", "write-music-video-treatment"],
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

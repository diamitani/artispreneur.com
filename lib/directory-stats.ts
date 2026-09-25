/**
 * Canonical marketing totals for the industry directory (snapshot: Sep 25, 2026).
 * Single source of truth for UI copy — do not hard-code 145,330 elsewhere.
 */

export const DIRECTORY_TOTAL = 145_330;
export const DIRECTORY_TOTAL_LABEL = "145,330";

export function formatDirectoryCount(n: number): string {
  return n.toLocaleString("en-US");
}

export type DirectoryCategoryCard = {
  /** Marketing display label (also used as ?category= filter key). */
  label: string;
  count: number;
  blurb: string;
  href: string;
  /** Optional Tailwind accent classes for the count / pill. */
  accent?: string;
};

/**
 * Featured 3×3 marketing categories. Aliases (Music Podcasts → Podcasts, etc.)
 * are handled in lib/directory.ts so filters hit every DB spelling.
 * Leftover DB categories (Licensing Libraries, Distributors, Publishers,
 * Record Labels) remain in the 145,330 total but are not featured cards.
 */
export const DIRECTORY_CATEGORY_CARDS: DirectoryCategoryCard[] = [
  {
    label: "Radio",
    count: 67_454,
    blurb: "Stations ready for music pitching",
    href: "/directory?category=Radio",
    accent: "text-amber-800",
  },
  {
    label: "Playlists",
    count: 43_282,
    blurb: "Curators across Spotify and beyond",
    href: "/directory?category=Playlists",
    accent: "text-emerald-800",
  },
  {
    label: "Venues",
    count: 13_612,
    blurb: "Clubs, theaters, and rooms to book",
    href: "/directory?category=Venues",
    accent: "text-violet-800",
  },
  {
    label: "Newspapers",
    count: 10_336,
    blurb: "Local and national music desks",
    href: "/directory?category=Newspapers",
    accent: "text-stone-800",
  },
  {
    label: "Music Blogs",
    count: 5_512,
    blurb: "Writers covering independents",
    href: "/directory?category=Music%20Blogs",
    accent: "text-orange-800",
  },
  {
    label: "Podcasts",
    count: 2_526,
    blurb: "Shows that interview and feature artists",
    href: "/directory?category=Podcasts",
    accent: "text-rose-800",
  },
  {
    label: "Magazines",
    count: 1_195,
    blurb: "Print and digital music press",
    href: "/directory?category=Magazines",
    accent: "text-indigo-800",
  },
  {
    label: "Reviewers",
    count: 1_279,
    blurb: "Critics and album reviewers",
    href: "/directory?category=Reviewers",
    accent: "text-teal-800",
  },
  {
    label: "Press",
    count: 89,
    blurb: "Outlets and contacts for campaigns",
    href: "/directory?category=Press",
    accent: "text-brand",
  },
];

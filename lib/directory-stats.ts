/**
 * Canonical marketing totals for the industry directory (verified unique snapshot).
 * Source: contacts-sync v2-final (53,612) after strong email/url/phone dedupe + Jev.
 * Live DB may still hold inflated raw rows until staging replace — do not use live counts for copy.
 */

export const DIRECTORY_TOTAL = 53_612;
export const DIRECTORY_TOTAL_LABEL = "53,612";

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
 * Featured 3×3 marketing categories from v2-final unique distribution.
 * Aliases (Music Podcasts → Podcasts, etc.) are handled in lib/directory.ts.
 * Small leftover categories remain in the 53,612 total but are not featured cards.
 */
export const DIRECTORY_CATEGORY_CARDS: DirectoryCategoryCard[] = [
  {
    label: "Radio",
    count: 28_567,
    blurb: "Stations ready for music pitching",
    href: "/directory?category=Radio",
    accent: "text-amber-800",
  },
  {
    label: "Venues",
    count: 12_960,
    blurb: "Clubs, theaters, and rooms to book",
    href: "/directory?category=Venues",
    accent: "text-violet-800",
  },
  {
    label: "Playlists",
    count: 5_175,
    blurb: "Curators across Spotify and beyond",
    href: "/directory?category=Playlists",
    accent: "text-emerald-800",
  },
  {
    label: "Music Blogs",
    count: 2_866,
    blurb: "Writers covering independents",
    href: "/directory?category=Music%20Blogs",
    accent: "text-orange-800",
  },
  {
    label: "Newspapers",
    count: 2_200,
    blurb: "Local and national music desks",
    href: "/directory?category=Newspapers",
    accent: "text-stone-800",
  },
  {
    label: "Podcasts",
    count: 711,
    blurb: "Shows that interview and feature artists",
    href: "/directory?category=Podcasts",
    accent: "text-rose-800",
  },
  {
    label: "Reviewers",
    count: 691,
    blurb: "Critics and album reviewers",
    href: "/directory?category=Reviewers",
    accent: "text-teal-800",
  },
  {
    label: "Magazines",
    count: 369,
    blurb: "Print and digital music press",
    href: "/directory?category=Magazines",
    accent: "text-indigo-800",
  },
  {
    label: "Press",
    count: 28,
    blurb: "Outlets and contacts for campaigns",
    href: "/directory?category=Press",
    accent: "text-brand",
  },
];

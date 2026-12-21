export interface NextProduct {
  slug: string;
  name: string;
  short: string;
  title: string;
  body: string;
  points: string[];
  cta: string;
  href: string;
}

export const NEXT_PRODUCTS: NextProduct[] = [
  { slug: "catalogue", name: "Catalogue", short: "Your music, organized", title: "Your catalogue is the asset.", body: "Upload your music and the metadata is handled for you, including BPM, frequency and duration. One clean catalogue powers your splits, your EPK and your releases.", points: ["Upload your music in one place", "Metadata handled: BPM, frequency, duration", "The center of your whole workspace"], cta: "Add your catalogue", href: "/intake" },
  { slug: "split-sheets", name: "Split sheets", short: "Who owns what", title: "Who owns what, written down.", body: "Split sheets that say exactly who owns what on every song, managed in your workspace instead of lost in messages and memory.", points: ["Ownership written down per song", "Managed as your catalogue grows", "No more guessing when money arrives"], cta: "Set up your splits", href: "/split-sheets" },
  { slug: "contracts", name: "Contracts", short: "Agents that read and create", title: "Contracts, read and created for you.", body: "Contract agents read the agreements put in front of you and help create new ones, so you sign with your eyes open.", points: ["Agents that read contracts", "Agents that create new agreements", "Plain language before you sign"], cta: "See contracts", href: "/contracts" },
  { slug: "epk", name: "EPK", short: "Look bookable", title: "A press kit that makes you look bookable.", body: "Your electronic press kit puts your music, story and proof in one link for promoters, venues and press. Paid at artistepks.com.", points: ["One-sheet EPK: $19.99", "Full EPK package: $29", "One link for booking and press"], cta: "Get your EPK", href: "https://artistepks.com" },
  { slug: "academy", name: "Academy", short: "Courses in plain language", title: "Learn the music business.", body: "Courses in plain language, from branding and copyright to PRO registration, distribution, booking shows and business taxes.", points: ["Courses on the music business", "Plain language, artist first", "Use it on every release"], cta: "Start learning", href: "/academy" },
  { slug: "directory", name: "Directory", short: "People and services", title: "The people around the music.", body: "The updated Music Talent Index plus the industry directory: 41,288 canonical entities deduped from 76,430 source records, 18,041 artist records and 23,255 industry records, across radio, venues, playlists, blogs, newspapers, podcasts, reviewers and magazines. Contact access is free when you are signed in.", points: ["41,288 entities in the updated talent index", "18,041 artists and 23,255 industry records", "Free contact access when signed in"], cta: "Browse the directory", href: "/directory" },
  { slug: "ein-pro-setup", name: "EIN and PRO setup", short: "Free flagship setup", title: "Register your business today.", body: "Free EIN guided setup and P.R.O. guide in one wizard. Answer once, then go guided beside the official site or let the browser fill the form and stop for your review. You always tap submit.", points: ["Free EIN guided setup", "Free P.R.O. guide and packet", "Autofill stops for your review"], cta: "Register your business today", href: "/register-business" },
  { slug: "chatgpt-plugin", name: "ChatGPT plugin", short: "Your agent, in chat", title: "Your agent, where you already work.", body: "The Artispreneur ChatGPT plugin brings your label workspace and agent into chat, so help with the business side is one question away.", points: ["ChatGPT plugin available", "Ask about your business in chat", "Connected to your workspace"], cta: "Try the plugin", href: "/developers" },
];

export function getNextProduct(slug: string): NextProduct | undefined {
  return NEXT_PRODUCTS.find((p) => p.slug === slug);
}

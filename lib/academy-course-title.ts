import { getCourse } from "@/lib/content";

// Guided courses can exist without a matching marketing catalog entry.
const GUIDED_TITLES: Record<string, string> = {
  "how-to-set-up-an-llc-for-your-music-business": "How to Set Up an LLC for Your Music Business",
  "how-to-set-up-a-bank-account-for-your-music-business": "How to Set Up a Bank Account for Your Music Business",
  "how-to-use-social-media-to-promote-your-music": "How to Use Social Media to Promote Your Music",
  "how-to-create-video-content-for-your-music": "How to Create Video Content for Your Music",
  "how-to-get-your-music-in-tv-film-and-ads": "How to Get Your Music in TV, Film, and Ads",
  "how-does-music-publishing-work": "How Does Music Publishing Work?",
  "how-to-make-an-epk": "How to Make an EPK",
  "how-to-book-your-first-tour": "How to Book Your First Tour",
  "how-to-sell-beats-online": "How to Sell Beats Online",
};

export function academyCourseTitle(slug: string): string | undefined {
  return getCourse(slug)?.title ?? GUIDED_TITLES[slug];
}

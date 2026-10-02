/**
 * Sample artist used to hydrate public EPK templates (AP-QW-1).
 * Templates: general · booking · partnerships.
 * Keep in sync with the DATA blocks that originally shipped in
 * public/epk-showcase/*.html — the hydrate script expands those in place.
 */
export const EPK_SLUGS = ["general", "booking", "partnerships", "profile", "pat-dia"] as const;
export type EpkSlug = (typeof EPK_SLUGS)[number];

export function isEpkSlug(value: string): value is EpkSlug {
  return (EPK_SLUGS as readonly string[]).includes(value);
}

export const SAMPLE_ARTIST = {
  "name": "Luh Kel",
  "legalName": "Turran Coleman",
  "hometown": "St. Louis, Missouri",
  "genre": "Hip-Hop / R&B",
  "label": "FRVR International",
  "email": "booking@frvrinternational.com",
  "templates": {
    "general": {
      "stats": [
        {
          "value": "2.5M",
          "label": "YouTube Subscribers"
        },
        {
          "value": "1B+",
          "label": "YouTube Views"
        },
        {
          "value": "3B+",
          "label": "TikTok Views"
        },
        {
          "value": "1.5M+",
          "label": "Spotify Monthly Listeners"
        }
      ],
      "facts": [
        {
          "label": "Real Name",
          "value": "Turran Coleman"
        },
        {
          "label": "Born",
          "value": "May 20, 2002"
        },
        {
          "label": "Hometown",
          "value": "St. Louis, Missouri"
        },
        {
          "label": "Genre",
          "value": "Hip-Hop / R&B"
        },
        {
          "label": "Label",
          "value": "FRVR International"
        },
        {
          "label": "Highest Chart",
          "value": "#1 Bubbling Under Hot 100"
        }
      ],
      "platforms": [
        {
          "name": "Spotify",
          "meta": "1.5M+ monthly",
          "href": "#"
        },
        {
          "name": "Apple Music",
          "meta": "Full catalog",
          "href": "#"
        },
        {
          "name": "YouTube",
          "meta": "1B+ views",
          "href": "#"
        },
        {
          "name": "TikTok",
          "meta": "3B+ views",
          "href": "#"
        },
        {
          "name": "SoundCloud",
          "meta": "Early catalog",
          "href": "#"
        },
        {
          "name": "Amazon Music",
          "meta": "Full catalog",
          "href": "#"
        }
      ],
      "releases": [
        {
          "slug": "wrong",
          "title": "Wrong",
          "meta": "Single • April 2019",
          "cert": "RIAA Platinum"
        },
        {
          "slug": "brb",
          "title": "BRB",
          "meta": "Single • June 2019",
          "cert": "RIAA Gold"
        },
        {
          "slug": "pullup",
          "title": "Pull Up",
          "meta": "Single • July 2019",
          "cert": "RIAA Gold"
        },
        {
          "slug": "mixed-emotions",
          "title": "Mixed Emotions",
          "meta": "Mixtape • Nov 15, 2019 • 12 Tracks",
          "cert": ""
        },
        {
          "slug": "love",
          "title": "L.O.V.E.",
          "meta": "Album • October 2020",
          "cert": ""
        },
        {
          "slug": "head-melodies",
          "title": "Head Melodies",
          "meta": "Mixtape • Nov 10, 2023 • 16 Tracks",
          "cert": ""
        },
        {
          "slug": "wrong-2",
          "title": "Wrong 2",
          "meta": "Single • 2025",
          "cert": ""
        }
      ],
      "timeline": [
        {
          "year": "2018",
          "title": "YouTube Beginnings",
          "body": "At 16, Luh Kel starts uploading music to YouTube and SoundCloud from St. Louis, building an early fanbase with raw, melodic tracks."
        },
        {
          "year": "2019",
          "title": "\"Wrong\" Goes Viral & Debut Mixtape",
          "body": "\"Wrong\" drops in April, hits #1 on Bubbling Under Hot 100, earns RIAA Platinum with 240M+ views. Follow-ups \"BRB\" and \"Pull Up\" both go RIAA Gold. Debut mixtape Mixed Emotions drops November 15, featuring PnB Rock, Queen Naija, and Lil Tjay. Signed at 17."
        },
        {
          "year": "2020",
          "title": "L.O.V.E. Album",
          "body": "Sophomore album L.O.V.E. released in October, expanding his sonic range with features and a deluxe edition including a collaboration with Trippie Redd."
        },
        {
          "year": "2023",
          "title": "Head Melodies",
          "body": "16-track mixtape Head Melodies drops November 10, featuring A Boogie wit da Hoodie. A more mature, brash sound showcasing artistic growth."
        },
        {
          "year": "2025",
          "title": "Wrong 2 & Continued Growth",
          "body": "\"Wrong 2\" single released. With 1B+ YouTube views, 3B+ TikTok views, and 2.5M YouTube subscribers, Luh Kel continues to grow under FRVR International."
        }
      ],
      "collabs": [
        {
          "name": "PnB Rock",
          "credit": "\"Wanna See You\" — Mixed Emotions"
        },
        {
          "name": "Queen Naija",
          "credit": "\"Wishing\" — Mixed Emotions"
        },
        {
          "name": "Lil Tjay",
          "credit": "\"Wrong\" Remix"
        },
        {
          "name": "A Boogie wit da Hoodie",
          "credit": "Head Melodies"
        },
        {
          "name": "Trippie Redd",
          "credit": "L.O.V.E. Deluxe"
        },
        {
          "name": "Jay Gwuapo",
          "credit": "Mixed Emotions"
        },
        {
          "name": "IV Jay",
          "credit": "Mixed Emotions"
        },
        {
          "name": "Seddy Hendrinx",
          "credit": "Featured"
        },
        {
          "name": "Jeremih",
          "credit": "Featured"
        }
      ],
      "brands": [
        "Fashion Nova",
        "Reebok",
        "Nike",
        "Disney"
      ],
      "socials": [
        {
          "name": "YouTube",
          "count": "2.5M",
          "href": "#"
        },
        {
          "name": "Instagram",
          "count": "2.3M",
          "href": "#"
        },
        {
          "name": "Spotify",
          "count": "1.5M",
          "href": "#"
        },
        {
          "name": "TikTok",
          "count": "3B+ views",
          "href": "#"
        },
        {
          "name": "X / Twitter",
          "count": "Follow",
          "href": "#"
        },
        {
          "name": "SoundCloud",
          "count": "Follow",
          "href": "#"
        }
      ]
    },
    "booking": {
      "liveStats": [
        {
          "value": "45–75",
          "label": "Minute Headline Set"
        },
        {
          "value": "500–3,000",
          "label": "Typical Capacity"
        },
        {
          "value": "1.5M+",
          "label": "Spotify Monthly Listeners"
        },
        {
          "value": "3B+",
          "label": "TikTok Views"
        }
      ],
      "markets": [
        {
          "city": "St. Louis, MO",
          "metric": "Home market"
        },
        {
          "city": "Atlanta, GA",
          "metric": "Top 5 streaming"
        },
        {
          "city": "Chicago, IL",
          "metric": "Top 5 streaming"
        },
        {
          "city": "Houston, TX",
          "metric": "Top 10 streaming"
        },
        {
          "city": "Los Angeles, CA",
          "metric": "Top 10 streaming"
        },
        {
          "city": "New York, NY",
          "metric": "Top 10 streaming"
        },
        {
          "city": "Detroit, MI",
          "metric": "Strong secondary"
        },
        {
          "city": "Memphis, TN",
          "metric": "Strong secondary"
        }
      ],
      "dates": [
        {
          "date": "Sep 12, 2026",
          "venue": "The Pageant",
          "market": "St. Louis, MO",
          "status": "Confirmed"
        },
        {
          "date": "Sep 19, 2026",
          "venue": "Center Stage",
          "market": "Atlanta, GA",
          "status": "Confirmed"
        },
        {
          "date": "Oct 03, 2026",
          "venue": "House of Blues",
          "market": "Chicago, IL",
          "status": "On Hold"
        },
        {
          "date": "Oct 10, 2026",
          "venue": "Warehouse Live",
          "market": "Houston, TX",
          "status": "On Hold"
        },
        {
          "date": "Oct 24, 2026",
          "venue": "The Novo",
          "market": "Los Angeles, CA",
          "status": "Available"
        },
        {
          "date": "Nov 07, 2026",
          "venue": "Irving Plaza",
          "market": "New York, NY",
          "status": "Available"
        }
      ],
      "showSpecs": [
        {
          "label": "Set Length",
          "value": "45–75 minutes, headline or support"
        },
        {
          "label": "Format",
          "value": "DJ + live vocal; full band on request"
        },
        {
          "label": "Travelling Party",
          "value": "6 — artist, DJ, tour manager, security, 2 guests"
        },
        {
          "label": "Ideal Rooms",
          "value": "500–3,000 cap clubs, theaters, festival stages"
        },
        {
          "label": "Age Policy",
          "value": "All ages or 18+; explicit content"
        },
        {
          "label": "Merch",
          "value": "Artist-controlled merch, 100% / 80-20 negotiable"
        }
      ],
      "facts": [
        {
          "label": "Real Name",
          "value": "Turran Coleman"
        },
        {
          "label": "Born",
          "value": "May 20, 2002"
        },
        {
          "label": "Hometown",
          "value": "St. Louis, MO"
        },
        {
          "label": "Genre",
          "value": "Hip-Hop / R&B"
        },
        {
          "label": "Label",
          "value": "FRVR International"
        },
        {
          "label": "Highest Chart",
          "value": "#1 Bubbling Under Hot 100"
        }
      ],
      "timeline": [
        {
          "year": "2018",
          "title": "YouTube Beginnings",
          "body": "At 16, starts uploading music to YouTube and SoundCloud from St. Louis."
        },
        {
          "year": "2019",
          "title": "\"Wrong\" Goes Platinum",
          "body": "#1 Bubbling Under Hot 100, 240M+ views. \"BRB\" and \"Pull Up\" go Gold. Debut mixtape Mixed Emotions. Signed at 17."
        },
        {
          "year": "2020",
          "title": "L.O.V.E. Album",
          "body": "Sophomore album with a deluxe edition featuring Trippie Redd."
        },
        {
          "year": "2023",
          "title": "Head Melodies",
          "body": "16-track mixtape featuring A Boogie wit da Hoodie."
        },
        {
          "year": "2025",
          "title": "Wrong 2",
          "body": "New single; 1B+ YouTube views and 2.5M subscribers to date."
        }
      ],
      "platforms": [
        {
          "name": "Spotify",
          "meta": "1.5M+",
          "href": "#"
        },
        {
          "name": "Apple Music",
          "meta": "Catalog",
          "href": "#"
        },
        {
          "name": "YouTube",
          "meta": "1B+",
          "href": "#"
        },
        {
          "name": "TikTok",
          "meta": "3B+",
          "href": "#"
        },
        {
          "name": "SoundCloud",
          "meta": "Early",
          "href": "#"
        },
        {
          "name": "Amazon Music",
          "meta": "Catalog",
          "href": "#"
        }
      ],
      "releases": [
        {
          "slug": "wrong",
          "title": "Wrong",
          "meta": "Single • 2019 • Platinum"
        },
        {
          "slug": "brb",
          "title": "BRB",
          "meta": "Single • 2019 • Gold"
        },
        {
          "slug": "pullup",
          "title": "Pull Up",
          "meta": "Single • 2019 • Gold"
        },
        {
          "slug": "mixed-emotions",
          "title": "Mixed Emotions",
          "meta": "Mixtape • 2019"
        },
        {
          "slug": "love",
          "title": "L.O.V.E.",
          "meta": "Album • 2020"
        },
        {
          "slug": "head-melodies",
          "title": "Head Melodies",
          "meta": "Mixtape • 2023"
        },
        {
          "slug": "wrong-2",
          "title": "Wrong 2",
          "meta": "Single • 2025"
        }
      ],
      "collabs": [
        {
          "name": "PnB Rock",
          "credit": "Mixed Emotions"
        },
        {
          "name": "Queen Naija",
          "credit": "\"Wishing\""
        },
        {
          "name": "Lil Tjay",
          "credit": "\"Wrong\" Remix"
        },
        {
          "name": "A Boogie wit da Hoodie",
          "credit": "Head Melodies"
        },
        {
          "name": "Trippie Redd",
          "credit": "L.O.V.E. Deluxe"
        },
        {
          "name": "Jay Gwuapo",
          "credit": "Mixed Emotions"
        },
        {
          "name": "IV Jay",
          "credit": "Mixed Emotions"
        },
        {
          "name": "Seddy Hendrinx",
          "credit": "Featured"
        },
        {
          "name": "Jeremih",
          "credit": "Featured"
        }
      ],
      "rider": [
        {
          "label": "Sound",
          "value": "Professional PA appropriate to room; 2 wireless handheld mics (Shure SM58/Beta 58A)"
        },
        {
          "label": "Playback",
          "value": "DJ position with 2 stereo DI inputs and table; laptop stand"
        },
        {
          "label": "Lighting",
          "value": "House lighting with operator; haze permitted where allowed"
        },
        {
          "label": "Monitors",
          "value": "2 wedges front-fill minimum; IEM feed if available"
        },
        {
          "label": "Backline",
          "value": "None required for DJ set; full band spec on request"
        },
        {
          "label": "Soundcheck",
          "value": "30 minutes minimum, no later than 90 minutes before doors"
        },
        {
          "label": "Dressing Room",
          "value": "Private, lockable, seating for 6, mirror, bottled water"
        },
        {
          "label": "Hospitality",
          "value": "Hot meals or buyout for 6; venue security for stage and load-out"
        }
      ],
      "socials": [
        {
          "name": "YouTube",
          "count": "2.5M subs",
          "href": "#"
        },
        {
          "name": "Instagram",
          "count": "2.3M",
          "href": "#"
        },
        {
          "name": "Spotify",
          "count": "1.5M",
          "href": "#"
        },
        {
          "name": "TikTok",
          "count": "3B+ views",
          "href": "#"
        },
        {
          "name": "X / Twitter",
          "count": "Follow",
          "href": "#"
        },
        {
          "name": "SoundCloud",
          "count": "Follow",
          "href": "#"
        }
      ],
      "contacts": [
        {
          "role": "Booking",
          "name": "FRVR International",
          "email": "booking@frvrinternational.com",
          "mailto": "#"
        },
        {
          "role": "Management",
          "name": "FRVR International",
          "email": "management@frvrinternational.com",
          "mailto": "#"
        },
        {
          "role": "Press & Media",
          "name": "FRVR International",
          "email": "press@frvrinternational.com",
          "mailto": "#"
        }
      ]
    },
    "partnerships": {
      "reach": [
        {
          "value": "2.5M",
          "label": "YouTube Subscribers"
        },
        {
          "value": "2.3M",
          "label": "Instagram Followers"
        },
        {
          "value": "3B+",
          "label": "TikTok Views"
        },
        {
          "value": "1.5M+",
          "label": "Spotify Monthly Listeners"
        }
      ],
      "pillars": [
        {
          "label": "Credibility",
          "value": "RIAA Platinum and Gold records earned independently before age 18."
        },
        {
          "label": "Culture",
          "value": "3B+ TikTok views — his music is the soundtrack, not the ad."
        },
        {
          "label": "Consistency",
          "value": "Six years of releases and an audience that has grown with him."
        }
      ],
      "audience": [
        {
          "label": "Core Age",
          "value": "18–24 (48%)"
        },
        {
          "label": "Gender Split",
          "value": "56% female / 44% male"
        },
        {
          "label": "Top Markets",
          "value": "US, Canada, UK, Nigeria"
        },
        {
          "label": "Geography",
          "value": "Urban & suburban metros"
        },
        {
          "label": "Interests",
          "value": "Fashion, streetwear, sport, gaming"
        }
      ],
      "platformStats": [
        {
          "name": "YouTube",
          "figure": "1B+",
          "note": "Lifetime views • 2.5M subscribers"
        },
        {
          "name": "TikTok",
          "figure": "3B+",
          "note": "Views across original and UGC sounds"
        },
        {
          "name": "Instagram",
          "figure": "2.3M",
          "note": "Followers • high story engagement"
        },
        {
          "name": "Spotify",
          "figure": "1.5M+",
          "note": "Monthly listeners • playlist support"
        }
      ],
      "brands": [
        {
          "name": "Fashion Nova",
          "category": "Fashion"
        },
        {
          "name": "Reebok",
          "category": "Footwear"
        },
        {
          "name": "Nike",
          "category": "Sport"
        },
        {
          "name": "Disney",
          "category": "Entertainment"
        }
      ],
      "formats": [
        {
          "tag": "Digital",
          "title": "Social Campaign",
          "body": "Owned-channel content across Instagram, TikTok, and YouTube — Reels, in-feed, and Stories with swipe-up."
        },
        {
          "tag": "Music",
          "title": "Original Sound",
          "body": "Custom track, hook, or sound designed for a campaign and released to his catalog for organic UGC."
        },
        {
          "tag": "Experiential",
          "title": "Event & Appearance",
          "body": "Performance, meet-and-greet, or brand-hosted activation attached to a live date."
        },
        {
          "tag": "Creative",
          "title": "Ambassadorship",
          "body": "Multi-quarter face-of-brand agreement with content, appearances, and exclusivity terms."
        },
        {
          "tag": "Product",
          "title": "Capsule & Co-Design",
          "body": "Co-designed apparel, footwear, or accessory drop with launch content and release moment."
        },
        {
          "tag": "Sync",
          "title": "Licensing & Sync",
          "body": "Catalog licensing for advertising, film, television, gaming, and trailer placements."
        }
      ],
      "timeline": [
        {
          "year": "2018",
          "title": "YouTube Beginnings",
          "body": "Starts uploading music at 16 from St. Louis."
        },
        {
          "year": "2019",
          "title": "\"Wrong\" Goes Platinum",
          "body": "#1 Bubbling Under Hot 100; \"BRB\" and \"Pull Up\" go Gold; signed at 17."
        },
        {
          "year": "2020",
          "title": "L.O.V.E. Album",
          "body": "Sophomore album with Trippie Redd on the deluxe."
        },
        {
          "year": "2023",
          "title": "Head Melodies",
          "body": "16-track mixtape featuring A Boogie wit da Hoodie."
        },
        {
          "year": "2025",
          "title": "Wrong 2",
          "body": "New single; continued growth under FRVR International."
        }
      ],
      "platforms": [
        {
          "name": "Spotify",
          "meta": "1.5M+",
          "href": "#"
        },
        {
          "name": "Apple Music",
          "meta": "Catalog",
          "href": "#"
        },
        {
          "name": "YouTube",
          "meta": "1B+",
          "href": "#"
        },
        {
          "name": "TikTok",
          "meta": "3B+",
          "href": "#"
        },
        {
          "name": "SoundCloud",
          "meta": "Early",
          "href": "#"
        },
        {
          "name": "Amazon Music",
          "meta": "Catalog",
          "href": "#"
        }
      ],
      "releases": [
        {
          "slug": "wrong",
          "title": "Wrong",
          "meta": "2019 • Platinum"
        },
        {
          "slug": "brb",
          "title": "BRB",
          "meta": "2019 • Gold"
        },
        {
          "slug": "pullup",
          "title": "Pull Up",
          "meta": "2019 • Gold"
        },
        {
          "slug": "mixed-emotions",
          "title": "Mixed Emotions",
          "meta": "2019 • Mixtape"
        },
        {
          "slug": "love",
          "title": "L.O.V.E.",
          "meta": "2020 • Album"
        },
        {
          "slug": "head-melodies",
          "title": "Head Melodies",
          "meta": "2023 • Mixtape"
        },
        {
          "slug": "wrong-2",
          "title": "Wrong 2",
          "meta": "2025 • Single"
        },
        {
          "slug": "next",
          "title": "TBA",
          "meta": "2026 • Upcoming"
        }
      ],
      "collabs": [
        {
          "name": "PnB Rock",
          "credit": "Mixed Emotions"
        },
        {
          "name": "Queen Naija",
          "credit": "\"Wishing\""
        },
        {
          "name": "Lil Tjay",
          "credit": "\"Wrong\" Remix"
        },
        {
          "name": "A Boogie wit da Hoodie",
          "credit": "Head Melodies"
        },
        {
          "name": "Trippie Redd",
          "credit": "L.O.V.E. Deluxe"
        },
        {
          "name": "Jay Gwuapo",
          "credit": "Mixed Emotions"
        },
        {
          "name": "IV Jay",
          "credit": "Mixed Emotions"
        },
        {
          "name": "Seddy Hendrinx",
          "credit": "Featured"
        },
        {
          "name": "Jeremih",
          "credit": "Featured"
        }
      ],
      "socials": [
        {
          "name": "YouTube",
          "count": "2.5M",
          "href": "#"
        },
        {
          "name": "Instagram",
          "count": "2.3M",
          "href": "#"
        },
        {
          "name": "Spotify",
          "count": "1.5M",
          "href": "#"
        },
        {
          "name": "TikTok",
          "count": "3B+",
          "href": "#"
        },
        {
          "name": "X / Twitter",
          "count": "Follow",
          "href": "#"
        },
        {
          "name": "SoundCloud",
          "count": "Follow",
          "href": "#"
        }
      ],
      "contacts": [
        {
          "role": "Partnerships",
          "name": "FRVR International",
          "email": "partnerships@frvrinternational.com",
          "mailto": "#"
        },
        {
          "role": "Management",
          "name": "FRVR International",
          "email": "management@frvrinternational.com",
          "mailto": "#"
        },
        {
          "role": "Booking",
          "name": "FRVR International",
          "email": "booking@frvrinternational.com",
          "mailto": "#"
        }
      ]
    }
  }
} as const;

export const EPK_META: Record<EpkSlug, { title: string; description: string }> = {
  general: {
    title: "General EPK — sample",
    description: "Story-first EPK template with sample artist content (Luh Kel).",
  },
  booking: {
    title: "Booking EPK — sample",
    description: "Buyer-facing EPK template with sample artist content (Luh Kel).",
  },
  partnerships: {
    title: "Partnerships EPK — sample",
    description: "Brand-facing EPK template with sample artist content (Luh Kel).",
  },
  profile: {
    title: "Artist Public Profile & EPK",
    description: "Verified artist public profile, bio, streaming statistics, and press kit showcase.",
  },
  "pat-dia": {
    title: "Pat Dia — Electronic Press Kit (Label-Grade Reference)",
    description: "Official Label-Grade reference EPK for Pat Dia (Patrick Diamitani) — Chicago producer and songwriter. Score: 94/100 Label-Ready.",
  },
};

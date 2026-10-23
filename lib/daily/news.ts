/**
 * Artist Daily News, in-site edition (WS8D).
 *
 * Seeded by ADAPTING real items ingested by the Artist Daily News repo
 * (~/workspace/artistdailynews, src/data/articles.json). Each item here is
 * original Artispreneur commentary on the reported story, with the named
 * source and a link to the original. Third party text is never republished.
 * The canonical home for these articles is artispreneur.com/daily; the
 * redirect and canonical plan for artistdailynews.com is in
 * seo/CONTENT-PIPELINE.md and the WS8 report.
 */

export interface DailyItem {
  slug: string;
  title: string;
  /** ISO date of the underlying report (source published date). */
  date: string;
  topic: string;
  topicLabel: string;
  /** 40 to 60 word direct answer block (AEO layer). */
  answer: string;
  /** Original summary of the reported story, in our words. */
  summary: string;
  /** Original commentary paragraphs: why this matters to independent artists. */
  commentary: string[];
  sourceName: string;
  sourceUrl: string;
  /** Conversion wiring: exactly one of each per article. */
  directory: { label: string; href: string };
  skill: { label: string; href: string };
  courseSlug: string;
  courseLabel: string;
}

export const DAILY_TOPICS: { slug: string; label: string; blurb: string }[] = [
  {
    slug: "streaming",
    label: "Streaming",
    blurb: "Platform changes, playlist policy, and payout news that moves independent artists first.",
  },
  {
    slug: "publishing",
    label: "Publishing and Royalties",
    blurb: "Royalty rates, bundles, registrations, and the fights over what writers get paid.",
  },
  {
    slug: "industry",
    label: "Industry Data",
    blurb: "Revenue reports and market data, translated into what they mean at independent scale.",
  },
  {
    slug: "ai",
    label: "AI and Music",
    blurb: "AI tools, licensing deals, and platform policy, covered for working artists, not spectators.",
  },
  {
    slug: "live",
    label: "Live and Venues",
    blurb: "Touring, venues, festivals, and the live economy independent artists actually play in.",
  },
  {
    slug: "obituaries",
    label: "Obituaries",
    blurb: "Remembering the artists, songwriters, and industry figures whose work built this business. Seeded with the archive as obituary coverage is restored from Artist Daily News.",
  },
];

export const DAILY_ITEMS: DailyItem[] = [
  {
    slug: "riaa-mid-year-2026-revenue",
    title: "RIAA Reports $6 Billion in Mid-Year US Recorded Music Revenue",
    date: "2026-09-01",
    topic: "industry",
    topicLabel: "Industry Data",
    answer:
      "The RIAA reported US recorded music revenue of $6 billion for the first half of 2026, up 6.9 percent, with streaming, physical, and sync all growing and paid subscriptions generating $3.4 billion. For independent artists the headline matters less than the mix: growth is concentrated where registrations and catalogs collect it.",
    summary:
      "The Recording Industry Association of America reported that US recorded music revenues reached $6 billion in the first half of 2026, growth of 6.9 percent that outpaced US inflation. Paid subscriptions accounted for $3.4 billion of the total, and the RIAA reported growth across every major category, including streaming, physical formats, and sync licensing.",
    commentary: [
      "A growing top line is good news, but independent artists do not collect the headline; they collect their registrations. Subscription growth raises the value of every correctly registered song, because performance and mechanical royalties scale with the pool. Catalog depth matters more in a subscription market than in a download market: older songs keep earning as long as they stay registered and discoverable.",
      "Sync growing alongside streaming is the second signal. Sync pays per placement, not per stream, and it rewards artists whose paperwork is clean enough to license on a deadline. If your splits are undocumented, a growing sync market passes you by for reasons that have nothing to do with your music.",
    ],
    sourceName: "RIAA News",
    sourceUrl:
      "https://www.riaa.com/news/riaa-reports-6-billion-in-mid-year-recorded-music-revenue-with-growth-across-every-major-category/",
    directory: { label: "Magazines that cover the music economy", href: "/directory/category/magazines" },
    skill: { label: "Track royalties across every platform", href: "/services/royalty-registration" },
    courseSlug: "how-to-create-a-music-catalogue",
    courseLabel: "How to Create a Music Catalogue",
  },
  {
    slug: "spotify-amazon-bundling-nmpa-publishers",
    title: "NMPA: Streaming Bundles Have Cost Publishers Nearly $500 Million Since 2024",
    date: "2026-06-11",
    topic: "publishing",
    topicLabel: "Publishing and Royalties",
    answer:
      "The National Music Publishers' Association says Spotify and Amazon Music's bundling strategy has cost music publishers nearly $500 million in royalties since 2024, because bundled subscriptions pay a lower mechanical rate. Independent songwriters feel this in smaller mechanical checks, which makes every other royalty stream worth registering properly.",
    summary:
      "The National Music Publishers' Association (NMPA) reported that Spotify and Amazon's practice of bundling music with other services, such as audiobooks, has reduced the mechanical royalty rate paid on those subscriptions. The NMPA estimates the sustained effect at nearly $500 million in lost publisher royalties since 2024 and presented the data as a significant hit to songwriter income.",
    commentary: [
      "Bundling is an accounting classification with a songwriter at the end of it. When a subscription counts as a bundle, the music inside it is paid at a lower mechanical rate, and writers with no leverage absorb the difference quietly. You cannot renegotiate Spotify's bundle. You can make sure the royalties you are owed at whatever rate are actually registered, matched, and collected, which is the part of this story an independent writer controls.",
      "This is also why publishing literacy is becoming a survival skill rather than a back office detail. Writers who understand which royalty is which can spot a shrinking line item and know which fight it belongs to. Writers who do not just see a smaller check and assume the music earned less.",
    ],
    sourceName: "NMPA News",
    sourceUrl:
      "https://www.nmpa.org/spotify-and-amazon-musics-bundling-shenanigans-have-cost-music-publishers-nearly-500-million-since-2024-nmpa-reveals/",
    directory: { label: "Press contacts for publishing and rights stories", href: "/directory/category/press" },
    skill: { label: "Register works so royalties find you", href: "/services/royalty-registration" },
    courseSlug: "how-to-register-with-a-p-r-o",
    courseLabel: "How to Register With a P.R.O",
  },
  {
    slug: "avoid-fake-spotify-playlists",
    title: "CD Baby's Guide to Spotting Fake Playlists and Artificial Streaming",
    date: "2026-08-18",
    topic: "streaming",
    topicLabel: "Streaming",
    answer:
      "CD Baby's DIY Musician guide explains how fake playlists and artificial streaming schemes target independent artists chasing Spotify placements, and how to avoid them. The rule for artists is simple: never pay for guaranteed streams or placements. Artificial streaming can get a record flagged, withheld, or removed, and it poisons your data.",
    summary:
      "DIY Musician, CD Baby's artist education publication, published guidance on avoiding fake Spotify playlists and artificial streaming. The piece notes that getting onto Spotify playlists is one of the most common questions independent artists ask, that official editorial placements can change a record's trajectory overnight, and that bad actors exploit exactly that hope with paid schemes that put the artist's catalog at risk.",
    commentary: [
      "The economics of the scam are worth understanding. A fake playlist operator sells hope by the thousand streams, delivers bot plays that no human hears, and leaves the artist holding the enforcement risk. Platforms police artificial streaming at the track and account level, and the artist, not the promoter, loses the record, the royalties, or the account standing.",
      "The legitimate version of playlist strategy is slower and works: pitch curators whose playlists fit your sound, one song at a time, with lead time, and let saves and repeat listens do what bots fake. Our directory hub for playlist curators lays out that pitch step by step, and the Academy course below goes deeper.",
    ],
    sourceName: "DIY Musician (CD Baby)",
    sourceUrl:
      "https://diymusician.cdbaby.com/music-streaming/avoid-fake-spotify-playlists/",
    directory: { label: "Playlist curators and how to pitch them", href: "/directory/category/playlists" },
    skill: { label: "Plan a release the right way", href: "/services/release-engine" },
    courseSlug: "how-to-submit-music-to-blogs-playlists",
    courseLabel: "How to Submit Music to Blogs and Playlists",
  },
  {
    slug: "spotify-ai-chatbot-artists",
    title: "What Spotify's AI Chatbot Means for How Fans Find Your Music",
    date: "2026-07-30",
    topic: "ai",
    topicLabel: "AI and Music",
    answer:
      "Spotify is rolling out an AI powered voice chatbot that lets fans discover music, save songs, follow artists, learn their listening history, and build playlists by talking. For independent artists, discovery is becoming a conversation, which makes clean metadata, consistent profiles, and clear artist facts easier for both fans and machines to find.",
    summary:
      "DIY Musician reported that Spotify is rolling out an AI powered voice command feature, a chatbot fans can talk to directly inside the platform. According to the report, fans can ask the bot to help discover music, save new songs, follow artists, learn about their own listening history, and build playlists.",
    commentary: [
      "When fans ask a machine for music like yours, the machine answers from data: your genres, your metadata, your profile text, and the listening patterns around your songs. Artists cannot pitch the chatbot, but they can stop being illegible to it. Consistent genre tags, a current bio with the words fans would actually say, and complete profiles on every platform are the unglamorous work that conversational discovery rewards.",
      "This is the same shift answer engines are bringing to search, which is why Artispreneur treats artist facts as infrastructure. The clearer your facts are in every place they appear, the more often both fans and their assistants land on you.",
    ],
    sourceName: "DIY Musician (CD Baby)",
    sourceUrl:
      "https://diymusician.cdbaby.com/music-streaming/spotify-launches-ai-chatbot/",
    directory: { label: "Podcasts covering AI and the music business", href: "/directory/category/podcasts" },
    skill: { label: "Write a bio machines and humans both understand", href: "/services/bio-writer" },
    courseSlug: "how-to-brand-yourself-as-an-artist",
    courseLabel: "How to Brand Yourself as an Artist",
  },
  {
    slug: "suno-licensed-ai-models",
    title: "Suno Replaces Its AI Models With Licensed Ones as Copyright Suits Continue",
    date: "2026-09-10",
    topic: "ai",
    topicLabel: "AI and Music",
    answer:
      "Suno has launched a new generation of AI music models trained on licensed music, replacing its previous models while copyright lawsuits against AI music companies continue, according to RouteNote. The direction of travel matters for independent artists: licensing is becoming the price of admission for AI music, and owned catalogs are the asset being licensed.",
    summary:
      "RouteNote reported that Suno launched new V6 AI music models trained on licensed music, replacing its earlier models as the company attempts to reshape its position while copyright lawsuits continue. The report frames the move as part of the wider shift in what independent artists need to know about how AI music tools are built and on what material.",
    commentary: [
      "Whatever you think of AI music tools, the licensing turn is the story. Models trained on licensed catalogs mean catalogs have a new buyer, and the artists who own their masters and publishing, with paperwork to prove it, are the ones who can sell. Artists whose ownership is undocumented cannot license what they cannot prove they own.",
      "The practical move is boring and valuable: keep your catalog registered, your splits signed, and your ownership records in one place. Licensing markets, AI or otherwise, pay the organized.",
    ],
    sourceName: "RouteNote Distribution",
    sourceUrl:
      "https://routenote.com/blog/suno-replaces-ai-models-with-new-licensed-music-models-amid-copyright-suits/",
    directory: { label: "Music blogs covering AI and rights", href: "/directory/category/music-blogs" },
    skill: { label: "Understand a license before you sign one", href: "/services/sync-guide" },
    courseSlug: "how-to-license-your-music",
    courseLabel: "How to License Your Music",
  },
  {
    slug: "atlanta-venues-independent-artists",
    title: "Symphonic's Guide to Atlanta Venues That Book Independent Artists",
    date: "2026-09-11",
    topic: "live",
    topicLabel: "Live and Venues",
    answer:
      "Symphonic Distribution published a guide to Atlanta venues that genuinely support independent artists, noting that Atlanta has a deep live scene but the right room depends on where an artist is in their draw. The useful lesson travels: book the room that fits your current audience, prove it, and graduate.",
    summary:
      "Symphonic Distribution published a guide to the best Atlanta music venues for independent artists. The guide notes that Atlanta has a deep live music scene, that well known rooms exist all over the city, and that not every stage makes sense for artists still building an audience, so the guide focuses on venues that genuinely support independent artists.",
    commentary: [
      "Venue guides are really draw guides. Every city has the same ladder: rooms that book developing artists, rooms that book proven local draws, and rooms that book touring acts. Pitching the wrong rung wastes the one first impression that room gives you. Our Atlanta city hub lays out how the city's studio and venue ladders connect, and the venues hub covers the pitch itself.",
      "The other lesson is that distributors are now publishing the playbooks. When a distributor writes your venue strategy, the industry is telling you the live game is part of the release game. Treat your next local date as a release asset, not an afterthought.",
    ],
    sourceName: "Symphonic Distribution",
    sourceUrl:
      "https://blog.symphonic.com/2026/09/11/best-music-venues-for-independent-artists-in-atlanta/",
    directory: { label: "Atlanta city hub: rooms, studios, and the local ladder", href: "/directory/city/atlanta" },
    skill: { label: "Find and book the right venues", href: "/services/venue-finder" },
    courseSlug: "how-to-promote-your-own-shows",
    courseLabel: "How to Promote Your Own Shows",
  },
];

export function getDailyItem(slug: string): DailyItem | undefined {
  return DAILY_ITEMS.find((i) => i.slug === slug);
}

export function getDailyByTopic(topic: string): DailyItem[] {
  return DAILY_ITEMS.filter((i) => i.topic === topic);
}

export function latestEditionDate(): string {
  return DAILY_ITEMS.map((i) => i.date).sort().slice(-1)[0] ?? "2026-10-23";
}

export function relatedDailyItems(item: DailyItem, count = 3): DailyItem[] {
  const same = DAILY_ITEMS.filter(
    (i) => i.slug !== item.slug && i.topic === item.topic,
  );
  const rest = DAILY_ITEMS.filter(
    (i) => i.slug !== item.slug && i.topic !== item.topic,
  );
  return [...same, ...rest].slice(0, count);
}

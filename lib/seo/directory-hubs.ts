/**
 * Directory hub definitions (WS8A).
 *
 * A hub is indexable ONLY because it carries a unique value block: what this
 * contact type does, how to pitch it, common mistakes, a related skill and a
 * related course. Counts come solely from lib/directory-stats.ts category
 * cards. Genre and city hubs carry no counts (no canonical per-genre or
 * per-city totals exist, so none are stated).
 */
import { DIRECTORY_CATEGORY_CARDS } from "@/lib/directory-stats";

export interface DirectoryHub {
  slug: string;
  name: string;
  kind: "category" | "genre" | "city";
  /** Canonical count label for category hubs; null where no canonical count exists. */
  countLabel: string | null;
  /** Where the hub sends readers to browse the live directory. */
  directoryHref: string;
  /** 40 to 60 word direct answer block (AEO layer). */
  answer: string;
  whatTheyDo: string;
  pitchSteps: string[];
  mistakes: string[];
  skill: { label: string; href: string };
  course: { label: string; slug: string };
  faq: { q: string; a: string }[];
}

function categoryCount(label: string): string {
  const card = DIRECTORY_CATEGORY_CARDS.find((c) => c.label === label);
  return card ? card.count.toLocaleString("en-US") : "";
}
function categoryHref(label: string): string {
  const card = DIRECTORY_CATEGORY_CARDS.find((c) => c.label === label);
  return card ? card.href : "/directory";
}

export const CATEGORY_HUBS: DirectoryHub[] = [
  {
    slug: "radio",
    name: "Radio Stations",
    kind: "category",
    countLabel: categoryCount("Radio"),
    directoryHref: categoryHref("Radio"),
    answer:
      "Radio contacts in the Artispreneur directory are stations and programmers who accept music from independent artists, from college and community stations to commercial specialty shows. Start with stations that already play your genre, send one focus track with a short pitch, and follow up once. Servicing matters more than blasting every station at once.",
    whatTheyDo:
      "Program directors and music directors decide what gets added to rotation or featured on specialty shows. College, community, and public radio remain the most open doors for independent artists because their programmers are hired to find new music, not only to repeat proven hits. A single add on the right show can run for weeks and reaches listeners who still discover music by listening, not scrolling.",
    pitchSteps: [
      "Pick stations that already play artists who sound like you, and note the exact show or program.",
      "Send one focus track, not an album: a clean streaming link, the radio edit if the song needs one, and a two line pitch naming the show it fits.",
      "Include the facts programmers need: genre, hometown, release date, and whether the track is clean.",
      "Follow up once, about ten days later, with any real news: a show date in their market or a new placement.",
    ],
    mistakes: [
      "Emailing every station the same generic blast with no show or genre fit.",
      "Sending explicit tracks to stations that need clean edits, without flagging it.",
      "Pitching before the song is live on streaming, so interested programmers cannot find it.",
    ],
    skill: { label: "Run a radio and press campaign", href: "/services/campaign-architect" },
    course: { label: "How to Network in the Music Industry", slug: "how-to-network-in-the-music-industry" },
    faq: [
      {
        q: "Do independent artists still get played on radio?",
        a: "Yes, most realistically on college, community, public, and specialty programming, where finding new music is part of the job. Commercial rotation is harder and usually follows streaming and local proof.",
      },
      {
        q: "What should a radio pitch email include?",
        a: "One focus track link, the genre, your hometown, the release date, whether the edit is clean, and one line on why it fits that station or show. Keep it short enough to read in under a minute.",
      },
    ],
  },
  {
    slug: "venues",
    name: "Venues",
    kind: "category",
    countLabel: categoryCount("Venues"),
    directoryHref: categoryHref("Venues"),
    answer:
      "Venue contacts in the Artispreneur directory are the clubs, theaters, and rooms independent artists can book, plus the people who book them. Pitch a specific date range, your realistic draw in that city, and a bill you can help fill. Bookers book shows that sell drinks and tickets, so lead with the audience you bring.",
    whatTheyDo:
      "Venue bookers and talent buyers fill a calendar. Their job is risk management: every night they give an artist is a night the room has to pay staff, sound, and rent. They say yes fastest to artists who bring a local draw, fit the room's genre history, and make the night easy to promote. Support slots and multi artist bills are the normal first step into a new room.",
    pitchSteps: [
      "Name the room, the date range, and the bill: who else plays, and why the night works as a package.",
      "State your honest draw in that city and link proof: past show photos, ticket counts, or a local opener with a following.",
      "Send a live video before studio links. Bookers book stage acts, not recordings.",
      "Offer flexibility: weeknights and support slots get new artists into rooms that weekends never will.",
    ],
    mistakes: [
      "Asking for a Friday headline slot with no local draw or history in the market.",
      "Sending a long bio instead of a live video and a draw number.",
      "Pitching a genre the room never books, which tells the booker you never checked.",
    ],
    skill: { label: "Find and book the right venues", href: "/services/venue-finder" },
    course: { label: "How to Promote Your Own Shows", slug: "how-to-promote-your-own-shows" },
    faq: [
      {
        q: "What do venue bookers want to see in a pitch?",
        a: "A specific date range, a live performance video, an honest local draw number, and a proposed bill. Anything that lowers the booker's risk raises your chance of a yes.",
      },
      {
        q: "How far ahead should I pitch a venue?",
        a: "Most independent rooms book two to four months out. Pitch inside that window with flexible dates rather than asking about next weekend or next year.",
      },
    ],
  },
  {
    slug: "playlists",
    name: "Playlist Curators",
    kind: "category",
    countLabel: categoryCount("Playlists"),
    directoryHref: categoryHref("Playlists"),
    answer:
      "Playlist curators in the Artispreneur directory run independent and collaborative playlists that accept submissions from independent artists. Pitch one song that fits the playlist's sound and mood, name the exact playlist, and never pay for placement. Fit beats quality here: a strong song in the wrong playlist gets skipped, and skips hurt.",
    whatTheyDo:
      "Independent curators build and maintain playlists that listeners follow for a mood, a genre, or a moment. Unlike editorial playlists, which artists pitch through platform tools, independent curators can be contacted directly and need a constant supply of fitting music to keep followers engaged. A placement on a well matched playlist produces saves and repeat listens, the signals that feed algorithmic discovery.",
    pitchSteps: [
      "Listen to the playlist first and pick the one song of yours that truly fits its mood and tempo.",
      "Name the playlist and the fit in your first line, then link the track with its release date.",
      "Pitch before or on release week, when curators are programming new additions.",
      "Reciprocate: follow, share, and add curators' own music where it fits your playlists.",
    ],
    mistakes: [
      "Paying for placement, which risks artificial streaming penalties and removal.",
      "Sending a song that clashes with the playlist's mood because it is your newest release.",
      "Asking for a placement without ever listening to the playlist.",
    ],
    skill: { label: "Plan the release behind the pitch", href: "/services/release-engine" },
    course: { label: "How to Submit Music to Blogs and Playlists", slug: "how-to-submit-music-to-blogs-playlists" },
    faq: [
      {
        q: "Should I pay a curator for playlist placement?",
        a: "No. Paid placement on playlists that guarantee streams is the pattern behind artificial streaming enforcement. Legitimate curators charge nothing or run transparent submission platforms; the pitch itself should be free.",
      },
      {
        q: "How many songs should I pitch to one curator?",
        a: "One. A single well matched song respects the curator's time and makes the fit easy to judge. Send the next song on the next release.",
      },
    ],
  },
  {
    slug: "music-blogs",
    name: "Music Blogs",
    kind: "category",
    countLabel: categoryCount("Music Blogs"),
    directoryHref: categoryHref("Music Blogs"),
    answer:
      "Music blogs in the Artispreneur directory are writers and outlets that cover independent artists with reviews, premieres, and interviews. Pitch a story, not just a song: a premiere, a local angle, or a release with a real hook. Give the writer lead time, an exclusive when you can, and everything they need in one email.",
    whatTheyDo:
      "Blog writers and editors turn new music into stories their readers trust. A write-up adds credibility that ads cannot buy, gets quoted in bios and press kits, and often leads to interviews, reviews, and playlist attention. Blogs run on exclusives and angles: a premiere, a first listen, or a hometown story gives a writer something no other outlet has.",
    pitchSteps: [
      "Read recent posts and pitch the section or writer whose taste matches your sound.",
      "Offer an angle: a premiere, an exclusive first listen, or a story only you can tell.",
      "Send two to three weeks before release with a private streaming link, photos, and a short bio.",
      "Follow up once, politely, and share the piece everywhere when it runs.",
    ],
    mistakes: [
      "Pitching after the release, when the premiere value is gone.",
      "Sending download links or attachments instead of a streaming link.",
      "Writing a pitch that could be sent to any blog without changing a word.",
    ],
    skill: { label: "Build a press campaign around the story", href: "/services/campaign-architect" },
    course: { label: "How to Submit Music to Blogs and Playlists", slug: "how-to-submit-music-to-blogs-playlists" },
    faq: [
      {
        q: "When should I pitch a music blog?",
        a: "Two to three weeks before release is the working window. Blogs need lead time to listen, decide, and schedule, and premieres only exist before the song is public.",
      },
      {
        q: "What is a premiere and why do blogs want one?",
        a: "A premiere is the first public play of a track or video, given to one outlet exclusively. It gives the blog unique content its readers cannot get elsewhere, which is why it is the strongest pitch an independent artist can offer.",
      },
    ],
  },
  {
    slug: "newspapers",
    name: "Newspapers",
    kind: "category",
    countLabel: categoryCount("Newspapers"),
    directoryHref: categoryHref("Newspapers"),
    answer:
      "Newspaper contacts in the Artispreneur directory are local and national music desks that cover artists with a community story. Newspapers book coverage around local angles: a hometown release, a benefit show, a milestone with a human story. Pitch the arts editor with the local hook first and the music second, well before the event date.",
    whatTheyDo:
      "Arts and entertainment editors at newspapers cover music as community news. They are not looking for the next streaming hit; they are looking for a local story their readers recognize: the hometown artist coming home, the venue anniversary show, the benefit concert, the teacher by day and singer by night. A newspaper feature carries unusual weight with bookers, grant panels, and older ticket buyers.",
    pitchSteps: [
      "Lead with the local angle: hometown, neighborhood venue, community benefit, or local collaborator.",
      "Pitch three to four weeks ahead of a dated event, because print calendars close early.",
      "Offer a strong photo and a short interview window; papers need art and quotes.",
      "Send the pitch to the arts or entertainment editor, not the general news inbox.",
    ],
    mistakes: [
      "Pitching a national story with no local connection to the paper's readers.",
      "Sending the pitch the week of the show, after calendars have closed.",
      "Treating a newspaper like a blog and offering a premiere instead of a story.",
    ],
    skill: { label: "Shape the story with a campaign plan", href: "/services/campaign-architect" },
    course: { label: "How to Network in the Music Industry", slug: "how-to-network-in-the-music-industry" },
    faq: [
      {
        q: "Why would a newspaper cover an independent artist?",
        a: "When the story is local news: a hometown connection, a notable venue, a benefit, or a milestone their readers care about. The local angle is the whole pitch.",
      },
      {
        q: "Who at a newspaper should I contact?",
        a: "The arts, entertainment, or music editor for features, and the calendar editor for event listings. Both are separate inboxes at most papers, and a listing plus a feature is a realistic outcome.",
      },
    ],
  },
  {
    slug: "podcasts",
    name: "Podcasts",
    kind: "category",
    countLabel: categoryCount("Podcasts"),
    directoryHref: categoryHref("Podcasts"),
    answer:
      "Podcasts in the Artispreneur directory are shows that interview and feature independent artists. Pitch yourself as a guest with a topic, not a discography: the lesson you learned, the system you built, the story behind the new record. Producers book conversations their listeners will finish, so make the conversation easy to imagine.",
    whatTheyDo:
      "Podcast hosts and producers book guests who can hold a conversation their audience cares about. For artists, a podcast interview is long form proof of personality: it feeds booking, press, and fan loyalty in a way a single song post cannot. Music podcasts range from interview shows to review and discovery formats, and each wants a slightly different pitch.",
    pitchSteps: [
      "Listen to at least one full episode and reference a specific moment in your pitch.",
      "Propose a topic: a lesson, a turning point, or a process you can teach, tied to your release.",
      "Offer flexible recording times, a decent microphone, and links to past interviews if you have them.",
      "After recording, share the episode to your audience and send the host your thanks and assets promptly.",
    ],
    mistakes: [
      "Pitching 'I have a new album' with no topic or angle for the conversation.",
      "Targeting shows that never book guests or never cover your genre.",
      "Recording on a phone in a loud room, which makes producers reluctant to book you again.",
    ],
    skill: { label: "Get outreach emails written and sent", href: "/services/email-engine" },
    course: { label: "How to Network in the Music Industry", slug: "how-to-network-in-the-music-industry" },
    faq: [
      {
        q: "What makes a good podcast pitch from an artist?",
        a: "A named episode you listened to, a specific conversation topic, and a tie to something timely like a release or tour. Producers book topics, not catalogs.",
      },
      {
        q: "Do I need a big following to get booked on podcasts?",
        a: "No. Smaller and mid sized shows book interesting guests with a clear topic. A sharp angle and a good recording setup beat raw follower counts at this level.",
      },
    ],
  },
  {
    slug: "reviewers",
    name: "Reviewers",
    kind: "category",
    countLabel: categoryCount("Reviewers"),
    directoryHref: categoryHref("Reviewers"),
    answer:
      "Reviewers in the Artispreneur directory are critics who write album and single reviews for independent artists. Send finished, mastered music with real lead time, the story behind the record, and no conditions. A fair review you can quote is worth more than a friendly one nobody trusts, and critics remember artists who respect the process.",
    whatTheyDo:
      "Reviewers listen closely and publish judgment: reviews that fans, bookers, and other writers quote when deciding whether an artist is serious. Critics work weeks ahead, listen to far more music than they can cover, and choose records with a story, a point of view, or a sound worth describing. Their coverage is earned, never bought, and that is exactly why it carries weight.",
    pitchSteps: [
      "Send the finished record four to six weeks before release, with a private streaming link.",
      "Include a one page story: what the record is about, who made it, and why now.",
      "Name two or three reference artists honestly, so the critic can place the sound fast.",
      "Accept the verdict. Quote what helps, learn from what does not, and never argue with a review.",
    ],
    mistakes: [
      "Sending demos or unfinished mixes and expecting a review of the final record.",
      "Asking for a guaranteed positive review, which ends the relationship instantly.",
      "Pitching a critic who covers a completely different genre.",
    ],
    skill: { label: "Build the campaign a review lands in", href: "/services/campaign-architect" },
    course: { label: "How to Brand Yourself as an Artist", slug: "how-to-brand-yourself-as-an-artist" },
    faq: [
      {
        q: "How far ahead do reviewers need music?",
        a: "Four to six weeks before release is the professional standard. Reviews are scheduled content, and late submissions compete with everything that arrived on time.",
      },
      {
        q: "Can I ask a reviewer to change a negative review?",
        a: "You can correct a factual error, politely, once. Arguing with an opinion damages your reputation with every outlet that hears about it. Quote the lines that help and move on.",
      },
    ],
  },
  {
    slug: "magazines",
    name: "Magazines",
    kind: "category",
    countLabel: categoryCount("Magazines"),
    directoryHref: categoryHref("Magazines"),
    answer:
      "Magazines in the Artispreneur directory are print and digital publications that run features, interviews, and scene coverage on independent artists. Magazine timelines are the longest in music press: pitch features months ahead, with strong photography and a story bigger than one single. A magazine feature is a credibility asset you will quote for years.",
    whatTheyDo:
      "Magazine editors plan issues and features months in advance and commission stories with a shelf life: artist profiles, scene reports, and interviews built around a release or a moment. Print and digital features carry production value, photography, and editing that make them the most quotable coverage an independent artist can earn. The tradeoff is time: nothing at a magazine happens in a week.",
    pitchSteps: [
      "Pitch eight to twelve weeks ahead for features, tied to a release, tour, or anniversary with a story arc.",
      "Lead with photography: magazines need strong images, and great photos open doors.",
      "Propose the feature format: profile, interview, or scene piece, and why their readers care.",
      "Work through a publicist or a warm introduction when you can; cold pitches need a stronger story.",
    ],
    mistakes: [
      "Pitching a single release with a two week timeline to a monthly publication.",
      "Sending low resolution or inconsistent photography.",
      "Pitching a story with no angle beyond the music itself.",
    ],
    skill: { label: "Plan the full campaign, not one pitch", href: "/services/campaign-architect" },
    course: { label: "How to Brand Yourself as an Artist", slug: "how-to-brand-yourself-as-an-artist" },
    faq: [
      {
        q: "How early should I pitch a magazine?",
        a: "Eight to twelve weeks before the moment you want covered. Monthly and quarterly publications lock features far ahead, and digital desks at magazines still plan in weeks, not days.",
      },
      {
        q: "What photography do magazines need?",
        a: "High resolution, well lit images with a consistent visual identity, plus live shots if you have them. Photography is often the difference between a feature and a pass.",
      },
    ],
  },
  {
    slug: "press",
    name: "Press Contacts",
    kind: "category",
    countLabel: categoryCount("Press"),
    directoryHref: categoryHref("Press"),
    answer:
      "Press contacts in the Artispreneur directory are outlets and writers who cover releases and campaigns across formats. Treat press as a relationship list, not a blast list: segment by genre and beat, pitch one story at a time, and keep your press page current so every contact you earn can find your facts, photos, and music in one place.",
    whatTheyDo:
      "Press contacts are the working list behind every campaign: the writers, editors, and outlets who might premiere a track, review a record, list a show, or interview you this cycle and next. Managed well, the list compounds: each release reaches people who already know your name. Managed badly, as a one time blast, it burns the exact relationships a career is built on.",
    pitchSteps: [
      "Segment your list by beat and genre before you write a single pitch.",
      "Keep an always current press page: bio, photos, focus track, and contact in one link.",
      "Pitch one story per release and track who opened, replied, and covered you.",
      "Between releases, send nothing but real news. Silence is better than noise.",
    ],
    mistakes: [
      "Buying or scraping a giant list and blasting it without segmentation.",
      "Hiding basic facts like hometown, genre, and release date behind extra clicks.",
      "Following up more than twice, which converts a contact into a block.",
    ],
    skill: { label: "Write the outreach sequence", href: "/services/email-engine" },
    course: { label: "How to Brand Yourself as an Artist", slug: "how-to-brand-yourself-as-an-artist" },
    faq: [
      {
        q: "What belongs on an artist press page?",
        a: "A short bio, high resolution photos, your focus track with a streaming link, recent press quotes, tour dates, and one clear contact. Everything a writer needs, on one page, with no downloads required to listen.",
      },
      {
        q: "How many times should I follow up with press?",
        a: "Once is standard, twice is the limit. A short follow up with one new fact respects the writer's inbox; more than that reads as pressure and gets filtered.",
      },
    ],
  },
];

const GENRE_BASE = {
  directoryHref: "/directory",
  course: { label: "How to Submit Music to Blogs and Playlists", slug: "how-to-submit-music-to-blogs-playlists" },
  skill: { label: "Find the right contacts for your sound", href: "/services/campaign-architect" },
};

export const GENRE_HUBS: DirectoryHub[] = [
  {
    ...GENRE_BASE,
    slug: "hip-hop",
    name: "Hip-Hop Contacts",
    kind: "genre",
    countLabel: null,
    answer:
      "Hip-hop contacts in the Artispreneur directory include the blogs, playlists, radio shows, and venues that book and cover independent rap artists. Hip-hop gatekeepers move on proof of motion: a video, a local show history, and one record that is already reacting. Pitch the record with momentum, not the whole catalog.",
    whatTheyDo:
      "Hip-hop blogs, playlist curators, and college radio shows break independent rap earlier than any other format, but they are flooded. What cuts through is evidence of a scene: freestyles and videos that travel, local openers and features with artists slightly ahead of you, and a release cadence that shows you are not a one song act.",
    pitchSteps: [
      "Lead with the visual: link the video or performance clip before the audio.",
      "Name your city and scene; hip-hop coverage is deeply local before it is national.",
      "Show cadence: mention the release schedule, not just this single.",
      "Offer blogs a premiere on the video, which travels further than audio alone.",
    ],
    mistakes: [
      "Buying playlist placements or stream packages, which hip-hop blogs spot instantly.",
      "Pitching national outlets before any local coverage exists.",
      "Sending a bio with no video in a video first genre.",
    ],
    faq: [
      { q: "What do hip-hop blogs want first, audio or video?", a: "Video, almost always. A strong visual proves the record and the artist at once, and it is what their readers share." },
      { q: "How important is local coverage for hip-hop artists?", a: "It is the foundation. National blogs follow local scenes, so hometown coverage is usually the first real door." },
    ],
  },
  {
    ...GENRE_BASE,
    slug: "country",
    name: "Country Contacts",
    kind: "genre",
    countLabel: null,
    answer:
      "Country contacts in the Artispreneur directory include the radio programmers, venues, and writers who work with independent country artists. Country still runs on radio, rooms, and relationships: songwriter rounds, dance halls, and regional touring build the story that national coverage later tells. Pitch live proof and a radio ready single.",
    whatTheyDo:
      "Country gatekeepers value live craft and songwriting. Programmers want singles that fit their station's sound and test well with listeners who stay loyal for decades. Venues from listening rooms to dance halls book artists who can hold a room for a full night, and writers cover the songwriters behind the songs as much as the singers.",
    pitchSteps: [
      "Pitch the single that works live, with the writers credited in the email.",
      "Include your regional touring history and the rooms you have played.",
      "For radio, send the clean edit and the story behind the song in two lines.",
      "Play songwriter rounds and open locally; country relationships are built in rooms.",
    ],
    mistakes: [
      "Pitching a pop crossover track to traditional country radio.",
      "Skipping regional touring and pitching national press first.",
      "Hiding the songwriters, in a genre that honors them.",
    ],
    faq: [
      { q: "Does country radio still matter for independent artists?", a: "Yes. Regional and specialty country radio remains a real discovery and credibility channel, especially paired with steady local touring." },
      { q: "What is a songwriter round and why pitch around it?", a: "A round is several songwriters trading songs on one stage. It is Nashville's core networking format and a proven way to meet writers, publishers, and bookers in one night." },
    ],
  },
  {
    ...GENRE_BASE,
    slug: "rock",
    name: "Rock Contacts",
    kind: "genre",
    countLabel: null,
    answer:
      "Rock contacts in the Artispreneur directory include the venues, blogs, reviewers, and radio shows that cover independent rock. Rock is a live genre: bookers and writers respond to stage footage, tour history, and records that sound like a band in a room. Pitch the live show first and let the record prove it.",
    whatTheyDo:
      "Rock gatekeepers book and cover energy they can verify. Venue bookers want bands that can open a bill and keep a room drinking. Reviewers and blogs favor records with a point of view and a live reputation behind them, and college and specialty radio still break guitar music that streaming playlists overlook.",
    pitchSteps: [
      "Send live footage from a real room, not a rehearsal space, as the first link.",
      "Pitch support slots on tours passing through your region, with your draw stated honestly.",
      "Give reviewers the album story and the tour dates in the same email.",
      "Build a regional circuit before chasing national coverage.",
    ],
    mistakes: [
      "Sending only studio links to people who book live rooms.",
      "Pitching metal, punk, and indie rock outlets with one generic email.",
      "Having no tour dates when pitching an album built for the stage.",
    ],
    faq: [
      { q: "What do rock venue bookers check first?", a: "Live video and local draw. If the footage proves the room will stay and the draw covers the night, the conversation continues." },
      { q: "Do rock reviewers still influence bookings?", a: "Yes. A quoted review line travels into pitches, grant applications, and festival submissions long after publication." },
    ],
  },
  {
    ...GENRE_BASE,
    slug: "pop",
    name: "Pop Contacts",
    kind: "genre",
    countLabel: null,
    answer:
      "Pop contacts in the Artispreneur directory include the playlists, blogs, and press that cover independent pop artists. Pop gatekeepers decide in seconds: the hook has to be obvious in the first listen and the visual identity has to match the record. Pitch one undeniable chorus, a clean brand, and short form video proof.",
    whatTheyDo:
      "Pop curators and writers program for immediacy and identity. Playlist editors need songs that hold a listener in the first thirty seconds. Blogs want a visual world and a story angle beyond the single, and press wants an artist who photographs like the record sounds. Consistency across all of it is the audition.",
    pitchSteps: [
      "Lead with the chorus: timestamp it or use a clip that starts there.",
      "Send visuals that match the record's world, consistently branded.",
      "Show short form video traction with real numbers, never inflated ones.",
      "Pitch playlists on release week and blogs two to three weeks before.",
    ],
    mistakes: [
      "Burying the hook a minute into the pitch track.",
      "Visuals that look like a different artist than the record sounds like.",
      "Pitching every outlet the same week with no sequence or story.",
    ],
    faq: [
      { q: "How fast do pop curators decide on a song?", a: "Within the first listen, often the first thirty seconds. Put the strongest moment first in every pitch format you control." },
      { q: "What press angle works for independent pop?", a: "Identity plus craft: who you are, how the record was made, and the visual world around it. A single alone is rarely a story." },
    ],
  },
  {
    ...GENRE_BASE,
    slug: "electronic",
    name: "Electronic Contacts",
    kind: "genre",
    countLabel: null,
    answer:
      "Electronic contacts in the Artispreneur directory include the playlists, blogs, and venues that book and cover independent electronic artists. This scene runs on mixes, remixes, and DJ support: a track that working DJs actually play is the strongest pitch there is. Send club ready files and proof of dancefloor reaction.",
    whatTheyDo:
      "Electronic gatekeepers trade in utility: DJs need tracks that work in sets, curators need records that fit a session or a late night playlist, and promoters book artists who can hold a floor. Mixes and live set recordings are the genre's resume, and remix swaps are its networking currency.",
    pitchSteps: [
      "Send streamable links plus downloadable club ready files for DJs who ask.",
      "Pitch with proof: a mix placement, a DJ support quote, or floor footage.",
      "Offer a remix swap with a peer artist to open each other's audiences.",
      "Target promoters with a live or DJ set recording, not only singles.",
    ],
    mistakes: [
      "Sending radio edits to DJs who need extended mixes.",
      "Pitching festival stages with no club or support history.",
      "Ignoring the mix circuit, where electronic reputations are actually built.",
    ],
    faq: [
      { q: "What file do DJs want from a pitch?", a: "A streaming link to judge the track, then a high quality download of the extended or club mix once they want it. Make the second step effortless." },
      { q: "How do electronic artists get booked without an agent?", a: "Through promoters who have seen set recordings and support history. A reliable opener who holds the early floor gets rebooked and recommended." },
    ],
  },
  {
    ...GENRE_BASE,
    slug: "r-and-b",
    name: "R&B Contacts",
    kind: "genre",
    countLabel: null,
    answer:
      "R&B contacts in the Artispreneur directory include the playlists, blogs, radio shows, and venues that feature independent R&B artists. R&B rewards vocal proof and patience: live vocal footage, slow burn playlist fits, and writers who cover the genre deeply. Pitch the voice first and the story of the record second.",
    whatTheyDo:
      "R&B curators program by mood and vocal quality, and the genre's blogs and shows take time to build trust with an artist. Slow, consistent placement on mood playlists compounds for months. Live rooms that book R&B want singers who can carry an intimate room, which makes small venue footage unusually persuasive.",
    pitchSteps: [
      "Lead with live vocal footage, stripped back if possible; the voice is the pitch.",
      "Pitch mood and late night playlists by fit, one song at a time.",
      "Give blogs the record's story: relationships and growth are the genre's native angles.",
      "Book intimate rooms and content sessions that produce reusable live clips.",
    ],
    mistakes: [
      "Overprocessing the vocal in pitch recordings until the voice disappears.",
      "Chasing only big editorial playlists and ignoring slow burn independent ones.",
      "Pitching uptempo press angles for a record built for late night listening.",
    ],
    faq: [
      { q: "What proves an R&B artist to bookers fastest?", a: "Live vocal footage in a real room. One convincing stripped performance answers the only question that matters: can they sing it live." },
      { q: "Which playlists should independent R&B artists target?", a: "Independent mood, slow jam, and late night playlists where fit is exact. Their saves and repeat listens compound longer than a brief big placement." },
    ],
  },
];

const CITY_COURSE = { label: "How to Promote Your Own Shows", slug: "how-to-promote-your-own-shows" };
const CITY_SKILL = { label: "Find venues and promoters by city", href: "/services/venue-finder" };

export const CITY_HUBS: DirectoryHub[] = [
  {
    slug: "nashville",
    name: "Nashville",
    kind: "city",
    countLabel: null,
    directoryHref: "/directory",
    course: CITY_COURSE,
    skill: CITY_SKILL,
    answer:
      "Nashville contacts in the Artispreneur directory connect independent artists to the songwriting and publishing capital of country and Americana. The working doors are songwriter rounds, listening rooms, and publisher and co-write networks. Arrive with songs, play rounds, and build co-write relationships before pitching anyone a finished record.",
    whatTheyDo:
      "Nashville runs on the song. Publishers, PRO offices, writers, and listening room bookers form one dense network where a strong song in a round can change a career faster than a year of cold email. The city rewards writers who show up repeatedly, co-write generously, and respect the room's listening culture.",
    pitchSteps: [
      "Book songwriter rounds first; they are the city's open door and audition at once.",
      "Bring co-write availability, not just finished songs, when meeting writers and publishers.",
      "Pitch listening rooms with a quiet room video, not a full band clip.",
      "Follow up with new songs. In Nashville, the next song is the follow up.",
    ],
    mistakes: [
      "Treating Nashville as a tourist stop instead of a working writers' town.",
      "Pitching publishers before any local writer will vouch for you.",
      "Playing loud rooms with an acoustic act built for listening rooms.",
    ],
    faq: [
      { q: "Where do new Nashville artists start?", a: "Songwriter rounds and open co-write calendars. They are cheap, constant, and where the city's working relationships actually form." },
      { q: "Do I need a publisher to work in Nashville?", a: "No. You need songs, rounds, and co-writes. Publisher interest follows a catalog and a reputation, in that order." },
    ],
  },
  {
    slug: "los-angeles",
    name: "Los Angeles",
    kind: "city",
    countLabel: null,
    directoryHref: "/directory",
    course: { label: "How to License Your Music", slug: "how-to-license-your-music" },
    skill: { label: "Get your music placed in film and TV", href: "/services/sync-guide" },
    answer:
      "Los Angeles contacts in the Artispreneur directory connect artists to the sync, session, and media center of the music business. Music supervisors, session players, studios, and content teams all work here. Pitch sync ready masters with clean metadata and instrumentals, and build session relationships that keep you called back.",
    whatTheyDo:
      "Los Angeles concentrates sync licensing, studio sessions, and artist services. Supervisors need licensable music fast and legally clean; studios and producers need reliable collaborators on short notice. The city's opportunity is real but relationship gated: the second call matters more than the first pitch.",
    pitchSteps: [
      "Make every pitch sync ready: master, instrumental, clean metadata, and splits documented.",
      "Build a session reel so studios and producers can hear range in one link.",
      "Take meetings in person when you can; LA business still runs on rooms.",
      "Deliver early and easy. Reliability is the reputation that gets shared.",
    ],
    mistakes: [
      "Pitching songs with uncleared samples or undocumented splits to supervisors.",
      "Sending masters without instrumentals or stems available.",
      "Treating one trip as a campaign instead of the start of a relationship.",
    ],
    faq: [
      { q: "What does sync ready mean in practice?", a: "You own or control the master and publishing, splits are documented, samples are cleared, and you can deliver an instrumental fast. Supervisors cannot use music that fails any of those." },
      { q: "How do artists get session work in LA?", a: "A tight reel, fast turnaround, and word of mouth from the first engineers and producers who hire you. The network is small and remembers." },
    ],
  },
  {
    slug: "new-york",
    name: "New York",
    kind: "city",
    countLabel: null,
    directoryHref: "/directory",
    course: { label: "How to Network in the Music Industry", slug: "how-to-network-in-the-music-industry" },
    skill: CITY_SKILL,
    answer:
      "New York contacts in the Artispreneur directory connect artists to the media and showcase capital of the industry. National press, labels, and bookers all sit here, and rooms fill through reputation and draw. Pitch New York with proof from other markets and a date worth a writer's night out.",
    whatTheyDo:
      "New York concentrates national media, label offices, and a dense map of rooms across five boroughs. Writers here set national narratives, and bookers can choose from every touring act on earth. That competition is the filter: New York says yes to artists arriving with momentum, a story, and an audience that shows up.",
    pitchSteps: [
      "Build proof in regional markets first, then pitch New York as the headline date.",
      "Give press a reason to leave the office: a special bill, a hometown angle, a one night only set.",
      "Cluster dates across boroughs and nearby cities to make the trip pay.",
      "Send bookers draw numbers from comparable rooms, not follower counts.",
    ],
    mistakes: [
      "Pitching New York first, before any market has proven the show.",
      "Playing to an empty room once and expecting a second invitation.",
      "Ignoring showcase and support bills, the normal entry path.",
    ],
    faq: [
      { q: "When is an artist ready to pitch New York rooms?", a: "When regional rooms rebook you and your draw numbers travel. New York bookers trust proof from other stages more than any bio." },
      { q: "Which New York press should independents target?", a: "Genre blogs, listings editors, and critics who cover your format, plus national writers once a story exists. The city's density means the right niche outlet beats a general blast." },
    ],
  },
  {
    slug: "chicago",
    name: "Chicago",
    kind: "city",
    countLabel: null,
    directoryHref: "/directory",
    course: CITY_COURSE,
    skill: CITY_SKILL,
    answer:
      "Chicago contacts in the Artispreneur directory connect artists to a deep independent scene built on house, blues, jazz, hip-hop, and indie rock. Chicago rooms reward working artists: steady local bills, neighborhood venues, and a press scene that covers its own. Build a Chicago base by playing well and often.",
    whatTheyDo:
      "Chicago's music infrastructure is famously self sufficient: independent venues, local labels, community radio, and neighborhood scenes that sustain artists without coastal gatekeepers. Bookers and writers here track who actually shows up for the local scene, and loyalty is remembered across rooms and years.",
    pitchSteps: [
      "Start on local bills with artists a step ahead of you in the same scene.",
      "Pitch neighborhood rooms with a realistic draw and a full bill proposal.",
      "Send local press your Chicago dates with the local angle stated plainly.",
      "Show up for the scene between your own shows; Chicago notices.",
    ],
    mistakes: [
      "Treating Chicago as a flyover date with no local relationships.",
      "Pitching only the biggest rooms while ignoring the neighborhood circuit.",
      "Skipping local press, which covers Chicago artists seriously and early.",
    ],
    faq: [
      { q: "How do Chicago venues book new local artists?", a: "Through local bills and scene reputation. Open for the right acts, draw honestly, and the rooms graduate you." },
      { q: "Does Chicago have real music press for independents?", a: "Yes, local papers, blogs, and radio cover Chicago artists as hometown stories. That coverage is a genuine asset in later national pitches." },
    ],
  },
  {
    slug: "atlanta",
    name: "Atlanta",
    kind: "city",
    countLabel: null,
    directoryHref: "/directory",
    course: { label: "How to Create a Music Catalogue", slug: "how-to-create-a-music-catalogue" },
    skill: CITY_SKILL,
    answer:
      "Atlanta contacts in the Artispreneur directory connect artists to the studio and label engine of hip-hop and R&B. Studios, producers, engineers, and independent labels drive this city, and records break from rooms and relationships. Pitch Atlanta with studio ready music and a catalog mindset, not one single.",
    whatTheyDo:
      "Atlanta's infrastructure centers on studios and producers: sessions are auditions, engineers are connectors, and independent labels grow out of studio ecosystems. Artists who work here consistently, collaborate openly, and keep their catalog and paperwork clean become part of the machine that breaks records.",
    pitchSteps: [
      "Book sessions with engineers and producers one level up, and arrive prepared.",
      "Keep splits and credits documented from the first session, every time.",
      "Pitch local blogs and radio with the Atlanta collaborator angle.",
      "Build a catalog: consistent releases give the city's network something to sell.",
    ],
    mistakes: [
      "Recording in Atlanta once and calling it a campaign.",
      "Leaving sessions without splits documented, the costliest habit in the city.",
      "Pitching finished music while ignoring the producer relationships that make it.",
    ],
    faq: [
      { q: "Why do splits matter so much in Atlanta?", a: "Because collaboration is constant. Undocumented splits stall releases, placements, and payments, and they end relationships that took months to build." },
      { q: "How do independent labels in Atlanta find artists?", a: "Through studios and producers. The artists who are prepared, consistent, and easy to work with in sessions get recommended." },
    ],
  },
  {
    slug: "austin",
    name: "Austin",
    kind: "city",
    countLabel: null,
    directoryHref: "/directory",
    course: CITY_COURSE,
    skill: CITY_SKILL,
    answer:
      "Austin contacts in the Artispreneur directory connect artists to a live music economy of venues, festivals, and local press. Austin books more live music per week than almost anywhere, and the path in is simple to say and hard to fake: play constantly, draw locally, and let the rooms and writers find you working.",
    whatTheyDo:
      "Austin's economy runs on live performance: clubs, listening rooms, patios, and festivals that need reliable artists every night of the week. Local radio and press cover the scene as a civic beat. For a working musician, Austin offers something rare, enough stages to get genuinely good in public.",
    pitchSteps: [
      "Take weeknight and residency slots; Austin careers are built on frequency.",
      "Pitch venues with a full night plan: sets, breaks, and a draw estimate.",
      "Send local press a monthly update only when dates or releases are real.",
      "Use festival season to meet bookers from other markets face to face.",
    ],
    mistakes: [
      "Visiting only for festival week and never building a local base.",
      "Turning down small rooms that feed the bigger ones.",
      "Pitching national press before Austin's own writers know your name.",
    ],
    faq: [
      { q: "What is the fastest way into Austin venues?", a: "Residencies and weeknight slots. Rooms need dependable artists constantly, and reliability converts into weekend dates." },
      { q: "Does Austin press cover new local artists?", a: "Yes. Local music coverage is a standing beat, and a working local artist with real dates is exactly the story it exists to tell." },
    ],
  },
];

export const ALL_DIRECTORY_HUBS: DirectoryHub[] = [
  ...CATEGORY_HUBS,
  ...GENRE_HUBS,
  ...CITY_HUBS,
];

export function getDirectoryHub(
  kind: DirectoryHub["kind"],
  slug: string,
): DirectoryHub | undefined {
  return ALL_DIRECTORY_HUBS.find((h) => h.kind === kind && h.slug === slug);
}

export function hubPath(hub: DirectoryHub): string {
  return `/directory/${hub.kind}/${hub.slug}`;
}

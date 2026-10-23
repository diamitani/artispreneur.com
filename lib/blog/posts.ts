/**
 * Blog content source (WS8C). Typed, in-repo, original content only.
 * Each post targets one search intent and links down to exactly one money
 * surface, across to one directory hub, and up to the blog index.
 * Sources for each post are recorded in .sprint/WS8-report.md.
 */

export type BlogBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "ul"; items: string[] };

export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  category: string;
  /** ISO date, America/Chicago editorial date. */
  date: string;
  /** 40 to 60 word direct answer block (AEO layer). */
  answer: string;
  blocks: BlogBlock[];
  faq: { q: string; a: string }[];
  moneySurface: { label: string; href: string; blurb: string };
  courseSlug: string;
  directoryHub: string;
  directoryHubLabel: string;
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "how-to-pitch-music-blogs-and-playlists",
    title: "How to Pitch Music Blogs and Playlists Without Getting Ignored",
    description:
      "The working system for pitching blogs and playlist curators: find the right outlets for your genre, prepare the submission, pitch with lead time, and follow up like a professional.",
    category: "Promotion",
    date: "2026-10-23",
    answer:
      "Pitch one song to outlets that already cover your genre, two to three weeks before release, with a private streaming link, a short bio, photos, and one clear angle such as a premiere. Follow up once. Curators and writers ignore blasts because fit and timing are wrong, not because the music is.",
    blocks: [
      {
        type: "p",
        text: "Most pitch advice fails because it starts with the email. The email is step four. The artists who get covered run a sequence: find the right outlets, prepare the assets, pitch with lead time and an angle, then follow up once like someone the writer would happily hear from again. This guide is that sequence, drawn from the Artispreneur Academy course on submitting music to blogs and playlists.",
      },
      { type: "h2", text: "Step 1: Build a target list that fits your genre" },
      {
        type: "p",
        text: "Blogs and playlists help your music reach new audiences, add credibility you can quote, and drive streams that compound. But only when the fit is real. Start with outlets that covered artists who sound like you in the last few months. A blog that reviewed three records in your lane is a warm target. A giant outlet with no independent coverage is a fantasy target, and fantasy targets eat the hours your real campaign needs.",
      },
      {
        type: "ul",
        items: [
          "List 20 to 30 blogs and playlists that covered comparable artists recently.",
          "Note the exact writer, section, or playlist your song fits, not just the outlet name.",
          "Check submission rules before anything else. Some outlets only accept submissions through specific forms or platforms.",
          "Rank targets by fit first and size second. A small outlet that loves your genre beats a big one that tolerates it.",
        ],
      },
      { type: "h2", text: "Step 2: Prepare the submission before you write a word" },
      {
        type: "p",
        text: "Writers and curators decide fast, and missing assets read as amateur. Prepare a private streaming link (never an attachment or a download link), a short bio, high resolution photos, the release date, your genre and hometown, and links to your best previous coverage if you have any. Put it all behind one clean press page link so nothing requires a second email.",
      },
      { type: "h2", text: "Step 3: Pitch the angle, with lead time" },
      {
        type: "p",
        text: "Blogs run on stories and exclusives. The strongest independent pitch is a premiere: the first public play of the track or video, offered to one outlet. Beyond premieres, angles that work include a hometown story, an unusual collaboration, a notable producer, or a release tied to a real moment. Whatever the angle, send it two to three weeks before release. A pitch that lands after release day has already lost its premiere value and most of its news value.",
      },
      {
        type: "ul",
        items: [
          "Subject line with the essentials: genre, the offer, and the date. For example: Premiere offer, indie soul single, out Nov 14.",
          "First line names the fit: the piece of theirs you read or the playlist your song matches, specifically.",
          "One short paragraph on the song and the angle. No life story.",
          "The private link, the release date, and one line on what you will do to share the coverage.",
        ],
      },
      { type: "h2", text: "Step 4: Follow up once, then let it compound" },
      {
        type: "p",
        text: "One follow up, about a week later, with a single new fact if you have one: a show date, a new placement, a quote. More than one follow up converts a contact into a block. When coverage runs, share it everywhere, quote it in your bio and press kit, and thank the writer. The second pitch to an outlet that already covered you is the easiest placement of your career, which is why the relationship matters more than any single yes.",
      },
      {
        type: "p",
        text: "Playlists follow the same logic with one addition: never pay for placement. Paid placement on playlists that promise streams is the pattern behind artificial streaming enforcement, and it can get a record removed. The full walkthrough, with worked examples and checklists, is in the free Academy course linked below.",
      },
    ],
    faq: [
      {
        q: "How many blogs should I pitch for one release?",
        a: "Twenty to thirty well matched outlets is a working campaign for most independent releases. Fit and follow through beat raw volume every time.",
      },
      {
        q: "What if nobody replies to my pitches?",
        a: "Check fit and timing before you blame the music. Most silence comes from pitching the wrong outlets, pitching after release, or sending assets a writer cannot use quickly. Fix the sequence, then pitch the next release.",
      },
    ],
    moneySurface: {
      label: "Get the campaign built with you",
      href: "/services/campaign-architect",
      blurb:
        "The Campaign Architect service turns this sequence into a working plan for your release: targets, angles, timing, and the pitches themselves.",
    },
    courseSlug: "how-to-submit-music-to-blogs-playlists",
    directoryHub: "/directory/category/music-blogs",
    directoryHubLabel: "Music blog contacts and how to pitch them",
  },
  {
    slug: "what-is-a-split-sheet",
    title: "What Is a Split Sheet, and Why Every Song Needs One",
    description:
      "A split sheet documents who wrote a song and what share each writer owns. Here is what goes on one, when to sign it, and what happens to your royalties when you skip it.",
    category: "Publishing",
    date: "2026-10-23",
    answer:
      "A split sheet is a short written agreement, signed in the studio, that records who wrote a song and the percentage of the composition each writer owns. It is the document your PRO registration, publishing, and royalty payments all depend on. Without one, splits get disputed and money gets stuck.",
    blocks: [
      {
        type: "p",
        text: "Every song has two copyrights: the composition (the song itself) and the sound recording (the master). A split sheet covers the composition. It answers one question in writing, at the moment everyone still agrees: who wrote this, and what share does each person own?",
      },
      { type: "h2", text: "What goes on a split sheet" },
      {
        type: "ul",
        items: [
          "The song title and the date of the session.",
          "Each writer's full legal name and their percentage share. All shares must add up to 100 percent.",
          "Each writer's PRO affiliation (ASCAP, BMI, SESAC, or none yet) and, when available, their IPI or CAE number.",
          "Contact details for each writer, so administrators can actually reach them.",
          "Signatures. An unsigned split sheet is a suggestion, not an agreement.",
        ],
      },
      {
        type: "p",
        text: "Producer points and master ownership are related but separate questions. If a producer is taking a share of the composition, it belongs on the sheet. If the conversation is about the master or a fee, that belongs in a producer agreement. Keeping the two documents separate keeps both of them clean.",
      },
      { type: "h2", text: "When to sign it: in the session, not after the release" },
      {
        type: "p",
        text: "Split sheets work because memories are fresh and goodwill is high in the room. The same conversation six months later, after a song starts earning, becomes a negotiation between people who remember different sessions. Sign it before anyone leaves the studio, photograph it, and store a copy with the song's files so future you can find it in thirty seconds.",
      },
      { type: "h2", text: "What happens when you skip it" },
      {
        type: "p",
        text: "Without a split sheet, registering the song with a PRO becomes guesswork. If writers register different splits, the registrations conflict and payments can be held while the societies sort it out. If a cowriter cannot be reached or disagrees later, the song can sit unexploited: nobody wants to license, sync, or sign a song whose ownership is unclear. The sheet takes five minutes. The dispute takes years and lawyers.",
      },
      {
        type: "p",
        text: "Equal splits are common in collaborative rooms and perfectly valid when everyone agrees. Unequal splits are also fine when the contributions genuinely differ. What matters is not the formula, it is that the agreement exists, in writing, while everyone is still in the room and still friends.",
      },
    ],
    faq: [
      {
        q: "Do split sheets need a lawyer?",
        a: "A standard split sheet for a writing session does not usually need one. It is a factual record of an agreement, not a complex contract. Bigger deals, publishing agreements, and producer contracts are where a music lawyer earns their fee.",
      },
      {
        q: "What if a cowriter refuses to sign later?",
        a: "An unsigned or disputed split is exactly the problem the in-session habit prevents. If it happens, document your account and communications, register your own share accurately with your PRO, and get advice before releasing or licensing the song.",
      },
    ],
    moneySurface: {
      label: "Create your split sheet agreement",
      href: "/app/shop",
      blurb:
        "The Split Sheet Agreement skill in the Artist Shop drafts a clean, complete split sheet from your session details, ready for everyone to sign.",
    },
    courseSlug: "how-to-add-songs-to-your-pro",
    directoryHub: "/directory/category/press",
    directoryHubLabel: "Press contacts for the release the split sheet protects",
  },
  {
    slug: "state-of-independence-what-we-are-tracking",
    title: "The State of Independence: What We Are Tracking, and Why It Matters",
    description:
      "Artispreneur's quarterly report on independent artists is being built on four research pillars and a survey of up to 10,000 artists. Here is what the research tracks and how to be part of it.",
    category: "Research",
    date: "2026-10-23",
    answer:
      "The State of Independence is Artispreneur's quarterly report on independent artists in the music industry. It tracks recorded music revenue and independent share, streaming platform stats and payouts, music advertising economics, and how artist income is actually distributed. A survey of up to 10,000 artists will anchor the next edition.",
    blocks: [
      {
        type: "p",
        text: "Independent artists are a large and growing part of the music economy, but most published industry data describes the whole market or the major label system. The State of Independence exists to measure the independent part on its own terms, quarterly, with sources cited for every figure. The audience is the people who run this economy: business managers, label executives, industry executives, and artists deciding where to put their next dollar and hour.",
      },
      { type: "h2", text: "The four research pillars" },
      {
        type: "ul",
        items: [
          "Recorded music revenue and independent share: global and US revenue, and how much of it is earned outside the major label system.",
          "Streaming platforms and payouts: artist counts, upload volume, and what platforms actually pay at different tiers, using published sources such as Spotify's Loud and Clear reporting.",
          "Music advertising economics: what it costs to reach listeners, including 2025 ad spend, CPMs, and the marketing tools independent artists actually use.",
          "Artist income distribution: how many artists earn above real income thresholds, and how that income splits across streaming, live, sync, and direct sales.",
        ],
      },
      {
        type: "p",
        text: "Desk research is the first phase, and the ground rule is strict: every figure carries a source, a date, and a link, and reported data is never blurred into estimates. Where a number is an estimate, the report will say so and show the working.",
      },
      { type: "h2", text: "The survey: 10,000 artists, first person data" },
      {
        type: "p",
        text: "Published data cannot answer the questions artists ask most: what a working independent career actually earns, spends, and struggles with at each level. So the report's second phase is primary research, a survey of up to 10,000 independent artists. Artists who complete the survey receive a free Artispreneur profile. The results will be published in the quarterly report and wired back into the Artispreneur knowledge base, so the answers improve the tools artists here use every day.",
      },
      {
        type: "p",
        text: "If you manage, represent, or work with independent artists, the most useful thing you can do is make sure your artists are counted. Careers at every level belong in the data, from first release to full time. Watch the Artispreneur Brief for the survey window and the quarterly findings as they publish.",
      },
    ],
    faq: [
      {
        q: "Who is The State of Independence for?",
        a: "Business managers, label and industry executives, and independent artists who want cited, current data on the independent music economy rather than headline numbers about the whole market.",
      },
      {
        q: "How can an artist take part in the research?",
        a: "Complete the artist survey when the window opens. Survey completions receive a free Artispreneur profile, and the findings are published in the quarterly report and summarized in the Artispreneur Brief newsletter.",
      },
    ],
    moneySurface: {
      label: "Run your free royalty check",
      href: "/royalty-check",
      blurb:
        "While the industry data comes together, check your own numbers: the free Royalty Check looks for registrations and royalties your music may already be owed.",
    },
    courseSlug: "how-to-create-a-music-catalogue",
    directoryHub: "/directory/category/magazines",
    directoryHubLabel: "Magazines that cover the independent music economy",
  },
  {
    slug: "how-to-register-with-a-pro",
    title: "How to Register With a PRO So Your Royalties Can Find You",
    description:
      "Performance royalties are only paid on registered works to registered writers. Here is the order of operations: join a PRO, register every song with correct splits, and keep the catalog current.",
    category: "Publishing",
    date: "2026-10-23",
    answer:
      "To collect performance royalties, join a performing rights organization such as ASCAP, BMI, or SESAC, then register every song you wrote with its writers and splits documented. Royalties are paid against those registrations, so an unregistered song earns money that has nowhere to go. Registration is a one time setup per song.",
    blocks: [
      {
        type: "p",
        text: "Every time your song is played on radio, television, a streaming service's performance side, or live in a licensed venue, it generates a performance royalty. Your performing rights organization (PRO) collects that money and pays the writers and publishers. But a PRO can only pay against what it can match: a registered writer, a registered work, and splits that agree with everyone else's registration.",
      },
      { type: "h2", text: "Step 1: Join one PRO as a writer" },
      {
        type: "p",
        text: "A songwriter can belong to only one PRO at a time. In the United States the main options are ASCAP and BMI, which are open to join, and SESAC, which is invitation based. Choose one, complete the writer application with your legal name and tax details, and keep your membership details current whenever your address or banking changes. If you also publish your own songs, set up your publishing entity with the same PRO so the publisher's share has a home too.",
      },
      { type: "h2", text: "Step 2: Register every work, with the splits from the session" },
      {
        type: "ul",
        items: [
          "Register the song title exactly as it will be released, including alternate titles if you have them.",
          "List every writer with their PRO and share. Shares must total 100 percent.",
          "Use the split sheet signed in the session as the source. Never register splits from memory.",
          "Register before or at release, not months later when a placement reminds you.",
        ],
      },
      {
        type: "p",
        text: "The Academy course linked below walks the registration screens step by step, and the companion course on adding songs to your PRO covers catalogs with existing releases, which is where most independent artists discover their older songs were never registered at all.",
      },
      { type: "h2", text: "Step 3: Treat your catalog like a ledger" },
      {
        type: "p",
        text: "Registration is not a one time event, it is a habit: every new song, registered at release, with splits that match the split sheet and every cowriter's own registration. Once a quarter, compare your PRO catalog against your released catalog and fix the gaps. That quarterly check is the core of a royalty health check, and it is the difference between royalties that find you and money sitting unclaimed under a name nobody matched.",
      },
    ],
    faq: [
      {
        q: "Can I be in ASCAP and BMI at the same time?",
        a: "As a writer, no. Songwriters affiliate with one PRO at a time. Your songs can still be co-written with writers in other PROs; each society pays its own writers their shares.",
      },
      {
        q: "What about mechanical and streaming royalties?",
        a: "PROs handle performance royalties. Other royalty types flow through other channels, including your distributor and, for interactive streaming mechanicals in the US, the Mechanical Licensing Collective. A complete setup registers you in each place your music earns.",
      },
    ],
    moneySurface: {
      label: "Check your royalty setup free",
      href: "/royalty-check",
      blurb:
        "The free Royalty Check reviews your registrations and flags the gaps where royalties are most likely stuck, before you register another song.",
    },
    courseSlug: "how-to-register-with-a-p-r-o",
    directoryHub: "/directory/genre/country",
    directoryHubLabel: "Country contacts, a genre where PRO craft is the business",
  },
];

export function getBlogPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}

export function getBlogCategories(): string[] {
  return Array.from(new Set(BLOG_POSTS.map((p) => p.category))).sort();
}

export function categorySlug(category: string): string {
  return category.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export function getPostsByCategory(category: string): BlogPost[] {
  return BLOG_POSTS.filter((p) => p.category === category);
}

export function relatedPosts(post: BlogPost, count = 3): BlogPost[] {
  const same = BLOG_POSTS.filter(
    (p) => p.slug !== post.slug && p.category === post.category,
  );
  const rest = BLOG_POSTS.filter(
    (p) => p.slug !== post.slug && p.category !== post.category,
  );
  return [...same, ...rest].slice(0, count);
}

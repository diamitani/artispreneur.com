/**
 * Artispreneur Academy curriculum — the interactive course layer.
 *
 * Each of the 17 courses gets 3 guided sections:
 *   1. "watch"  — the YouTube lesson + key takeaways + recall quiz
 *   2. "master" — concept deep-dive + comprehension quiz
 *   3. "apply"  — action checklist + scenario quiz
 *
 * Quiz answers live ONLY in this server-side module. The public curriculum
 * API strips `answer`/`explanation` before sending questions to the client;
 * scoring happens in POST /api/academy/quiz.
 */

export interface QuizQuestion {
  q: string;
  options: [string, string, string, string];
  answer: number; // index into options
  explanation: string;
}

export interface CourseSection {
  id: string;
  title: string;
  kind: "video" | "lesson" | "action";
  eyebrow: string;
  body: string; // markdown
  takeaways: string[];
  quiz: QuizQuestion[];
}

export interface CourseCurriculum {
  slug: string;
  sections: [CourseSection, CourseSection, CourseSection];
}

export const ACADEMY_CURRICULUM: CourseCurriculum[] = [
  // ---------------------------------------------------------------- 1. Brand
  {
    slug: "how-to-brand-yourself-as-an-artist",
    sections: [
      {
        id: "watch",
        title: "Watch the Lesson",
        kind: "video",
        eyebrow: "Section 1 of 3",
        body: `Your brand is the promise you make to every listener before they press play. It's not just a logo — it's your sound, your story, your visuals, and the feeling people get from everything you put out.\n\nWatch the full lesson, then lock in the takeaways below. The quiz checks that you caught the big ideas, not the small details.`,
        takeaways: [
          "A brand is a promise: define what fans can expect from you every time.",
          "Consistency across platforms builds recognition faster than talent alone.",
          "Your story is your edge — nobody else has lived your life.",
          "Pick 3 brand words and filter every post, photo, and release through them.",
        ],
        quiz: [
          {
            q: "What is an artist brand, at its core?",
            options: [
              "A logo and a color scheme",
              "The promise you make to listeners about what to expect from you",
              "Your follower count on social media",
              "The genre label streaming platforms assign you",
            ],
            answer: 1,
            explanation:
              "Logos and colors are expressions of the brand, not the brand itself. The brand is the promise — the consistent experience fans get from your music, visuals, and story.",
          },
          {
            q: "Why does consistency matter more than any single post?",
            options: [
              "Algorithms only reward daily posting",
              "Fans decide in 3 seconds and never change their minds",
              "Repeated, consistent signals are what build recognition and trust",
              "Consistency lets you skip making good music",
            ],
            answer: 2,
            explanation:
              "Recognition is built through repetition. When your sound, visuals, and message stay consistent, each touchpoint compounds instead of starting from zero.",
          },
          {
            q: "What's the fastest way to make your brand unmistakable?",
            options: [
              "Copy whatever the biggest artist in your genre is doing",
              "Post as often as possible about everything",
              "Define 3 brand words and filter every release and post through them",
              "Hire a PR firm before releasing anything",
            ],
            answer: 2,
            explanation:
              "Three brand words act as a decision filter. If a photo, caption, or collab doesn't fit your words, it doesn't go out. That's how a recognizable identity forms.",
          },
        ],
      },
      {
        id: "master",
        title: "Know It Cold",
        kind: "lesson",
        eyebrow: "Section 2 of 3",
        body: `## The four brand pillars\n\n**1. Sound** — Your sonic fingerprint. The production choices, vocal delivery, and songwriting perspective that make someone know it's you in five seconds.\n\n**2. Story** — Where you come from and what you stand for. This is the emotional entry point for fans; people connect with journeys, not resumes.\n\n**3. Image** — Visuals: photos, artwork, videos, stage presence. Should feel like the music sounds.\n\n**4. Values** — What you won't compromise on. Values turn casual listeners into loyal fans because they signal belonging.\n\n## Positioning\n\nYou can't be for everyone. Positioning means choosing the lane: who is this for, and why you instead of the thousands of alternatives? A sharp position beats a broad one every time.\n\n## Common mistakes\n\n- **Mystery branding**: being so vague no one knows what you do.\n- **Chameleon branding**: changing your look and sound every month.\n- **Borrowed branding**: copying a bigger artist so closely you become a tribute act.`,
        takeaways: [
          "The four pillars: sound, story, image, values.",
          "Positioning = choosing who you're for and why you.",
          "Avoid mystery branding, chameleon branding, and borrowed branding.",
        ],
        quiz: [
          {
            q: "Which of the four brand pillars is the emotional entry point for fans?",
            options: ["Sound", "Story", "Image", "Values"],
            answer: 1,
            explanation:
              "Story is the emotional entry point — people connect with journeys. Sound is the fingerprint, image is the visual match, values create belonging.",
          },
          {
            q: "An artist changes their visual style and genre every few months. What mistake is this?",
            options: [
              "Mystery branding",
              "Chameleon branding",
              "Borrowed branding",
              "Positioning",
            ],
            answer: 1,
            explanation:
              "Chameleon branding — constant change prevents recognition from compounding. Fans can't attach to an identity that keeps resetting.",
          },
          {
            q: "Why does sharp positioning beat trying to appeal to everyone?",
            options: [
              "Algorithms punish broad content",
              "A clear lane makes you the obvious choice for a specific audience",
              "Broad artists never get signed",
              "It's cheaper to market narrowly",
            ],
            answer: 1,
            explanation:
              "When you're clearly for someone specific, that audience chooses you over thousands of generic alternatives. Broad positioning makes you forgettable.",
          },
        ],
      },
      {
        id: "apply",
        title: "Do It Now",
        kind: "action",
        eyebrow: "Section 3 of 3",
        body: `Time to build. Work this checklist in order — don't skip ahead.\n\n- [ ] Write your 3 brand words (e.g. "raw, triumphant, late-night")\n- [ ] Write a 2-sentence artist story: where you're from, what you stand for\n- [ ] Audit your profiles: same photo style, same bio core, same link everywhere\n- [ ] Pick 2 content pillars (e.g. studio process + city life) and plan 6 posts\n- [ ] Update your bio on every platform to match your story in your own words\n- [ ] Ask 3 honest friends: "what 3 words describe my music?" Compare with yours\n\nWhen the checklist is done, take the scenario quiz to prove you can apply it.`,
        takeaways: [
          "3 brand words → 2-sentence story → profile audit → content pillars.",
          "Outsider feedback reveals the gap between intended and perceived brand.",
          "Finish the checklist before the quiz — the scenarios assume you've done it.",
        ],
        quiz: [
          {
            q: "Your 3 brand words are 'gritty, hopeful, street-poet.' A brand offers you a polished luxury-watch sponsorship. What do you do?",
            options: [
              "Take it — money is money",
              "Decline or renegotiate, because it clashes with your brand words",
              "Take it but don't post about it",
              "Change your brand words to 'luxury'",
            ],
            answer: 1,
            explanation:
              "Brand words are a decision filter. A luxury-watch deal clashes with 'gritty, street-poet' and would confuse your audience. Pass or reshape the deal to fit.",
          },
          {
            q: "Three friends describe your music as 'smooth, romantic, late-night' but your brand words are 'aggressive, hype, mosh-pit.' What's the move?",
            options: [
              "Ignore them — branding is about intent, not perception",
              "Argue with them until they agree",
              "Treat the gap as data: either adjust the brand or adjust the output to match",
              "Delete your music and start over",
            ],
            answer: 2,
            explanation:
              "Perception gaps are data, not insults. Either your brand words are aspirational (then change the music to match) or they're wrong (then change the words).",
          },
          {
            q: "You have 30 minutes to strengthen your brand today. What's the highest-leverage move?",
            options: [
              "Post a random selfie with 20 hashtags",
              "Align your bio, profile photo, and pinned post across platforms",
              "Buy followers to look established",
              "Announce a rebrand with a countdown",
            ],
            answer: 1,
            explanation:
              "Consistency compounds. Aligned bios, photos, and pinned posts make every future touchpoint reinforce the same identity — that's the highest-leverage 30 minutes.",
          },
        ],
      },
    ],
  },
  // ------------------------------------------------- 2. Collaborative playlist
  {
    slug: "how-to-add-music-to-collaborative-playlist",
    sections: [
      {
        id: "watch",
        title: "Watch the Lesson",
        kind: "video",
        eyebrow: "Section 1 of 3",
        body: `Collaborative playlists are one of the most underused networking tools in music. On Spotify, a collaborative playlist lets multiple people add tracks — which means your song can ride along with other artists' audiences.\n\nWatch the lesson to see exactly where the buttons are, then lock the strategy takeaways.`,
        takeaways: [
          "Collaborative playlists let multiple curators add songs — shared audiences.",
          "Getting added beats owning: one placement can out-stream your own posts.",
          "Reciprocity wins — add others' songs before asking for adds.",
          "Keep your own collab playlist active so curators see you're serious.",
        ],
        quiz: [
          {
            q: "What makes a collaborative playlist different from a regular playlist?",
            options: [
              "It can only hold 10 songs",
              "Multiple people can add tracks to it",
              "It auto-shuffles every day",
              "Only verified artists can create one",
            ],
            answer: 1,
            explanation:
              "Collaborative playlists allow multiple contributors to add songs, which is exactly what makes them a networking tool — shared curation, shared audiences.",
          },
          {
            q: "What's the smartest first move before asking a curator to add your song?",
            options: [
              "DM them 'check out my track' with a link",
              "Add their songs to your playlists and engage genuinely first",
              "Offer to pay for the placement",
              "Tag them in 10 stories",
            ],
            answer: 1,
            explanation:
              "Reciprocity wins. Adding their music and engaging first turns a cold ask into a warm relationship — and it's how the playlist economy actually works.",
          },
          {
            q: "Why should you keep your own collaborative playlist active?",
            options: [
              "Spotify requires it for verification",
              "It signals to other curators that you understand curation",
              "It doubles your monthly listeners automatically",
              "It's the only way to get playlist followers",
            ],
            answer: 1,
            explanation:
              "An active playlist proves you're a curator, not just a asker. Other curators take you seriously when they see you putting in the same work.",
          },
        ],
      },
      {
        id: "master",
        title: "Know It Cold",
        kind: "lesson",
        eyebrow: "Section 2 of 3",
        body: `## Playlists as infrastructure\n\nThink of playlists as infrastructure, not lottery tickets. Editorial playlists are the lottery. Independent and collaborative playlists are infrastructure you can build and trade in.\n\n## The curator economy\n\nCurators need fresh music constantly to keep followers. You need ears. That's a trade, not a favor — approach it like one. Bring value: a great song that fits their vibe, on time, with no drama.\n\n## Fit beats quality\n\nA masterpiece in the wrong playlist gets skipped, and skips kill algorithmic signals. A good song in the right playlist gets saved, and saves trigger Discover Weekly and Release Radar.\n\n## The pitch\n\nKeep it short: who you are in one line, why the song fits their playlist in one line, link. No life story. Curators skim.`,
        takeaways: [
          "Treat indie playlists as infrastructure you build, not lottery tickets.",
          "Curation is a trade: fresh music for ears. Bring value.",
          "Fit beats quality — wrong playlist = skips = dead algorithmic signals.",
          "Pitch short: one line who, one line why-fit, link.",
        ],
        quiz: [
          {
            q: "Your song gets added to a big playlist but doesn't fit the vibe. What happens?",
            options: [
              "Nothing — streams are streams",
              "Listeners skip, skips hurt algorithmic signals like Discover Weekly",
              "Spotify removes the song automatically",
              "The playlist owner gets banned",
            ],
            answer: 1,
            explanation:
              "Fit beats quality. Skips tell the algorithm listeners didn't want the song, which suppresses algorithmic playlisting — worse than no placement at all.",
          },
          {
            q: "What's the right mindset for approaching curators?",
            options: [
              "Begging for a favor",
              "A trade — you bring fresh music that fits, they bring ears",
              "Paying whatever they ask",
              "Spamming until someone says yes",
            ],
            answer: 1,
            explanation:
              "Curators constantly need fresh music. You're solving their problem, not just asking for help. Lead with fit and professionalism.",
          },
          {
            q: "A curator pitch should be…",
            options: [
              "Your full biography plus lyrics",
              "One line who you are, one line why the song fits, link",
              "A voice note at least 5 minutes long",
              "Sent 10 times to make sure they saw it",
            ],
            answer: 1,
            explanation:
              "Curators skim. Short pitches respect their time and get read; long ones get deleted. Fit + link is all they need to decide.",
          },
        ],
      },
      {
        id: "apply",
        title: "Do It Now",
        kind: "action",
        eyebrow: "Section 3 of 3",
        body: `Build your playlist infrastructure this week.\n\n- [ ] Create (or revive) your own collaborative playlist with a clear theme\n- [ ] Add 20 songs that fit — half from artists you want relationships with\n- [ ] Share it: pin it, post it, put it in your bio link\n- [ ] List 10 curators/playlists that fit your best song\n- [ ] Engage with 3 of them (add their songs, comment, share) before pitching\n- [ ] Send 5 short pitches: who you are, why you fit, link\n- [ ] Track replies and placements in a simple sheet — follow up once, politely\n\nThen prove it with the scenario quiz.`,
        takeaways: [
          "Own a themed collab playlist before you pitch anyone.",
          "Engage with 3 curators before sending 5 short pitches.",
          "Track everything — follow up once, politely.",
        ],
        quiz: [
          {
            q: "A curator with a perfect-fit playlist ignores your first pitch. What's the pro move?",
            options: [
              "Send the same pitch daily until they respond",
              "One polite follow-up after a week, then move on",
              "Publicly call them out for ignoring indie artists",
              "Offer them money in the follow-up",
            ],
            answer: 1,
            explanation:
              "One polite follow-up shows professionalism; more than that burns the bridge. Curators remember who was easy to work with.",
          },
          {
            q: "You have one new single and two playlist options: a 50k-follower playlist where your song sort of fits, or a 2k-follower playlist where it's a perfect fit. Which first?",
            options: [
              "The 50k one — bigger is always better",
              "The 2k perfect-fit one — saves and low skips build algorithmic momentum",
              "Neither — wait for editorial",
              "Both at the same time no matter what",
            ],
            answer: 1,
            explanation:
              "Perfect fit drives saves and low skip rates, which feed the algorithm. A big mismatched playlist gives hollow streams and bad signals.",
          },
          {
            q: "What's the highest-value weekly habit for playlist growth?",
            options: [
              "Checking your stream count hourly",
              "Keeping your own collab playlist fresh and engaging with curators",
              "Releasing a new song every week",
              "Buying playlist placements",
            ],
            answer: 1,
            explanation:
              "Infrastructure compounds. A fresh playlist plus real curator relationships generates placements month after month; stream-count anxiety generates nothing.",
          },
        ],
      },
    ],
  },
  // ------------------------------------------------------- 3. PRO song registration
  {
    slug: "how-to-add-songs-to-your-pro",
    sections: [
      {
        id: "watch",
        title: "Watch the Lesson",
        kind: "video",
        eyebrow: "Section 1 of 3",
        body: `Your PRO (Performing Rights Organization) collects performance royalties when your music is played — radio, TV, venues, streaming. But they can only pay you for songs they know about. Registering your works is how you claim your money.\n\nWatch the lesson for the click-by-click, then lock the takeaways.`,
        takeaways: [
          "PROs collect performance royalties — radio, TV, venues, streaming.",
          "Unregistered songs = uncollected money. The PRO can't pay what it can't see.",
          "Register every song: title, writers, splits, publisher info.",
          "Registration is free and takes minutes per song — no excuse to skip it.",
        ],
        quiz: [
          {
            q: "What does a PRO actually do for you?",
            options: [
              "Distributes your music to Spotify",
              "Collects performance royalties when your music is played publicly",
              "Files your copyrights with the government",
              "Books your live shows",
            ],
            answer: 1,
            explanation:
              "PROs (ASCAP, BMI, SESAC) track and collect performance royalties — radio, TV, venues, streaming services — and pay them to writers and publishers.",
          },
          {
            q: "What happens to royalties for songs you never register with your PRO?",
            options: [
              "They're held for you for 10 years",
              "They go uncollected — the PRO can't match plays to an unknown work",
              "They're split among other members",
              "They're automatically registered by your distributor",
            ],
            answer: 1,
            explanation:
              "No registration, no match, no payment. Distributors handle recordings; PRO registration of the underlying song is your job.",
          },
          {
            q: "Which details do you need to register a song with your PRO?",
            options: [
              "Just the song title",
              "Title, writers, writer splits, and publisher info",
              "Your social security number and a photo",
              "The distributor's approval",
            ],
            answer: 1,
            explanation:
              "Accurate splits and writer/publisher info are what let the PRO pay the right people. Wrong splits = wrong payments or held royalties.",
          },
        ],
      },
      {
        id: "master",
        title: "Know It Cold",
        kind: "lesson",
        eyebrow: "Section 2 of 3",
        body: `## The two copyrights\n\nEvery song has two copyrights: the **composition** (melody + lyrics) and the **sound recording** (the master). Your PRO handles the composition's performance royalties. The master earns separately through your distributor/label.\n\n## Writer vs. publisher shares\n\nPerformance royalties split 50/50 between writer share and publisher share. If you're independent with no publishing deal, you can collect both — but only if you register as both writer and publisher (or use an admin publisher).\n\n## Splits are sacred\n\nAgree on writer splits BEFORE release, in writing (a split sheet). Fixing splits after money arrives is how friendships and careers die.\n\n## ISWC and registration hygiene\n\nEach registered work gets an ISWC code. Keep a spreadsheet: title, ISWC, writers, splits, release date. Future-you will thank present-you at tax time and during catalog sales.`,
        takeaways: [
          "Two copyrights: composition (PRO) and sound recording (distributor).",
          "Royalties split 50/50 writer/publisher — independents can collect both.",
          "Lock splits in writing before release with a split sheet.",
          "Keep a registration spreadsheet: title, ISWC, splits, dates.",
        ],
        quiz: [
          {
            q: "Your song plays on the radio. Which copyright earns the PRO performance royalty?",
            options: [
              "The sound recording (master)",
              "The composition (melody + lyrics)",
              "Both equally through the PRO",
              "Neither — radio doesn't pay",
            ],
            answer: 1,
            explanation:
              "The PRO collects for the composition. The master earns separately (in the US, terrestrial radio doesn't pay master royalties at all — another reason the composition registration matters).",
          },
          {
            q: "You're an independent artist with no publishing deal. How do you collect the publisher share?",
            options: [
              "You can't — it goes to the PRO",
              "Register as both writer and publisher (or use an admin publisher)",
              "Wait until you sign a publishing deal",
              "The distributor collects it automatically",
            ],
            answer: 1,
            explanation:
              "No publisher? The publisher share is still yours to claim. Register a publishing entity with your PRO or use an admin service — otherwise that 50% sits unclaimed.",
          },
          {
            q: "When should writer splits be agreed and documented?",
            options: [
              "After the song blows up, when there's money to split",
              "Before release, in writing, with a split sheet",
              "Whenever someone asks about it",
              "Splits don't need documentation",
            ],
            answer: 1,
            explanation:
              "Agree splits before release while everyone is friendly and the stakes feel low. After money arrives, memories get creative. Split sheets prevent that.",
          },
        ],
      },
      {
        id: "apply",
        title: "Do It Now",
        kind: "action",
        eyebrow: "Section 3 of 3",
        body: `Claim your money. Do this for every released song, then make it a release-day habit.\n\n- [ ] Log into your PRO account (ASCAP, BMI, or SESAC)\n- [ ] Register each released song: title, writers, splits, publisher\n- [ ] Confirm your writer AND publisher registrations are active\n- [ ] Build your catalog spreadsheet: title, ISWC, splits, release date\n- [ ] Get split sheets signed for every collaboration — before the next release\n- [ ] Set a calendar reminder: register new songs on release day, every time\n\nScenario quiz next — these are the mistakes that cost real money.`,
        takeaways: [
          "Register every released song — make it a release-day habit.",
          "Activate both writer and publisher registrations.",
          "Split sheets before release, spreadsheet always.",
        ],
        quiz: [
          {
            q: "You co-wrote a song 50/50 but never signed a split sheet. It blows up and your collaborator now claims 75%. What would have prevented this?",
            options: [
              "A bigger social media following",
              "A signed split sheet before release",
              "Registering with a different PRO",
              "Releasing under a different artist name",
            ],
            answer: 1,
            explanation:
              "A signed split sheet before release locks the agreement while everyone's friendly. Without it, it's your word against theirs — and money rewrites memories.",
          },
          {
            q: "Your song has 500k streams but your PRO shows zero earnings for it. First thing to check?",
            options: [
              "Whether the song was actually registered with the PRO",
              "Whether Spotify is lying about streams",
              "Whether you need a new distributor",
              "Whether to quit music",
            ],
            answer: 0,
            explanation:
              "Unregistered works can't be matched to plays. Before assuming anything else, verify the registration exists with correct title and writer info.",
          },
          {
            q: "You're about to release a 4-writer collaboration. What's the correct order?",
            options: [
              "Release first, sort splits when royalties arrive",
              "Agree splits → sign split sheet → release → register with PRO on release day",
              "Register with PRO first, figure out splits later",
              "Let the distributor handle everything",
            ],
            answer: 1,
            explanation:
              "Splits agreed and signed before release, registration on release day. This order prevents disputes and ensures money flows from day one.",
          },
        ],
      },
    ],
  },
  // ------------------------------------------------------- 4. Promote shows
  {
    slug: "how-to-promote-your-own-shows",
    sections: [
      {
        id: "watch",
        title: "Watch the Lesson",
        kind: "video",
        eyebrow: "Section 1 of 3",
        body: `Nobody promotes your show harder than you. Venues have ten shows a month — you have one night that matters. This lesson covers the DIY promotion playbook: timeline, channels, and the mindset shift from "hope people come" to "engineer a full room."\n\nWatch it, lock the takeaways, take the quiz.`,
        takeaways: [
          "You are the promoter — the venue won't fill the room for you.",
          "Promotion starts 4+ weeks out, not the week of.",
          "Every channel compounds: social, email, flyers, press, word of mouth.",
          "Sell the experience and the night, not just 'I have a show.'",
        ],
        quiz: [
          {
            q: "Who is primarily responsible for filling the room at your show?",
            options: [
              "The venue's marketing team",
              "You — the artist",
              "The opening acts",
              "The ticketing platform",
            ],
            answer: 1,
            explanation:
              "Venues juggle dozens of shows. Your night matters most to you, so the promotion engine has to be yours.",
          },
          {
            q: "When should serious show promotion begin?",
            options: [
              "The day before",
              "The week of the show",
              "4+ weeks out, with escalating intensity",
              "After the show, for the next one",
            ],
            answer: 2,
            explanation:
              "Four-plus weeks gives you announcement, reminder, urgency, and last-call beats. Starting the week-of leaves most of your audience unaware.",
          },
          {
            q: "What should your promo content sell?",
            options: [
              "Just the date, time, and ticket link",
              "The experience — the night, the energy, why it will be special",
              "Your full life story",
              "Other artists' shows too",
            ],
            answer: 1,
            explanation:
              "People buy nights out, not calendar entries. Sell the experience — the energy, the moments, the reason THIS night matters.",
          },
        ],
      },
      {
        id: "master",
        title: "Know It Cold",
        kind: "lesson",
        eyebrow: "Section 2 of 3",
        body: `## The 4-week promo arc\n\n**Week 4 — Announce:** Save-the-date energy. Announcement post, event page, presale link, tell your core circle personally.\n\n**Week 3 — Build:** Content engine on. Behind-the-scenes rehearsal clips, setlist teases, guest announcements. Flyers in the real world where your audience actually goes.\n\n**Week 2 — Urgency:** Social proof. "Tickets moving," early-bird ending, who else is coming. Email your list twice.\n\n**Week 1 — Close:** Daily countdown. Last-call posts, personal DMs to maybes, day-of stories. Make it feel unmissable.\n\n## Channels that compound\n\nNo single channel fills a room. Stack them: Instagram/TikTok content, email list (highest conversion), local press and blogs, physical flyers at aligned businesses, and direct invites — the unsexy DMs that actually convert.\n\n## The money math\n\nKnow your break-even: tickets needed × price = costs (venue cut, promo spend, travel). Promote to 3x your break-even number of interested people, because a fraction always converts.`,
        takeaways: [
          "4-week arc: Announce → Build → Urgency → Close.",
          "Stack channels — email converts highest, DMs close the maybes.",
          "Know your break-even and promote to 3x that number of interested people.",
        ],
        quiz: [
          {
            q: "It's week 2 of your promo arc. What mode should you be in?",
            options: [
              "Announce mode — just telling people the date",
              "Urgency mode — social proof, early-bird ending, email pushes",
              "Rest mode — promo is done by now",
              "Panic mode — discount everything",
            ],
            answer: 1,
            explanation:
              "Week 2 is urgency: social proof ('tickets moving'), deadlines, and email pushes. Announcement was week 4; the close comes in week 1.",
          },
          {
            q: "Which channel typically converts best for show tickets?",
            options: [
              "A viral TikTok",
              "Your email list",
              "A flyer on a random pole",
              "A Spotify playlist add",
            ],
            answer: 1,
            explanation:
              "Email lists convert highest because they're people who already opted in. Virality is reach; email is intent.",
          },
          {
            q: "Your break-even is 50 tickets. How many interested people should you aim to reach?",
            options: [
              "50 — exactly break-even",
              "75 — a little cushion",
              "150 — roughly 3x, since only a fraction converts",
              "5000 — go absurd or go home",
            ],
            answer: 2,
            explanation:
              "Only a fraction of interested people buy. Promoting to ~3x break-even gives you a realistic shot at actually breaking even.",
          },
        ],
      },
      {
        id: "apply",
        title: "Do It Now",
        kind: "action",
        eyebrow: "Section 3 of 3",
        body: `Pick your next show date (real or hypothetical) and build the promo plan.\n\n- [ ] Set the date and create the event/ticket page\n- [ ] Write your break-even math: costs ÷ ticket price = tickets needed\n- [ ] Draft the 4-week content calendar (announce/build/urgency/close)\n- [ ] List 5 physical spots where your audience goes — plan flyers\n- [ ] Draft your email announcement + 2 follow-ups\n- [ ] List 20 people to personally invite via DM\n- [ ] Line up 1-2 local press/blog pitches with a real angle\n\nThen the scenario quiz — this is where promoters are made.`,
        takeaways: [
          "Real date, real ticket page, real break-even math.",
          "4-week calendar + 5 flyer spots + 20 personal DMs.",
          "One press pitch with a genuine angle beats ten generic ones.",
        ],
        quiz: [
          {
            q: "Ticket sales stall at 40% with 10 days to go. What's the pro move?",
            options: [
              "Cancel the show quietly",
              "Add urgency: announce special guests, limited tickets, and DM the maybes personally",
              "Blast the same 'tickets in bio' post 5x a day",
              "Lower the price to $1",
            ],
            answer: 1,
            explanation:
              "Stalls need new news + personal outreach, not louder repetition. Special guests create urgency; DMs convert maybes that posts never reach.",
          },
          {
            q: "A local blog ignores your generic 'come to my show' pitch. What angle would have worked?",
            options: [
              "A longer email with your full biography",
              "'Local artist sells out hometown show' — a real story with stakes",
              "Offering them free tickets for a good review",
              "Pitching 10 more blogs the same way",
            ],
            answer: 1,
            explanation:
              "Press needs a story, not an announcement. Hometown angles, milestones, and real stakes give writers something to actually write about.",
          },
          {
            q: "Day of show: 30 tickets left, doors in 6 hours. Highest-leverage action?",
            options: [
              "Post one story and hope",
              "Go live, show the venue/energy, DM everyone who engaged but didn't buy",
              "Start planning the next show instead",
              "Complain about the venue's promo",
            ],
            answer: 1,
            explanation:
              "Day-of is a sprint: live content creates FOMO, and direct DMs to warm engagers convert at the highest rate of the whole campaign.",
          },
        ],
      },
    ],
  },
  // ------------------------------------------------------- 5. Copyright
  {
    slug: "how-to-copyright-your-music",
    sections: [
      {
        id: "watch",
        title: "Watch the Lesson",
        kind: "video",
        eyebrow: "Section 1 of 3",
        body: `Copyright is the legal foundation of everything you earn from music. The good news: you own the copyright the moment you create and fix the work (record it or write it down). The better news: registering with the U.S. Copyright Office turns that ownership into enforceable power.\n\nWatch the lesson, lock the takeaways.`,
        takeaways: [
          "Copyright exists from the moment a work is created and fixed in tangible form.",
          "Registration with the U.S. Copyright Office unlocks real enforcement power.",
          "You can register collections of songs on one application to save money.",
          "Poor man's copyright (mailing yourself) is not a substitute for registration.",
        ],
        quiz: [
          {
            q: "When does your copyright in a song legally begin?",
            options: [
              "When you register with the Copyright Office",
              "The moment it's created and fixed in a tangible form (recorded/written)",
              "When it's released publicly",
              "When you mail a copy to yourself",
            ],
            answer: 1,
            explanation:
              "Copyright attaches automatically upon fixation — recording it or writing it down. Registration doesn't create the right; it unlocks the ability to enforce it.",
          },
          {
            q: "What's the main power that registration gives you?",
            options: [
              "Automatic radio play",
              "The ability to sue for infringement and seek statutory damages",
              "A record deal",
              "Free distribution",
            ],
            answer: 1,
            explanation:
              "You generally can't file an infringement lawsuit without registration, and timely registration unlocks statutory damages and attorney's fees — the teeth of enforcement.",
          },
          {
            q: "Is mailing yourself a copy ('poor man's copyright') enough protection?",
            options: [
              "Yes, it's legally equivalent to registration",
              "No — it doesn't grant the enforcement rights registration does",
              "Yes, but only for lyrics",
              "Only if you use certified mail",
            ],
            answer: 1,
            explanation:
              "A sealed envelope proves nothing in court the way registration does. It can't substitute for the right to sue or statutory damages.",
          },
        ],
      },
      {
        id: "master",
        title: "Know It Cold",
        kind: "lesson",
        eyebrow: "Section 2 of 3",
        body: `## What registration actually requires\n\nFile online at copyright.gov: the application, a deposit copy (the recording or sheet music/lyrics), and the fee. One application can cover a collection of unpublished works — a massive cost saver for prolific writers.\n\n## Timing matters\n\nRegister within 3 months of publication (or before infringement) to preserve eligibility for statutory damages and attorney's fees. Late registration still gives you the right to sue, but limits what you can win.\n\n## The two copyrights, again\n\nRegister the composition and the sound recording. They can go on separate applications (Form CO handles both online now in most cases) — just make sure both are covered if you own both.\n\n## What registration doesn't do\n\nIt doesn't collect your royalties (that's PROs/distributors), doesn't stop all theft (it gives you the weapon, not the shield), and doesn't protect ideas or titles — only original expression fixed in form.`,
        takeaways: [
          "File at copyright.gov: application + deposit copy + fee.",
          "Register within 3 months of publication to keep statutory damages available.",
          "Cover both the composition and the sound recording.",
          "Registration gives you the legal weapon — it doesn't collect royalties for you.",
        ],
        quiz: [
          {
            q: "Why does the 3-month post-publication window matter?",
            options: [
              "It's the only time you can ever register",
              "Timely registration preserves statutory damages and attorney's fees",
              "Fees double after 3 months",
              "Your copyright expires otherwise",
            ],
            answer: 1,
            explanation:
              "You can register late and still sue, but you lose access to statutory damages and attorney's fees — often the only thing that makes a lawsuit viable.",
          },
          {
            q: "You wrote and recorded 12 unreleased songs. Cheapest smart move?",
            options: [
              "12 separate applications",
              "One application covering the collection of unpublished works",
              "Don't register until one blows up",
              "Mail yourself 12 envelopes",
            ],
            answer: 1,
            explanation:
              "Unpublished works can be registered as a collection on one application — one fee instead of twelve. Register early, register cheap.",
          },
          {
            q: "What does copyright registration NOT do?",
            options: [
              "Create a public record of your ownership",
              "Collect your streaming royalties for you",
              "Enable you to file an infringement lawsuit",
              "Establish the date of your claim",
            ],
            answer: 1,
            explanation:
              "Royalty collection is the job of PROs, distributors, and publishers. Registration is about ownership proof and enforcement power.",
          },
        ],
      },
      {
        id: "apply",
        title: "Do It Now",
        kind: "action",
        eyebrow: "Section 3 of 3",
        body: `Protect the catalog. This is a one-afternoon project with years of payoff.\n\n- [ ] Inventory your finished songs: released + unreleased, with dates\n- [ ] Group unreleased songs into collections for batch registration\n- [ ] Create your copyright.gov account\n- [ ] File your first application (composition + recording coverage)\n- [ ] Save confirmation certificates where you'll actually find them\n- [ ] Add "register copyright" to your release checklist, before release day\n- [ ] Calendar check: any songs published 2+ months ago and unregistered? File now\n\nThen the scenario quiz.`,
        takeaways: [
          "Inventory everything, batch the unreleased, file the released.",
          "Put copyright registration BEFORE release day on every checklist.",
          "2+ months since publication and unregistered? File this week.",
        ],
        quiz: [
          {
            q: "Someone steals your 2-year-old unregistered song and makes money from it. What's your position?",
            options: [
              "You can sue immediately with full statutory damages",
              "You must register before suing, and you've lost statutory damages/attorney's fees for the late filing",
              "You have no rights at all",
              "The thief automatically owes you $150,000",
            ],
            answer: 1,
            explanation:
              "Late registration still lets you sue, but the 3-month window for statutory damages has closed. This is exactly why timely registration matters.",
          },
          {
            q: "You're releasing an album in 6 weeks with 10 tracks you fully own. Smartest registration plan?",
            options: [
              "Wait to see which songs perform, then register those",
              "Register the collection now, before publication",
              "Register each track separately after release",
              "Skip it — the distributor handles legal stuff",
            ],
            answer: 1,
            explanation:
              "Register before publication while it's cheap (one collection application) and the statutory-damages window is wide open. Waiting gambles your leverage.",
          },
          {
            q: "A collaborator suggests skipping registration to 'save money.' Your response?",
            options: [
              "Agree — registration is optional",
              "Explain that one collection filing costs less than one hour of a lawyer later",
              "Register only your parts",
              "Let them decide since it's their money too",
            ],
            answer: 1,
            explanation:
              "Registration fees are trivial compared to the cost of an unenforceable claim. It's the cheapest insurance in the music business.",
          },
        ],
      },
    ],
  },
  // ------------------------------------------------------- 6. Catalogue
  {
    slug: "how-to-create-a-music-catalogue",
    sections: [
      {
        id: "watch",
        title: "Watch the Lesson",
        kind: "video",
        eyebrow: "Section 1 of 3",
        body: `Your catalogue is your business inventory — every song, every version, every piece of metadata, organized like an asset instead of a pile of files. Labels, publishers, and sync agents all judge you by your catalogue before they judge your music.\n\nWatch the lesson, lock the takeaways.`,
        takeaways: [
          "A catalogue is organized inventory: songs, versions, metadata, rights.",
          "Industry gatekeepers judge your catalogue before your music.",
          "Every song needs: title, writers, splits, ISRC, release date, files.",
          "A clean catalogue makes sync, publishing, and sales possible.",
        ],
        quiz: [
          {
            q: "What is a music catalogue, in business terms?",
            options: [
              "A playlist of your favorite songs",
              "Your organized inventory of songs, versions, metadata, and rights",
              "A list of your social media accounts",
              "Your merch designs",
            ],
            answer: 1,
            explanation:
              "A catalogue is business inventory. Organized songs + metadata + rights info = an asset you can license, sell, or leverage. A pile of files is not.",
          },
          {
            q: "Why do labels and sync agents look at your catalogue first?",
            options: [
              "They're too lazy to listen",
              "Organization signals professionalism and makes deals frictionless",
              "It's required by law",
              "They only care about metadata",
            ],
            answer: 1,
            explanation:
              "A clean catalogue tells a partner you won't be a paperwork nightmare. Deals die in admin friction — organized artists get to yes faster.",
          },
          {
            q: "Which metadata belongs on every song in your catalogue?",
            options: [
              "Just the title",
              "Title, writers, splits, ISRC, release date, and audio files",
              "Your Instagram handle",
              "The playlist it belongs on",
            ],
            answer: 1,
            explanation:
              "Title, writers, splits, ISRC, dates, and files are the minimum viable record. Missing any of these creates delays or lost money downstream.",
          },
        ],
      },
      {
        id: "master",
        title: "Know It Cold",
        kind: "lesson",
        eyebrow: "Section 2 of 3",
        body: `## The anatomy of a catalogue entry\n\nEach song gets a row: title, version (original/radio edit/instrumental/acapella), writers + splits, publishers, ISRC, ISWC, release date, copyright registration status, PRO registration status, audio files (WAV + MP3), stems availability, artwork, lyrics.\n\n## Versions multiply value\n\nInstrumentals, acapellas, and stems make a song sync-ready. A supervisor who can only license the vocal version has half the options — and might pass entirely.\n\n## Metadata is money\n\nWrong or missing metadata = royalties in the black box, sync briefs you never match, and deals that stall. Treat metadata entry with the seriousness of the recording session.\n\n## Catalogue as leverage\n\nA documented catalogue can be valued, sold, or used as collateral. Undocumented songs are just files. The difference between the two is paperwork.`,
        takeaways: [
          "Every song: full credits, codes (ISRC/ISWC), files, stems, lyrics, registration status.",
          "Alternate versions (instrumental, stems) multiply sync value.",
          "Metadata errors = black-box royalties and missed briefs.",
          "A documented catalogue is a sellable asset; files are not.",
        ],
        quiz: [
          {
            q: "A music supervisor loves your song but needs an instrumental for a scene. You don't have one. What happens?",
            options: [
              "They wait while you make one",
              "They likely move to the next option — supervisors work on deadlines",
              "They pay extra for the vocal version",
              "It doesn't matter for sync",
            ],
            answer: 1,
            explanation:
              "Sync runs on deadlines. Missing versions don't pause productions — they end your shot. Instrumentals and stems should exist before the brief arrives.",
          },
          {
            q: "Your song's writer splits are missing from the catalogue. What's the downstream risk?",
            options: [
              "No risk — splits are just trivia",
              "Held royalties, stalled deals, and disputes when money appears",
              "The song gets deleted from streaming",
              "Your PRO cancels your membership",
            ],
            answer: 1,
            explanation:
              "Missing splits freeze money and deals. Nobody licenses or pays out on a song when ownership is unclear — the cash sits or the deal dies.",
          },
          {
            q: "What turns a pile of song files into a sellable asset?",
            options: [
              "More songs",
              "Documentation: rights, splits, registrations, clean metadata",
              "Expensive studio time",
              "A famous feature",
            ],
            answer: 1,
            explanation:
              "Buyers buy clarity. Documented rights and clean metadata are what make a catalogue valuable — undocumented files can't be diligenced, so they can't be sold.",
          },
        ],
      },
      {
        id: "apply",
        title: "Do It Now",
        kind: "action",
        eyebrow: "Section 3 of 3",
        body: `Build the catalogue this week. Spreadsheet first, perfection later.\n\n- [ ] Create the master spreadsheet with all catalogue columns\n- [ ] Enter every finished song — start with released ones\n- [ ] Fill gaps: chase down missing splits, ISRCs, and writer info\n- [ ] Organize audio: one folder per song (WAV, MP3, instrumental, stems, artwork, lyrics)\n- [ ] Flag songs missing copyright or PRO registration — file them\n- [ ] Mark sync-ready songs (instrumental + stems exist)\n- [ ] Set the habit: new song gets a catalogue row the day it's finished\n\nScenario quiz next.`,
        takeaways: [
          "Spreadsheet first: every song gets a full row.",
          "One folder per song with all versions and files.",
          "New songs enter the catalogue the day they're finished.",
        ],
        quiz: [
          {
            q: "A publisher asks for your catalogue and you send a folder of MP3s with no spreadsheet. What's the likely outcome?",
            options: [
              "They're impressed by the music alone",
              "They pass — no metadata means months of admin before any deal",
              "They organize it for you",
              "It doesn't matter for publishing",
            ],
            answer: 1,
            explanation:
              "Publishers diligence catalogues. MP3s with no rights data signal a paperwork nightmare — they'd rather sign the artist whose catalogue is already clean.",
          },
          {
            q: "You finish a new song tonight. What's the catalogue habit?",
            options: [
              "Add the row tomorrow-ish, whenever",
              "Create the catalogue row today: title, writers, splits, files, versions",
              "Wait until release day",
              "Only catalogue songs that blow up",
            ],
            answer: 1,
            explanation:
              "Day-of entry takes five minutes and captures details while fresh. Backfilling months later is where splits get forgotten and metadata goes missing.",
          },
          {
            q: "Which songs should you mark 'sync-ready'?",
            options: [
              "All of them automatically",
              "Only songs with instrumental/stems, clean metadata, and cleared rights",
              "Only your most-streamed songs",
              "Whichever ones you like most",
            ],
            answer: 1,
            explanation:
              "Sync-ready is a real status: usable versions + clean metadata + cleared rights. Marking everything ready when it isn't burns supervisor trust.",
          },
        ],
      },
    ],
  },
  // ------------------------------------------------------- 7. Distribution
  {
    slug: "how-to-distribute-your-music",
    sections: [
      {
        id: "watch",
        title: "Watch the Lesson",
        kind: "video",
        eyebrow: "Section 1 of 3",
        body: `Distribution is how your music gets onto Spotify, Apple Music, and 100+ other platforms. A distributor (DistroKid, TuneCore, CD Baby, etc.) takes your audio + metadata and delivers it everywhere, then collects your recording royalties.\n\nWatch the lesson for the platform walkthrough, then lock the takeaways.`,
        takeaways: [
          "A distributor delivers your music to streaming platforms and collects recording royalties.",
          "You keep your rights — distributors are services, not labels.",
          "Metadata accuracy at upload determines how you get paid and credited.",
          "Plan releases 3-4 weeks out to allow for playlist pitching and processing.",
        ],
        quiz: [
          {
            q: "What does a music distributor actually do?",
            options: [
              "Signs you to a record deal",
              "Delivers your music to streaming platforms and collects recording royalties",
              "Markets your music for free",
              "Owns your masters",
            ],
            answer: 1,
            explanation:
              "Distributors are delivery + collection services. You keep your rights and masters; they take a fee or cut for getting you onto platforms and paying you.",
          },
          {
            q: "Why does metadata accuracy at upload matter so much?",
            options: [
              "It doesn't — you can fix it anytime with no consequences",
              "It determines credits, royalty routing, and how the song appears everywhere",
              "Only the cover art matters",
              "Metadata is just for Spotify's internal use",
            ],
            answer: 1,
            explanation:
              "Upload metadata propagates to every platform. Wrong titles, missing writers, or bad ISRCs create royalty and credit problems that are painful to unwind.",
          },
          {
            q: "How far ahead should you schedule a release?",
            options: [
              "Same day — spontaneity wins",
              "3-4 weeks, for processing and playlist pitching",
              "A full year minimum",
              "It doesn't matter",
            ],
            answer: 1,
            explanation:
              "Processing takes days, and Spotify editorial pitching needs lead time (usually 2+ weeks). Same-day releases forfeit playlist opportunities.",
          },
        ],
      },
      {
        id: "master",
        title: "Know It Cold",
        kind: "lesson",
        eyebrow: "Section 2 of 3",
        body: `## Distributor models\n\n**Flat-fee (DistroKid-style):** pay yearly, keep 100% of royalties. Best for prolific releasers.\n\n**Per-release/commission (TuneCore/CD Baby-style):** pay per release and/or give a royalty cut. Can suit infrequent releasers.\n\n**Free with cut:** no upfront cost, platform takes a percentage. Fine for testing, expensive at scale.\n\nMatch the model to your release pace — do the math on your actual output.\n\n## What distributors don't do\n\nThey don't market you, pitch you (mostly), or build your audience. Distribution is plumbing, not promotion. Your marketing plan is separate and non-optional.\n\n## Release hygiene\n\nISRC codes (one per track — your distributor usually provides them), UPC for the release, clean audio (proper masters, no clipping), correct primary artist spelling everywhere, and pre-saves set up before release day.\n\n## The recording royalties path\n\nStreams → platform → distributor → you (minus their cut). Separately, the composition earns via PROs/publishers. Both pipes must be open or you're leaving money in the walls.`,
        takeaways: [
          "Match the distributor pricing model to your release pace — do the math.",
          "Distribution is plumbing, not promotion. Marketing is separate.",
          "Release hygiene: ISRCs, UPC, clean masters, correct credits, pre-saves.",
          "Two royalty pipes: recording (distributor) + composition (PRO). Open both.",
        ],
        quiz: [
          {
            q: "You release 20 songs a year. Which distributor model likely fits best?",
            options: [
              "Per-release fees with a royalty cut",
              "Flat yearly fee, keep 100% of royalties",
              "Free with a big royalty cut",
              "No distributor at all",
            ],
            answer: 1,
            explanation:
              "High output makes per-release fees and royalty cuts expensive fast. Flat-fee unlimited models reward prolific releasers.",
          },
          {
            q: "Your distributor uploaded your music. Why aren't streams growing?",
            options: [
              "The distributor failed you",
              "Distribution is plumbing — audience growth is your marketing job",
              "You need a different distributor",
              "Streaming is rigged",
            ],
            answer: 1,
            explanation:
              "Distributors deliver; they don't market. Expecting uploads to generate listeners is the most common distribution misconception.",
          },
          {
            q: "A fan's stream generates two royalty streams. What are they?",
            options: [
              "Spotify royalties and YouTube royalties",
              "Recording royalties (via distributor) and composition royalties (via PRO/publisher)",
              "US royalties and international royalties",
              "Monthly royalties and yearly royalties",
            ],
            answer: 1,
            explanation:
              "Every stream pays the recording side and the composition side through separate pipes. Miss either registration and you lose half the money.",
          },
        ],
      },
      {
        id: "apply",
        title: "Do It Now",
        kind: "action",
        eyebrow: "Section 3 of 3",
        body: `Set up your distribution pipeline properly — once, then it's habit.\n\n- [ ] Choose your distributor based on your real release pace (do the math)\n- [ ] Set up your artist profiles: Spotify for Artists, Apple Music for Artists — claim them\n- [ ] Prepare your next release: final masters, artwork (3000x3000), metadata sheet\n- [ ] Schedule 3-4 weeks out; set up pre-saves immediately\n- [ ] Pitch to Spotify editorial via Spotify for Artists (2+ weeks before release)\n- [ ] Verify ISRCs/UPC are assigned and recorded in your catalogue\n- [ ] Build your release-day checklist: posts, emails, playlist pitches, stories\n\nScenario quiz next.`,
        takeaways: [
          "Claim Spotify for Artists + Apple Music for Artists now.",
          "3-4 week runway: pre-saves day one, editorial pitch at 2+ weeks.",
          "Log every ISRC/UPC in your catalogue spreadsheet.",
        ],
        quiz: [
          {
            q: "Your single drops in 5 days and you haven't pitched Spotify editorial. What happened?",
            options: [
              "Nothing — editorial pitching doesn't need lead time",
              "You missed the window; editors need ~2+ weeks to consider tracks",
              "The distributor will pitch for you automatically",
              "You can pitch after release with the same odds",
            ],
            answer: 1,
            explanation:
              "Editorial pitching happens pre-release through Spotify for Artists, and editors work weeks ahead. Five days out, that door is closed for this single.",
          },
          {
            q: "Your artist name is spelled two different ways across releases. Why is this a real problem?",
            options: [
              "It's just cosmetic",
              "It splits your catalog across multiple artist profiles, fragmenting listeners and algorithmic data",
              "Fans like the variety",
              "It increases streams",
            ],
            answer: 1,
            explanation:
              "Spelling inconsistencies create duplicate artist profiles. Your streams, followers, and algorithmic history split — weakening everything.",
          },
          {
            q: "Release day arrives. What's the highest-leverage first move?",
            options: [
              "Post once and wait",
              "Execute your checklist: stories, email, playlist pitches, engagement — all in the first hours",
              "Immediately start the next song",
              "Check stream counts every 10 minutes",
            ],
            answer: 1,
            explanation:
              "Release-day velocity signals matter. Coordinated posts, emails, and pitches in the first hours maximize the algorithmic and social impact.",
          },
        ],
      },
    ],
  },
  // ------------------------------------------------------- 8. Business taxes
  {
    slug: "how-to-file-business-taxes",
    sections: [
      {
        id: "watch",
        title: "Watch the Lesson",
        kind: "video",
        eyebrow: "Section 1 of 3",
        body: `As an artist, you're a business — and businesses file taxes differently than employees. This lesson covers the fundamentals: tracking income and expenses, quarterly estimated taxes, and the deductions artists routinely miss.\n\nWatch it, lock the takeaways. (This is education, not tax advice — talk to a CPA for your situation.)`,
        takeaways: [
          "You're a business: track every dollar in and every dollar out.",
          "Quarterly estimated taxes prevent a brutal April surprise.",
          "Common missed deductions: studio time, travel, gear, home office, education.",
          "Separate business money from personal money — always.",
        ],
        quiz: [
          {
            q: "Why do self-employed artists generally need to pay quarterly estimated taxes?",
            options: [
              "It's optional and just for organized people",
              "No employer withholds taxes for you, so you pay as you earn to avoid penalties",
              "Quarterly payments get you a discount",
              "Only LLCs pay quarterly",
            ],
            answer: 1,
            explanation:
              "Employees have taxes withheld each paycheck. Self-employed artists don't — quarterly estimates are how you stay current and avoid underpayment penalties.",
          },
          {
            q: "Which of these is a commonly MISSED artist tax deduction?",
            options: [
              "Netflix subscription",
              "Studio time, gear, and music business travel",
              "Personal groceries",
              "Vacation flights unrelated to gigs",
            ],
            answer: 1,
            explanation:
              "Ordinary and necessary business expenses — studio time, gear, gig travel — are deductible. Personal expenses are not, no matter how you label them.",
          },
          {
            q: "What's the first structural move for clean business taxes?",
            options: [
              "Hire a full-time accountant immediately",
              "Separate business and personal money (accounts + tracking)",
              "Stop spending money on music",
              "File as a corporation on day one",
            ],
            answer: 1,
            explanation:
              "Separation is the foundation. Mixed money makes every deduction questionable and every tax season miserable. Structure first, optimization second.",
          },
        ],
      },
      {
        id: "master",
        title: "Know It Cold",
        kind: "lesson",
        eyebrow: "Section 2 of 3",
        body: `## Income: all of it counts\n\nStreaming royalties, show pay, merch, sync fees, features, lessons — all taxable income. "Cash" gigs count too. The IRS doesn't care about the payment method.\n\n## Deductions: ordinary and necessary\n\nThe standard: expenses that are ordinary and necessary for your music business. Studio rent, equipment, distribution fees, promo spend, business travel, professional development (courses like this one), home office (simplified method), phone/internet portion.\n\n## Receipts or it didn't happen\n\nLog expenses when they occur — apps make this painless. A shoebox of faded receipts in April is how deductions die.\n\n## Entity basics (preview)\n\nSole proprietor is the default (Schedule C). LLCs and S-corps change liability and tax treatment — covered in the LLC course. Don't let tax tail wag the business dog: make money first, optimize second.\n\n> Education, not advice. Your CPA knows your state, your numbers, your situation.`,
        takeaways: [
          "All income counts — including cash gigs.",
          "Deduct what's ordinary and necessary; log it when it happens.",
          "Sole proprietor (Schedule C) is the default starting point.",
          "Make money first, optimize entity/tax strategy second.",
        ],
        quiz: [
          {
            q: "You got paid $300 cash for a gig and $200 via app. What's taxable?",
            options: [
              "Only the $200 — cash doesn't count",
              "The full $500 — payment method is irrelevant",
              "Neither until you hit $10,000",
              "Only what the venue reports",
            ],
            answer: 1,
            explanation:
              "All income is taxable regardless of how it's paid. 'Cash doesn't count' is a myth that creates real liability.",
          },
          {
            q: "What makes an expense deductible for your music business?",
            options: [
              "You really wanted it",
              "It's ordinary and necessary for the business",
              "It cost more than $100",
              "Your friend said it was deductible",
            ],
            answer: 1,
            explanation:
              "'Ordinary and necessary' is the legal standard. The expense must be common in your field and helpful to the business — want alone doesn't qualify.",
          },
          {
            q: "Best receipt habit?",
            options: [
              "Shoebox everything, sort it in April",
              "Log expenses when they occur with an app or simple system",
              "Only track expenses over $500",
              "Rely on bank statements alone",
            ],
            answer: 1,
            explanation:
              "Real-time logging captures details (business purpose!) that fade by April. Bank statements show amounts, not purposes — and purpose is what makes it deductible.",
          },
        ],
      },
      {
        id: "apply",
        title: "Do It Now",
        kind: "action",
        eyebrow: "Section 3 of 3",
        body: `Build your tax system before you need it.\n\n- [ ] Open a dedicated business checking account (see the bank account course)\n- [ ] Pick an expense-tracking method: app or simple spreadsheet — start today\n- [ ] List your recurring deductible expenses (studio, distribution, subscriptions)\n- [ ] Photograph/log every music receipt going forward — no exceptions\n- [ ] Mark quarterly estimated tax deadlines on your calendar\n- [ ] Gather last year's music income/expenses in one place\n- [ ] Book a consultation with a music-friendly CPA before next quarter\n\nScenario quiz next. Remember: education, not tax advice.`,
        takeaways: [
          "Dedicated account + real-time logging = clean taxes.",
          "Calendar the quarterly deadlines now.",
          "A music-friendly CPA consult is worth more than any course.",
        ],
        quiz: [
          {
            q: "It's January and you earned $30k from music last year with zero quarterly payments. What should you expect?",
            options: [
              "Nothing — you'll just pay it all in April with no consequences",
              "A large April bill plus possible underpayment penalties",
              "A refund for being self-employed",
              "The IRS will set up payments automatically",
            ],
            answer: 1,
            explanation:
              "No withholding + no estimates = big April bill, often with underpayment penalties. This is the surprise quarterly payments exist to prevent.",
          },
          {
            q: "You use your personal checking for everything, music and life mixed. What's the risk?",
            options: [
              "No risk — it's all your money",
              "Every deduction becomes hard to prove; audits become nightmares",
              "Banks will close your account",
              "It's actually the recommended approach",
            ],
            answer: 1,
            explanation:
              "Mixed funds make every business expense debatable. Separation isn't just tidy — it's what makes your deductions defensible.",
          },
          {
            q: "A $2,000 music course directly improves your production business. How should you treat it?",
            options: [
              "Personal expense — education isn't deductible",
              "Log it as a professional development business expense with the receipt",
              "Split it 50/50 with groceries",
              "Deduct it only if you get famous",
            ],
            answer: 1,
            explanation:
              "Professional development that's ordinary and necessary for your business is deductible. Keep the receipt and note the business purpose.",
          },
        ],
      },
    ],
  },
  // ------------------------------------------------------- 9. LLC
  {
    slug: "how-to-set-up-an-llc-for-your-music-business",
    sections: [
      {
        id: "watch",
        title: "Watch the Lesson",
        kind: "video",
        eyebrow: "Section 1 of 3",
        body: `An LLC (Limited Liability Company) separates your music business from your personal life — legally and financially. It protects your personal assets if the business is sued and gives you a professional structure for deals, taxes, and banking.\n\nWatch the lesson, lock the takeaways.`,
        takeaways: [
          "An LLC separates your personal assets from your business liabilities.",
          "It's the standard structure for independent music businesses.",
          "Formation happens at the state level — pick your state deliberately.",
          "An LLC is structure, not magic: you still need contracts and accounting.",
        ],
        quiz: [
          {
            q: "What's the core protection an LLC gives a music artist?",
            options: [
              "It guarantees record sales",
              "It separates personal assets from business liabilities",
              "It eliminates all taxes",
              "It automatically gets you a publishing deal",
            ],
            answer: 1,
            explanation:
              "The 'limited liability' in LLC means business debts and lawsuits generally can't reach your personal assets — provided you keep business and personal properly separated.",
          },
          {
            q: "Where is an LLC formed?",
            options: [
              "With the federal government",
              "At the state level, by filing with a Secretary of State",
              "Through your PRO",
              "At your bank",
            ],
            answer: 1,
            explanation:
              "LLCs are state entities. You file articles of organization with a Secretary of State and follow that state's rules and fees.",
          },
          {
            q: "An artist forms an LLC and figures contracts are now unnecessary. What's wrong with this thinking?",
            options: [
              "Nothing — the LLC replaces all contracts",
              "The LLC is a container; splits, features, and deals still need written agreements",
              "Contracts are only needed for major labels",
              "LLCs automatically generate contracts",
            ],
            answer: 1,
            explanation:
              "An LLC is a container — splits, features, and deals still need written agreements inside it. Structure doesn't replace contracts.",
          },
        ],
      },
      {
        id: "master",
        title: "Know It Cold",
        kind: "lesson",
        eyebrow: "Section 2 of 3",
        body: `## The formation steps\n\n1. Choose your state (usually where you live and work — foreign registration adds cost if you pick elsewhere).\n2. Pick a name and check availability.\n3. File articles of organization + pay the state fee.\n4. Create an operating agreement (even solo — banks and partners ask for it).\n5. Get an EIN from the IRS (free, minutes online).\n6. Open a business bank account.\n7. Handle state extras: publication requirements, annual reports, franchise taxes.\n\n## The liability shield has rules\n\nThe shield works only if you treat the LLC as separate: separate accounts, sign as the LLC, don't commingle funds. Piercing the veil happens to artists who treat the LLC like a personal piggy bank.\n\n## Tax basics\n\nBy default a single-member LLC is a disregarded entity — profits flow to your personal return (Schedule C). You can elect S-corp taxation later when income justifies it. That's a CPA conversation, not a day-one decision.`,
        takeaways: [
          "Formation: state filing → operating agreement → EIN → bank account.",
          "The liability shield requires real separation — no commingling.",
          "Default tax treatment is simple (Schedule C); S-corp election comes later with a CPA.",
          "Don't forget state extras: annual reports, publication, franchise taxes.",
        ],
        quiz: [
          {
            q: "You form an LLC but pay personal bills from the business account. What have you risked?",
            options: [
              "Nothing — it's all your money",
              "Piercing the corporate veil: losing your liability protection",
              "A small fine only",
              "Automatic LLC dissolution",
            ],
            answer: 1,
            explanation:
              "Commingling funds is the classic way courts pierce the veil. The shield protects a separate business — act like it isn't separate and neither will a judge.",
          },
          {
            q: "What's an EIN and how much does it cost from the IRS?",
            options: [
              "An Employer Identification Number — free directly from the IRS",
              "A music license — $500",
              "A state permit — $25",
              "A PRO membership — $50",
            ],
            answer: 0,
            explanation:
              "The EIN is your business's tax ID, issued free at irs.gov in minutes. Never pay a third party for one.",
          },
          {
            q: "By default, how is a single-member LLC taxed?",
            options: [
              "As a C-corporation with double taxation",
              "As a disregarded entity — profits flow to your personal return (Schedule C)",
              "It pays no taxes at all",
              "At a flat 10% rate",
            ],
            answer: 1,
            explanation:
              "Default treatment is pass-through to Schedule C. S-corp election is an optimization for later, when income makes the payroll complexity worth it.",
          },
        ],
      },
      {
        id: "apply",
        title: "Do It Now",
        kind: "action",
        eyebrow: "Section 3 of 3",
        body: `Form the entity. Most artists can complete this in a week.\n\n- [ ] Decide your formation state (start with where you live/work)\n- [ ] Check name availability with your Secretary of State\n- [ ] File articles of organization and pay the fee\n- [ ] Draft your operating agreement (templates + attorney review for partnerships)\n- [ ] Get your free EIN at irs.gov\n- [ ] Open the business bank account (see the bank account course)\n- [ ] Calendar annual report / franchise tax deadlines\n\nScenario quiz next.`,
        takeaways: [
          "File in the state where you actually operate, to start.",
          "Operating agreement + EIN + bank account complete the setup.",
          "Calendar the recurring state deadlines on day one.",
        ],
        quiz: [
          {
            q: "A venue wants to sue over a cancelled show contract signed by your LLC. Your personal savings are:",
            options: [
              "Automatically at risk",
              "Generally protected — the claim is against the LLC, if you've kept things separate",
              "Seized immediately",
              "Protected only if you have insurance",
            ],
            answer: 1,
            explanation:
              "That's the shield working: business obligations stay with the business — assuming real separation (accounts, signatures, no commingling).",
          },
          {
            q: "You're forming an LLC with a producer partner. What's the non-negotiable document?",
            options: [
              "A handshake deal",
              "An operating agreement spelling out ownership, roles, money, and exits",
              "A joint Instagram account",
              "Matching tattoos",
            ],
            answer: 1,
            explanation:
              "Multi-member LLCs without operating agreements are disputes waiting for money to arrive. Ownership, decision rights, distributions, and buyouts go in writing before revenue.",
          },
          {
            q: "Your state requires LLC publication (newspaper notice). You skip it to save money. Risk?",
            options: [
              "No risk — it's optional",
              "Your LLC may not be in good standing, which can void the liability shield",
              "Just a late fee",
              "The state dissolves it immediately with no warning",
            ],
            answer: 1,
            explanation:
              "Skipping formation requirements can leave the LLC not in good standing — and a non-compliant entity is a weak shield. Follow your state's full checklist.",
          },
        ],
      },
    ],
  },
  // ------------------------------------------------------- 10. Bank account
  {
    slug: "how-to-set-up-a-bank-account-for-your-music-business",
    sections: [
      {
        id: "watch",
        title: "Watch the Lesson",
        kind: "video",
        eyebrow: "Section 1 of 3",
        body: `A dedicated business bank account is the simplest, highest-leverage move in your music business. It separates your money, makes taxes clean, protects your LLC shield, and makes you look professional to everyone who pays you.\n\nWatch the lesson, lock the takeaways.`,
        takeaways: [
          "Separate business money from personal money — non-negotiable.",
          "You typically need: EIN, formation docs, ID, and operating agreement.",
          "Clean books start with a clean account, not with accounting software.",
          "Pay yourself via transfers/owner draws — documented, regular, boring.",
        ],
        quiz: [
          {
            q: "Why does a separate business account matter most?",
            options: [
              "Banks give musicians free money",
              "It creates clean separation for taxes, liability protection, and professional credibility",
              "It's required to release music",
              "It increases your streams",
            ],
            answer: 1,
            explanation:
              "Separation is the foundation of defensible taxes and a real liability shield — plus every payer takes you more seriously with a business account.",
          },
          {
            q: "What documents does a bank typically ask for to open a business account?",
            options: [
              "Just your vibe",
              "EIN, formation documents, government ID, sometimes the operating agreement",
              "A record deal",
              "Your streaming stats",
            ],
            answer: 1,
            explanation:
              "Banks verify the entity: EIN from the IRS, state formation docs, your ID, and often the operating agreement. Gather them before you walk in.",
          },
          {
            q: "How should you pay yourself from the business account?",
            options: [
              "Random personal purchases whenever",
              "Documented owner draws/transfers — regular and traceable",
              "Cash under the table",
              "It doesn't matter",
            ],
            answer: 1,
            explanation:
              "Owner draws should be deliberate transfers, not lifestyle spending from the business card. Traceable and regular keeps books and shield intact.",
          },
        ],
      },
      {
        id: "master",
        title: "Know It Cold",
        kind: "lesson",
        eyebrow: "Section 2 of 3",
        body: `## Choosing the account\n\nLook for: no/low monthly fees (or waivable), no minimum balance traps, free transfers, decent mobile app, and branches or ATM access that fits your life. Online business banks are fine for most artists — compare fee schedules, not marketing.\n\n## The money flow\n\nAll music income lands in the business account. Business expenses leave from it. You pay yourself via scheduled transfers to personal. Taxes get their own sub-savings: move a percentage of every deposit into a tax bucket immediately.\n\n## The tax bucket habit\n\nSet aside 25-30% of profit for taxes as money arrives (your CPA refines the number). Artists who 'figure out taxes in April' discover the money is gone. The bucket is the whole game.\n\n## Books without pain\n\nThe account + a simple categorization habit (app or spreadsheet) = books. Reconcile monthly: 30 minutes, same day each month. That's it.`,
        takeaways: [
          "Compare fee schedules, not marketing, when choosing a bank.",
          "All music money in, all business expenses out, pay yourself via transfer.",
          "Move 25-30% of profit to a tax bucket with every deposit.",
          "30-minute monthly reconciliation keeps books real.",
        ],
        quiz: [
          {
            q: "You receive a $1,000 sync payment. What's the disciplined first move?",
            options: [
              "Spend it — you earned it",
              "Deposit to the business account and move ~25-30% to the tax bucket",
              "Leave it in Venmo indefinitely",
              "Transfer it all to personal immediately",
            ],
            answer: 1,
            explanation:
              "Business account first, tax bucket second, then the rest is operable profit. Skipping the bucket is how April becomes a crisis.",
          },
          {
            q: "A bank offers a 'free' business account with a $5,000 minimum balance and $35 monthly fee if you drop below. You keep $800 in it. Verdict?",
            options: [
              "Great deal — it's called free",
              "Terrible — you'd pay $35/month; read fee schedules, not headlines",
              "Fine, minimums don't matter",
              "Banks can't charge fees",
            ],
            answer: 1,
            explanation:
              "'Free' with a minimum you can't meet is a $420/year account. Always read the fee schedule against your actual balances.",
          },
          {
            q: "How often should you reconcile your business books?",
            options: [
              "Once a year at tax time",
              "Monthly — ~30 minutes on a fixed day",
              "Never, the bank does it",
              "Only when applying for a loan",
            ],
            answer: 1,
            explanation:
              "Monthly reconciliation catches errors and fraud while they're fixable, and makes tax season a non-event. Annual catch-up is where deductions die.",
          },
        ],
      },
      {
        id: "apply",
        title: "Do It Now",
        kind: "action",
        eyebrow: "Section 3 of 3",
        body: `Open the account and set the money rules this week.\n\n- [ ] Gather docs: EIN, formation docs, ID, operating agreement\n- [ ] Compare 2-3 banks on fee schedules (not marketing)\n- [ ] Open business checking + a tax-bucket savings account\n- [ ] Route all music income into the business account\n- [ ] Set your owner-draw schedule (e.g., 1st and 15th)\n- [ ] Automate the 25-30% tax-bucket transfer per deposit\n- [ ] Pick a monthly reconciliation day and calendar it\n\nScenario quiz next.`,
        takeaways: [
          "Docs → compare → open checking + tax savings.",
          "Automate the tax transfer; calendar reconciliation day.",
          "Pay yourself on a schedule, not on impulse.",
        ],
        quiz: [
          {
            q: "A brand pays your LLC $2,500 but asks to send it to your personal Cash App 'to keep it simple.' You:",
            options: [
              "Accept — simpler is better",
              "Decline politely; have them pay the business account so records and shield stay clean",
              "Accept and move it later",
              "Ask for cash instead",
            ],
            answer: 1,
            explanation:
              "Every exception to separation weakens your books and your liability shield. Professional payers pay the business — insist on it.",
          },
          {
            q: "It's the 15th — owner-draw day — but the business account is low after gear purchases. You:",
            options: [
              "Draw anyway; the schedule is sacred",
              "Skip or reduce the draw — draws come from profit, not from the tax bucket or thin air",
              "Borrow from the tax bucket temporarily",
              "Put personal bills on the business card",
            ],
            answer: 1,
            explanation:
              "Owner draws come from actual profit. Raiding the tax bucket or drawing from nothing just moves the crisis around. Adjust the draw to reality.",
          },
          {
            q: "Your friend says business accounts are pointless until you're 'big.' Your response?",
            options: [
              "Agree and wait",
              "The account is what makes you operable as a business — separation from dollar one",
              "Open one but never use it",
              "Only big artists pay taxes",
            ],
            answer: 1,
            explanation:
              "Separation from dollar one means clean history, defensible deductions, and a real shield. 'Wait until you're big' is how artists arrive big with a mess.",
          },
        ],
      },
    ],
  },
  // ------------------------------------------------------- 11. Social media
  {
    slug: "how-to-use-social-media-to-promote-your-music",
    sections: [
      {
        id: "watch",
        title: "Watch the Lesson",
        kind: "video",
        eyebrow: "Section 1 of 3",
        body: `Social media is your distribution channel for attention — free, global, and always on. But posting randomly isn't promotion. This lesson covers the mindset shift: from 'posting content' to building an audience asset you own.\n\nWatch the lesson, lock the takeaways.`,
        takeaways: [
          "Social platforms are rented land — your email list is owned land.",
          "Consistency beats virality: show up on a schedule you can sustain.",
          "Document the journey, don't just announce the product.",
          "Every post should serve discovery, connection, or conversion.",
        ],
        quiz: [
          {
            q: "Why is an email list more valuable than a social following?",
            options: [
              "Email is trendier",
              "You own the list — platforms can throttle or ban your reach anytime",
              "Social followers don't listen to music",
              "Email lists are free to buy",
            ],
            answer: 1,
            explanation:
              "Platforms are rented land: algorithms change, accounts get restricted. An email list is a direct line you control — the asset that survives platform shifts.",
          },
          {
            q: "What does 'document, don't just announce' mean?",
            options: [
              "Never announce releases",
              "Share the process (studio, writing, rehearsals) — not just the finished product",
              "Only post documentaries",
              "Announce everything twice",
            ],
            answer: 1,
            explanation:
              "Process content gives people a reason to follow the journey, not just the drop. Announcements alone train followers to tune out until release day.",
          },
          {
            q: "A sustainable posting schedule is one that is:",
            options: [
              "As frequent as humanly possible until burnout",
              "Consistent and maintainable for months — quality over heroic bursts",
              "Only on release weeks",
              "Determined by whatever's trending",
            ],
            answer: 1,
            explanation:
              "Algorithms and audiences reward consistency. A schedule you abandon in three weeks builds nothing; a modest one you keep for a year builds an audience.",
          },
        ],
      },
      {
        id: "master",
        title: "Know It Cold",
        kind: "lesson",
        eyebrow: "Section 2 of 3",
        body: `## The three jobs of every post\n\n**Discovery:** reach new people (short-form video, trends done your way, collaborations).\n**Connection:** deepen with existing followers (stories, lives, replies, behind-the-scenes).\n**Conversion:** move people to owned assets (pre-saves, email signup, tickets, merch).\n\nIf a post does none of the three, it's noise.\n\n## Platform roles\n\nPick 1-2 primary platforms where your audience actually lives. Short-form video (TikTok/Reels/Shorts) is the discovery engine of this era; Instagram/YouTube deepen; X/Threads converse. Being mediocre on six platforms loses to being great on two.\n\n## The content system\n\nBatch creation beats daily panic. One session → multiple posts: a studio day yields a performance clip, a talking-head tip, a funny moment, and a teaser. Repurpose across platforms natively (don't watermark-cross-post).\n\n## Metrics that matter\n\nSaves, shares, follows, and click-throughs — not just views. A video with 1,000 views and 200 profile visits beats 100,000 passive views for an artist building a career.`,
        takeaways: [
          "Every post: discovery, connection, or conversion — or it's noise.",
          "Go deep on 1-2 platforms instead of thin on six.",
          "Batch-create and repurpose; never watermark-cross-post.",
          "Track saves, shares, follows, click-throughs — not vanity views.",
        ],
        quiz: [
          {
            q: "Your video got 100k views but 3 profile visits and 0 follows. Diagnosis?",
            options: [
              "Massive success — views are everything",
              "Entertaining but not converting: weak hook-to-artist connection",
              "The algorithm hates you",
              "Post more of exactly this",
            ],
            answer: 1,
            explanation:
              "Views without conversion are entertainment, not audience-building. For artists, the metrics that matter are follows, saves, shares, and click-throughs.",
          },
          {
            q: "Why is watermarked cross-posting (TikTok logo on Reels) a bad idea?",
            options: [
              "It's illegal",
              "Platforms deprioritize content with competitor watermarks",
              "Fans love watermarks",
              "It increases reach",
            ],
            answer: 1,
            explanation:
              "Platforms openly downrank videos carrying rival watermarks. Repurpose natively — upload clean versions to each platform.",
          },
          {
            q: "You have 3 hours a week for content. Best allocation?",
            options: [
              "Panic-post daily for 25 minutes",
              "One batch session on your 1-2 primary platforms, scheduled out",
              "Spend it all engaging on six platforms",
              "Wait for inspiration",
            ],
            answer: 1,
            explanation:
              "Batching turns 3 hours into a week of consistent posts on the platforms that matter. Daily panic produces inconsistent quality and burnout.",
          },
        ],
      },
      {
        id: "apply",
        title: "Do It Now",
        kind: "action",
        eyebrow: "Section 3 of 3",
        body: `Build the machine: profiles, system, list.\n\n- [ ] Audit profiles: bio, link, pinned posts, profile photo — consistent everywhere\n- [ ] Choose your 1-2 primary platforms and commit for 90 days\n- [ ] Set a sustainable cadence (e.g., 3-4 posts/week) and batch day\n- [ ] Start your email list: signup link in every bio, offer something (unreleased track, discount)\n- [ ] Film your next studio/rehearsal session with content in mind (horizontal + vertical)\n- [ ] Build a simple content calendar: discovery / connection / conversion rotation\n- [ ] Reply to every comment for the first hour after posting (algorithmic + human win)\n\nScenario quiz next.`,
        takeaways: [
          "Audit once, commit to 1-2 platforms for 90 days.",
          "Email signup in every bio — convert rented reach to owned list.",
          "Batch day + content calendar = consistency without burnout.",
        ],
        quiz: [
          {
            q: "A trend is blowing up but has nothing to do with your music or brand. You:",
            options: [
              "Jump on it — all reach is good reach",
              "Skip it or adapt only if it fits your brand; off-brand virality attracts the wrong audience",
              "Do it ironically",
              "Pay to boost it",
            ],
            answer: 1,
            explanation:
              "Off-brand virality fills your audience with people who don't care about your music. They won't stream, buy, or come to shows — vanity at best, dilution at worst.",
          },
          {
            q: "Your account gets restricted for a week. What's your lifeline?",
            options: [
              "Panic — all audience contact is lost",
              "Your email list: direct contact no platform can throttle",
              "Start a new account immediately",
              "Wait and hope",
            ],
            answer: 1,
            explanation:
              "This is the rented-vs-owned lesson in real life. The email list keeps you in contact when any single platform goes sideways.",
          },
          {
            q: "Best use of the first hour after posting?",
            options: [
              "Watch view counts refresh",
              "Reply to every comment — boosts the algorithm and builds real connection",
              "Immediately post again",
              "Delete and repost if it's slow",
            ],
            answer: 1,
            explanation:
              "Early engagement velocity signals the algorithm, and replies turn viewers into community. It's the highest-ROI hour in content.",
          },
        ],
      },
    ],
  },
  // ------------------------------------------------------- 12. Video content
  {
    slug: "how-to-create-video-content-for-your-music",
    sections: [
      {
        id: "watch",
        title: "Watch the Lesson",
        kind: "video",
        eyebrow: "Section 1 of 3",
        body: `Video is the primary way music gets discovered now. You don't need a film crew — you need a phone, decent light, clear audio, and ideas engineered for the first three seconds.\n\nWatch the lesson, lock the takeaways.`,
        takeaways: [
          "The first 3 seconds decide everything — hook before context.",
          "Good enough gear used consistently beats perfect gear used rarely.",
          "Vertical video is the discovery format; film with it in mind.",
          "One performance can become a week of content with planning.",
        ],
        quiz: [
          {
            q: "What's the most important 3 seconds of your video?",
            options: [
              "The last 3 — the call to action",
              "The first 3 — the hook that stops the scroll",
              "The middle 3 — the climax",
              "They're all equal",
            ],
            answer: 1,
            explanation:
              "No hook, no viewer. The first three seconds decide whether anyone sees the rest — front-load the most compelling moment.",
          },
          {
            q: "You have a phone and $0 budget. Can you make effective music video content?",
            options: [
              "No — you need cinema gear",
              "Yes — phone + good light + clear audio + strong hook beats unused expensive gear",
              "Only lyric videos",
              "Only if you go viral first",
            ],
            answer: 1,
            explanation:
              "Consistency with basic gear outperforms rare 'perfect' production. Light and audio quality matter more than camera price.",
          },
          {
            q: "Why film with vertical in mind even if you also want horizontal?",
            options: [
              "Vertical is the discovery format on TikTok/Reels/Shorts — frame for it first",
              "Horizontal is dead",
              "Platforms reject horizontal",
              "It saves storage",
            ],
            answer: 0,
            explanation:
              "Discovery happens vertically. Framing for vertical first (or shooting both) means your content works where new fans actually find you.",
          },
        ],
      },
      {
        id: "master",
        title: "Know It Cold",
        kind: "lesson",
        eyebrow: "Section 2 of 3",
        body: `## The content stack from one song\n\nOne song → performance video, hook-first teaser, lyric visual, behind-the-scenes, talking-head story of the song, acoustic/alternate version, fan challenge/duet prompt. That's 4-6 weeks of content from a single recording session if you plan the shoot.\n\n## Production minimums\n\n**Light:** face a window or one cheap LED panel. **Audio:** the actual track or a clean live take — never tinny room audio under a performance. **Framing:** eye-level, stable (prop the phone), uncluttered background. **Captions:** burned-in captions lift retention — most viewing is silent-first.\n\n## Hooks that work for musicians\n\nThe coldest open of the chorus, a bold claim ('I wrote this in 20 minutes'), the visual ear-candy moment, the before/after (voice memo → finished track). Pattern interrupts every 2-3 seconds keep thumbs still.\n\n## The pipeline\n\nShoot in batches → edit with templates (consistent fonts/colors = brand) → schedule → engage the first hour. Templates turn editing from a 2-hour ordeal into 20 minutes.`,
        takeaways: [
          "Plan the shoot: one session should yield 4-6 weeks of content.",
          "Minimums: good light, clean audio, stable framing, burned-in captions.",
          "Hook formulas: cold chorus open, bold claim, before/after transformation.",
          "Templates + batching make video sustainable.",
        ],
        quiz: [
          {
            q: "You're shooting a studio performance. How do you maximize content yield?",
            options: [
              "Film one long take and post it whole",
              "Plan multiple formats in one session: performance, teaser, BTS, story, alternate version",
              "Only film the final take",
              "Hire a crew for each format separately",
            ],
            answer: 1,
            explanation:
              "One planned session yields the full stack — performance, teaser, BTS, story. Separate shoots per format waste the scarcest resource: your time.",
          },
          {
            q: "Why do burned-in captions matter?",
            options: [
              "They look professional",
              "Most viewing starts silent — captions retain scrollers who'd otherwise swipe",
              "Platforms require them",
              "They increase file size nicely",
            ],
            answer: 1,
            explanation:
              "Silent-first viewing is the default. No captions = your lyrical content is invisible to the majority of first impressions.",
          },
          {
            q: "Your editing takes 2 hours per video and you're burning out. Fix?",
            options: [
              "Stop making videos",
              "Build templates (fonts, colors, structure) and batch-edit — 20 minutes per video",
              "Hire an editor immediately at any cost",
              "Post unedited clips only",
            ],
            answer: 1,
            explanation:
              "Templates systematize the repetitive 80% of editing. Batching compounds the savings. Sustainability beats perfection.",
          },
        ],
      },
      {
        id: "apply",
        title: "Do It Now",
        kind: "action",
        eyebrow: "Section 3 of 3",
        body: `Set up your video rig and shoot your first batch.\n\n- [ ] Build the minimum rig: phone tripod/prop, light source, clean audio path\n- [ ] Create your edit template: fonts, colors, caption style, end card\n- [ ] Pick your next song and plan 5 formats from one shoot\n- [ ] Write 3 hooks for the teaser (test the coldest chorus open first)\n- [ ] Shoot the batch session — vertical framing first\n- [ ] Edit with templates, add burned-in captions\n- [ ] Schedule the rollout across 2-3 weeks; engage the first hour of each post\n\nScenario quiz next.`,
        takeaways: [
          "Minimum rig + template = sustainable video operation.",
          "5 formats, one shoot, hooks written before filming.",
          "Schedule the rollout; don't dump everything day one.",
        ],
        quiz: [
          {
            q: "You filmed an amazing performance but the audio is tinny room sound. Post it?",
            options: [
              "Yes — performance matters more than audio",
              "No — replace with the clean track/audio first; bad audio kills music content instantly",
              "Post it quietly",
              "Only post the thumbnail",
            ],
            answer: 1,
            explanation:
              "For a musician, audio IS the product. Tinny audio under a performance tells viewers the music isn't worth clean sound. Fix the audio, then post.",
          },
          {
            q: "You have 10 finished videos. Best release strategy?",
            options: [
              "Post all 10 today for maximum impact",
              "Roll out over 2-3 weeks on a schedule — sustained presence beats a one-day spike",
              "Save them all for album day",
              "Post one and delete the rest",
            ],
            answer: 1,
            explanation:
              "A scheduled rollout keeps you in feeds for weeks and gives each video its engagement window. Dumping everything at once wastes 90% of the work.",
          },
          {
            q: "A fan duets your teaser with their own verse. Your move?",
            options: [
              "Ignore it — it's your song",
              "Engage, share, and encourage it — fan participation is the highest form of promotion",
              "Issue a takedown",
              "Ask them to delete it",
            ],
            answer: 1,
            explanation:
              "Duets and challenges are algorithmic gold and community-building. Amplify participators — they're doing your promotion for you, authentically.",
          },
        ],
      },
    ],
  },
  // ------------------------------------------------------- 13. Sync licensing
  {
    slug: "how-to-get-your-music-in-tv-film-and-ads",
    sections: [
      {
        id: "watch",
        title: "Watch the Lesson",
        kind: "video",
        eyebrow: "Section 1 of 3",
        body: `Sync licensing — getting your music placed in TV, film, ads, and games — is one of the highest-paying, most career-accelerating income streams in music. One placement can pay more than a year of streaming.\n\nWatch the lesson, lock the takeaways.`,
        takeaways: [
          "Sync = licensing music to visual media: TV, film, ads, games, trailers.",
          "One placement can out-earn a year of streaming royalties.",
          "Supervisors need: clean rights, quality recordings, and the right versions.",
          "Relationships + persistence beat cold blasts — it's a people business.",
        ],
        quiz: [
          {
            q: "What is sync licensing?",
            options: [
              "Syncing your phone to your studio computer",
              "Licensing your music for use in TV, film, ads, games, and other visual media",
              "Synchronizing backup files",
              "A type of record deal",
            ],
            answer: 1,
            explanation:
              "Sync = your music synchronized to picture. It's a licensing business with upfront fees plus backend royalties — and life-changing paydays.",
          },
          {
            q: "Why can one sync placement out-earn a year of streaming?",
            options: [
              "Streaming doesn't pay at all",
              "Sync pays upfront license fees plus performance royalties — negotiated per placement",
              "Ads always go viral",
              "TV audiences are bigger than Spotify",
            ],
            answer: 1,
            explanation:
              "Sync fees are negotiated per use (hundreds to hundreds of thousands), plus backend PRO royalties each airing. Streaming pays fractions of pennies per play.",
          },
          {
            q: "What do music supervisors need from you before they'll consider your song?",
            options: [
              "Just a link — they'll handle everything",
              "Clean/cleared rights, quality recordings, and usable versions (instrumental, stems)",
              "A large social following",
              "A record deal",
            ],
            answer: 1,
            explanation:
              "Supervisors work on deadlines with legal departments. Uncleared rights or missing versions = instant pass, no matter how good the song.",
          },
        ],
      },
      {
        id: "master",
        title: "Know It Cold",
        kind: "lesson",
        eyebrow: "Section 2 of 3",
        body: `## The two licenses in every sync\n\n**Sync license:** permission to use the composition (from writers/publishers).\n**Master license:** permission to use the recording (from whoever owns the master — often you).\n\nOwning both = one-stop clearance = the fastest yes a supervisor can get. This is a massive competitive advantage for independents.\n\n## Money: fees + backend\n\n**Upfront fee:** negotiated per placement — indie films hundreds, national ads five to six figures.\n**Backend:** PRO performance royalties every time it airs (TV especially).\n**Deal types:** most syncs are non-exclusive — the same song can place many times.\n\n## How supervisors find music\n\nSync agents/reps pitch catalogues, supervisors search libraries and pull from relationships, and briefs go out describing exactly what's needed. Being brief-ready (metadata, versions, one-stop) matters more than being famous.\n\n## The pitch package\n\nPrivate streaming links (never attachments), 2-3 best-fit songs max, one-line descriptions (mood/tempo/comps), your one-stop status, and contact info. Short, targeted, professional.`,
        takeaways: [
          "Every sync needs two licenses: composition (sync) + recording (master).",
          "Owning both = one-stop clearance = fastest yes.",
          "Money = upfront fee + backend PRO royalties; most deals non-exclusive.",
          "Pitch package: private links, 2-3 best-fit songs, one-stop status, contact.",
        ],
        quiz: [
          {
            q: "You own 100% of both the composition and the master. A supervisor wants your song. Why is this powerful?",
            options: [
              "It's not — ownership doesn't matter",
              "One-stop clearance: one call, one signature, fastest possible yes",
              "You can charge double automatically",
              "Supervisors prefer complicated rights",
            ],
            answer: 1,
            explanation:
              "One-stop means the supervisor clears everything with you alone — no publisher chains, no label legal. On deadline-driven productions, that's often the deciding factor.",
          },
          {
            q: "A supervisor emails a brief: 'upbeat indie rock, 120 BPM, male vocal, no profanity, one-stop preferred.' You have a perfect-fit song but with uncleared co-writer splits. You:",
            options: [
              "Pitch it anyway and sort splits later",
              "Don't pitch until splits are cleared — or pitch honestly with the clearance timeline",
              "Send 10 other songs instead",
              "Ignore the brief",
            ],
            answer: 1,
            explanation:
              "Pitching uncleared songs burns supervisor trust — if they bite and legal kills it, you wasted their deadline. Clear first, or be transparent about timing.",
          },
          {
            q: "What's the backend in a sync deal?",
            options: [
              "The instrumental version",
              "PRO performance royalties paid each time the placement airs",
              "The upfront fee",
              "Money paid to your distributor",
            ],
            answer: 1,
            explanation:
              "Backend = performance royalties from your PRO every airing. A TV placement that reruns can pay backend for years — register the cue sheet data with your PRO.",
          },
        ],
      },
      {
        id: "apply",
        title: "Do It Now",
        kind: "action",
        eyebrow: "Section 3 of 3",
        body: `Become sync-ready and start building supervisor relationships.\n\n- [ ] Identify your 5-10 most syncable songs (mood, energy, lyrical universality)\n- [ ] Confirm you can offer one-stop on them (or document exactly who clears what)\n- [ ] Prepare instrumentals, stems, and clean lyric sheets for each\n- [ ] Build your pitch package: private links, one-line descriptions, contact\n- [ ] Research 10 music supervisors / sync agents in your genre lane\n- [ ] Make your catalogue sync-searchable (mood/tempo tags in metadata)\n- [ ] Send 3 targeted pitches this week — fit over volume\n\nScenario quiz next.`,
        takeaways: [
          "Sync-ready = one-stop (or documented clearance) + versions + metadata.",
          "Research 10 supervisors/agents in your lane; pitch fit over volume.",
          "3 targeted pitches this week beats 300 spam emails.",
        ],
        quiz: [
          {
            q: "You have $0 for a sync agent. What's your best first move?",
            options: [
              "Wait until you can afford one",
              "Direct targeted pitching to supervisors + building relationships yourself",
              "Spam every supervisor email you can find",
              "Give up on sync",
            ],
            answer: 1,
            explanation:
              "Many placements start with direct artist-to-supervisor relationships. Targeted, professional, persistent — agents amplify this later, they don't replace it.",
          },
          {
            q: "A brand offers $500 for your song in a national ad, all-in, buyout. You:",
            options: [
              "Accept immediately — $500 is $500",
              "Negotiate: national usage commands far more; know your worth and the usage scope",
              "Decline all brand work on principle",
              "Ask for $501",
            ],
            answer: 1,
            explanation:
              "National ad usage is premium inventory. Understand the scope (term, territory, media) and negotiate — or walk away rather than set a precedent that undervalues your work.",
          },
          {
            q: "Your song placed in an indie film. Months later it airs on streaming. What should you verify?",
            options: [
              "Nothing — the deal is done",
              "That cue sheets were filed so your PRO pays backend royalties",
              "That the director liked it",
              "That you get premiere tickets",
            ],
            answer: 1,
            explanation:
              "Cue sheets are how PROs know your music aired. No cue sheet = no backend. Follow up and confirm filing — it's your money.",
          },
        ],
      },
    ],
  },
  // ------------------------------------------------------- 14. Publishing
  {
    slug: "how-does-music-publishing-work",
    sections: [
      {
        id: "watch",
        title: "Watch the Lesson",
        kind: "video",
        eyebrow: "Section 1 of 3",
        body: `Music publishing is the business of your compositions — the lyrics and melodies you write. While your distributor handles recordings, publishing handles the songwriter side: pitching songs, licensing, and collecting composition royalties worldwide.\n\nWatch the lesson, lock the takeaways.`,
        takeaways: [
          "Publishing = the business of compositions (lyrics + melody), not recordings.",
          "Publishers pitch songs, secure placements, and collect composition royalties.",
          "The publisher's share vs. writer's share: know which is which.",
          "You can self-publish — but then you do the publisher's job.",
        ],
        quiz: [
          {
            q: "What does a music publisher work with?",
            options: [
              "Your master recordings",
              "Your compositions — the underlying songs (lyrics + melody)",
              "Your merch designs",
              "Your social media",
            ],
            answer: 1,
            explanation:
              "Publishing is the composition business. Recordings are the label/distributor side. Two copyrights, two businesses — publishing handles the songwriter's.",
          },
          {
            q: "In a standard publishing deal, what are the 'writer's share' and 'publisher's share'?",
            options: [
              "Two names for the same thing",
              "The composition's royalties split 50/50: writer's share (always yours) and publisher's share (shared with the publisher)",
              "A tax designation",
              "Streaming vs. radio royalties",
            ],
            answer: 1,
            explanation:
              "Composition royalties split into writer's share (50%, always the songwriter's) and publisher's share (50%, split with the publisher per the deal). Never give away your writer's share.",
          },
          {
            q: "What does self-publishing mean in practice?",
            options: [
              "You don't need to collect composition royalties",
              "You keep the publisher's share but must do the admin: registrations, licensing, global collection",
              "It's the same as having a publisher",
              "You can't self-publish legally",
            ],
            answer: 1,
            explanation:
              "Self-publishing keeps the full pie but hands you the whole job: registering works everywhere, pitching, licensing, chasing royalties globally. Many artists use publishing administrators for this.",
          },
        ],
      },
      {
        id: "master",
        title: "Know It Cold",
        kind: "lesson",
        eyebrow: "Section 2 of 3",
        body: `## The composition royalty streams\n\n**Performance:** radio, TV, live, streaming (PROs collect).\n**Mechanical:** reproductions — streams, downloads, physical (publishers/admins + the MLC in the US).\n**Sync:** composition side of film/TV/ad licenses.\n**Print:** sheet music (small but real).\n\nMiss registering with any collector and that stream dries up.\n\n## Deal types\n\n**Full publishing deal:** publisher takes part of the copyright, advances money, actively pitches. Real partnership, real trade.\n**Co-publishing:** you keep more ownership, split the publisher's share.\n**Admin deal:** you keep 100% ownership; the admin takes ~10-20% to handle paperwork and collection. No creative pitching (usually).\n\nMatch the deal to your needs: need money + connections? Full/co-pub. Need admin only? Admin deal.\n\n## The MLC (US)\n\nThe Mechanical Licensing Collective collects US streaming mechanicals. If you self-publish in the US and aren't registered with the MLC, your streaming mechanicals sit unclaimed. Register. It's free.`,
        takeaways: [
          "Four composition streams: performance, mechanical, sync, print.",
          "Deal ladder: full pub → co-pub → admin — match to your needs.",
          "Never give away your writer's share.",
          "US self-publishers: register with the MLC or lose streaming mechanicals.",
        ],
        quiz: [
          {
            q: "You self-publish in the US and never registered with the MLC. What happens to your streaming mechanical royalties?",
            options: [
              "Your distributor collects them automatically",
              "They sit unclaimed — the MLC can't pay someone who isn't registered",
              "They go to your PRO",
              "They disappear after 30 days",
            ],
            answer: 1,
            explanation:
              "The MLC holds unclaimed mechanicals, but can't pay you without registration. Free to register, costly to skip.",
          },
          {
            q: "A publisher offers you a full deal with an advance. What's the advance really?",
            options: [
              "Free money",
              "A recoupable loan against your future royalties",
              "A signing bonus you keep no matter what",
              "Payment for your masters",
            ],
            answer: 1,
            explanation:
              "Advances recoup from your royalties before you see another dollar. It's leverage and runway — not a gift. Read the recoupment terms.",
          },
          {
            q: "You only need help with paperwork and global collection — no pitching, no advance. Best fit?",
            options: [
              "Full publishing deal",
              "Admin deal — keep 100% ownership, pay ~10-20% for administration",
              "Sell your catalogue",
              "Do nothing",
            ],
            answer: 1,
            explanation:
              "Admin deals are built exactly for this: you keep ownership, they handle registration and collection for a cut. Don't trade copyright for admin work.",
          },
        ],
      },
      {
        id: "apply",
        title: "Do It Now",
        kind: "action",
        eyebrow: "Section 3 of 3",
        body: `Lock down your publishing — most independents are leaking here.\n\n- [ ] Confirm every released song is registered with your PRO (writer + publisher sides)\n- [ ] US: register as a songwriter with the MLC (free)\n- [ ] Decide: self-publish + admin, or pursue pub deals — pick a lane\n- [ ] If self-publishing: set up your publishing entity with your PRO\n- [ ] Audit: any songs earning composition royalties you're not collecting?\n- [ ] Catalogue check: splits documented on every song (publishing runs on splits)\n- [ ] If considering deals: get an entertainment attorney before signing anything\n\nScenario quiz next.`,
        takeaways: [
          "PRO (both sides) + MLC = the self-publisher's collection baseline.",
          "Pick your lane: self-publish + admin vs. pursuing deals.",
          "Entertainment attorney before any publishing signature.",
        ],
        quiz: [
          {
            q: "Your songs stream well but you've only registered the writer side with your PRO. What's missing?",
            options: [
              "Nothing — writer side covers everything",
              "The publisher's share: register a publishing entity or it goes unclaimed",
              "More streams",
              "A new PRO",
            ],
            answer: 1,
            explanation:
              "The publisher's share needs a publisher entity — even if it's your own. Writer-side-only registration leaves half the performance money on the table.",
          },
          {
            q: "A 'publisher' wants 50% of your copyright but offers no advance, no pitching, just 'administration.' You:",
            options: [
              "Sign — 50% is standard",
              "Walk away — that's an admin job priced as a full pub deal; get an admin deal instead",
              "Sign but complain later",
              "Offer them 75%",
            ],
            answer: 1,
            explanation:
              "Copyright share without advance, pitching, or connections is all cost, no benefit. Admin work gets admin pricing (~10-20%), not half your copyright.",
          },
          {
            q: "Two years from now your songs are earning steady composition royalties. What did doing this course's checklist buy you?",
            options: [
              "Nothing — royalties arrive automatically",
              "Every stream captured: PRO + MLC + splits clean = no black-box leakage",
              "A record deal",
              "Fame",
            ],
            answer: 1,
            explanation:
              "Registration is what converts earnings into payments. The checklist closes the leaks — unregistered works, missing publisher sides, unclaimed mechanicals.",
          },
        ],
      },
    ],
  },
  // ------------------------------------------------------- 15. EPKs
  {
    slug: "how-to-make-an-epk",
    sections: [
      {
        id: "watch",
        title: "Watch the Lesson",
        kind: "video",
        eyebrow: "Section 1 of 3",
        body: `An EPK (Electronic Press Kit) is your professional one-pager for the industry — bookers, press, playlisters, and brands. When someone asks 'send me your stuff,' the EPK is the answer. No EPK = you look unprepared.\n\nWatch the lesson, lock the takeaways.`,
        takeaways: [
          "An EPK is your industry one-pager: music, bio, photos, stats, contact.",
          "It's what you send when anyone asks for 'your stuff.'",
          "One link, always current — never a stale PDF from 2022.",
          "Tailor the emphasis per recipient: bookers, press, brands want different things.",
        ],
        quiz: [
          {
            q: "What is an EPK?",
            options: [
              "A type of music file",
              "An Electronic Press Kit — your professional one-link summary for industry",
              "A streaming playlist",
              "A record label contract",
            ],
            answer: 1,
            explanation:
              "The EPK is the industry-standard answer to 'send me your stuff': music, bio, photos, stats, contact — one link, always current.",
          },
          {
            q: "A booker asks for your stuff and you send five separate links and a bio in the email body. Problem?",
            options: [
              "No problem — more links is better",
              "Friction: busy bookers want one link with everything organized",
              "Bookers love long emails",
              "It shows you're thorough",
            ],
            answer: 1,
            explanation:
              "Industry people triage fast. One organized link respects their time; a scavenger hunt gets your email closed.",
          },
          {
            q: "Why should an EPK be a live link rather than a PDF?",
            options: [
              "PDFs are illegal",
              "A live link stays current — stats, releases, and photos update without resending",
              "Links are prettier",
              "PDFs can't hold music",
            ],
            answer: 1,
            explanation:
              "Your numbers and releases change monthly. A live EPK is always accurate; a PDF is stale the day after you send it.",
          },
        ],
      },
      {
        id: "master",
        title: "Know It Cold",
        kind: "lesson",
        eyebrow: "Section 2 of 3",
        body: `## The EPK anatomy\n\n1. **Music:** 2-3 best tracks, playable instantly (embedded players, not downloads).\n2. **Bio:** short version (100 words) + long version. Third person. No hype adjectives — facts.\n3. **Photos:** high-res press shots, landscape + portrait. Downloadable.\n4. **Video:** best live clip or music video.\n5. **Stats:** streams, followers, notable placements — honest numbers.\n6. **Press:** quotes and logos, if any.\n7. **Tour/dates:** upcoming shows.\n8. **Contact:** booking, press, management — real emails that get answered.\n\n## The bio rules\n\nLead with what's true and interesting: sound, story, traction. Cut 'passionate,' 'unique,' 'up-and-coming.' If every artist could claim it, it says nothing.\n\n## Tailoring\n\nBookers: live video + draw history + stage plot. Press: story angles + quotes + photos. Brands: audience demographics + engagement + past partnerships. One EPK, emphasize per send with a short tailored note.`,
        takeaways: [
          "EPK anatomy: music, bio (short+long), photos, video, stats, press, dates, contact.",
          "Bio: facts over hype adjectives, third person.",
          "Tailor the emphasis per recipient with a short note.",
          "Every contact listed must actually get answered.",
        ],
        quiz: [
          {
            q: "Your bio says you're a 'passionate, unique, up-and-coming artist.' What's wrong?",
            options: [
              "Nothing — that's standard",
              "Hype adjectives every artist uses say nothing; replace with facts: sound, story, traction",
              "It's too short",
              "Bios should be in first person",
            ],
            answer: 1,
            explanation:
              "If every artist could claim it, it differentiates nothing. Facts — your sound, your story, your real numbers — are what bookers and press use.",
          },
          {
            q: "You're pitching a festival booker vs. a brand partnership. What changes?",
            options: [
              "Nothing — same send",
              "Emphasis: booker gets live video + draw history; brand gets demographics + engagement",
              "Send the booker your merch store",
              "Send the brand your lyrics",
            ],
            answer: 1,
            explanation:
              "Same EPK, tailored note and emphasis. Bookers buy live performance; brands buy audience. Speak to what each one is actually buying.",
          },
          {
            q: "Your EPK lists a booking email nobody checks. Consequence?",
            options: [
              "None — it's just for show",
              "Missed opportunities: the EPK's whole job is converting interest into contact",
              "It looks mysterious",
              "Bookers prefer DMs anyway",
            ],
            answer: 1,
            explanation:
              "An EPK converts interest to conversation. A dead contact kills the conversion at the finish line — list only emails that get answered fast.",
          },
        ],
      },
      {
        id: "apply",
        title: "Do It Now",
        kind: "action",
        eyebrow: "Section 3 of 3",
        body: `Build the EPK this weekend.\n\n- [ ] Gather assets: 2-3 best tracks, press photos (hi-res), best live video\n- [ ] Write the bio: 100-word version + long version, third person, facts only\n- [ ] Compile honest stats: streams, followers, placements, press quotes\n- [ ] Build the page: one link (your site, or a dedicated EPK builder)\n- [ ] Add working contact emails for booking / press\n- [ ] Write 3 tailored intro notes: booker, press, brand versions\n- [ ] Test it: send to a friend in the industry, ask what confused them\n\nScenario quiz next.`,
        takeaways: [
          "Assets → bio → stats → one live link.",
          "3 tailored intro notes ready to send.",
          "Test with an industry friend before real sends.",
        ],
        quiz: [
          {
            q: "A playlist curator asks for your stuff. Your EPK link is from 18 months ago with old stats. You:",
            options: [
              "Send it — it's fine",
              "Update the EPK first (current stats, latest release), then send",
              "Send the old one plus a correction email",
              "Don't send anything",
            ],
            answer: 1,
            explanation:
              "Stale numbers undermine you — especially if you've grown. The live-link format exists so updating takes minutes. Update, then send.",
          },
          {
            q: "You have zero press quotes and 200 monthly listeners. What goes in the EPK?",
            options: [
              "Make up quotes and inflate numbers",
              "Honest numbers, strong music, great photos — traction sections grow with you",
              "Skip the EPK until you're bigger",
              "Only include the bio",
            ],
            answer: 1,
            explanation:
              "Honesty compounds; fabrication detonates. A clean, professional EPK with real (small) numbers beats no EPK — and beats a lying one by miles.",
          },
          {
            q: "After building your EPK, what's the highest-leverage next step?",
            options: [
              "Admire it privately",
              "Actually send it: 10 targeted pitches with tailored notes this week",
              "Redesign it monthly",
              "Post the link once on social",
            ],
            answer: 1,
            explanation:
              "The EPK is a tool, not a trophy. Ten targeted sends with tailored notes turn the asset into opportunities.",
          },
        ],
      },
    ],
  },
  // ------------------------------------------------------- 16. Touring
  {
    slug: "how-to-book-your-first-tour",
    sections: [
      {
        id: "watch",
        title: "Watch the Lesson",
        kind: "video",
        eyebrow: "Section 1 of 3",
        body: `Touring is where independent artists build real fans and real revenue — but your first tour isn't a bus and arenas. It's smart routing, realistic guarantees, and shows that don't lose money.\n\nWatch the lesson, lock the takeaways.`,
        takeaways: [
          "Your first tour: smart routing over glamour — cluster dates geographically.",
          "Every show needs a budget: guarantee vs. costs, know your break-even.",
          "Promote each market like a local — the venue won't do it all.",
          "Merch is often the most profitable part of the night.",
        ],
        quiz: [
          {
            q: "What's the smartest routing principle for a first tour?",
            options: [
              "Play the biggest cities regardless of distance",
              "Cluster dates geographically to minimize travel costs and dead days",
              "One show per month in random cities",
              "Only play your hometown repeatedly",
            ],
            answer: 1,
            explanation:
              "Travel is the biggest tour cost. Geographic clusters turn driving days into profit instead of overhead — routing is a financial decision.",
          },
          {
            q: "Before accepting a show offer, what must you know?",
            options: [
              "Just the date",
              "The full economics: guarantee/door split vs. travel, lodging, and promo costs — your break-even",
              "The venue's Instagram",
              "What the headliner eats",
            ],
            answer: 1,
            explanation:
              "Every show is a P&L. Know the guarantee, the costs, and the break-even before you say yes — 'exposure' doesn't pay for gas.",
          },
          {
            q: "Why is merch often the most profitable part of a show night?",
            options: [
              "Fans feel guilty",
              "High margins, no middleman, sold at peak emotional connection right after your set",
              "Venues require it",
              "It's tax-free",
            ],
            answer: 1,
            explanation:
              "Merch margins dwarf performance pay for most developing artists, and the post-set moment is peak buying intent. No merch table = leaving the night's best money behind.",
          },
        ],
      },
      {
        id: "master",
        title: "Know It Cold",
        kind: "lesson",
        eyebrow: "Section 2 of 3",
        body: `## The booking email\n\nSubject: who you are + date ask. Body: 3 lines — who (with EPK link), what you draw (honest numbers), what you're asking (date range, format). Attach: stage plot + input list. Bookers skim; make skimming easy.\n\n## Deal structures\n\n**Guarantee:** flat fee, venue takes the risk. **Door split:** you share ticket revenue, you share the risk. **Guarantee vs. percentage:** you get whichever is higher. As a developing artist, take guarantees when offered; negotiate door splits with realistic expectations.\n\n## The advancing habit\n\nOne week out, confirm with every venue: load-in time, soundcheck, set length, payment method/timing, parking, wifi password. Most tour disasters are communication failures, not talent failures.\n\n## Promote like a local\n\nThe venue's promo helps, but your show is your responsibility: local playlisters, local press, local creators, geo-targeted posts, and personally inviting people. A half-empty room is usually a promo failure, not a talent verdict.`,
        takeaways: [
          "Booking email: 3 lines + EPK link + stage plot. Make skimming easy.",
          "Know the deal structures: guarantee, door split, guarantee vs. percentage.",
          "Advance every show one week out — confirm everything in writing.",
          "Your show, your promo responsibility — promote like a local in each market.",
        ],
        quiz: [
          {
            q: "A venue offers $200 guarantee vs. 70% of the door. 50 people at $10 = $500 door. You get:",
            options: [
              "$200",
              "$350 (70% of $500 — the higher amount)",
              "$500",
              "Whichever the venue prefers",
            ],
            answer: 1,
            explanation:
              "Guarantee vs. percentage pays whichever is higher: 70% of $500 = $350 > $200. Know the math before you choose your deal structure.",
          },
          {
            q: "It's the day of the show and the venue 'forgot' your soundcheck time. Root cause?",
            options: [
              "Bad luck",
              "You didn't advance the show — confirmations in writing one week out prevent this",
              "Venues are unprofessional",
              "Soundchecks don't matter",
            ],
            answer: 1,
            explanation:
              "Advancing exists precisely for this. Written confirmation of load-in, soundcheck, set times, and payment turns 'forgot' into 'confirmed.'",
          },
          {
            q: "Your show drew 30 people in a 200-cap room. Most likely explanation?",
            options: [
              "Your music isn't good enough",
              "Promo failure — you relied on the venue and didn't promote like a local",
              "Wrong night of the week",
              "The room was too big",
            ],
            answer: 1,
            explanation:
              "Developing artists own their draw. Local outreach — creators, press, geo-targeted content, personal invites — is what fills rooms at this stage.",
          },
        ],
      },
      {
        id: "apply",
        title: "Do It Now",
        kind: "action",
        eyebrow: "Section 3 of 3",
        body: `Book the run. Start with a weekend, not a month.\n\n- [ ] Pick 3-5 cities within driving distance — cluster them\n- [ ] Build your venue target list (right size: 50-150 cap rooms)\n- [ ] Write your booking email template (3 lines + EPK + stage plot)\n- [ ] Send 10 booking emails with date ranges\n- [ ] Budget each potential show: guarantee vs. realistic costs\n- [ ] Prep merch: designs, inventory, pricing, card reader\n- [ ] Build the per-market promo checklist (local press, creators, geo posts)\n\nScenario quiz next.`,
        takeaways: [
          "Start with a drivable weekend run, 50-150 cap rooms.",
          "10 booking emails out before you optimize anything.",
          "Merch + per-market promo checklist ready before the first show.",
        ],
        quiz: [
          {
            q: "Two venues reply: Venue A offers $300 guarantee, 4 hours away. Venue B offers door split, 30 min away, you reliably draw 40 locals at $15. Which is likely better?",
            options: [
              "Venue A — guarantees are always better",
              "Venue B — 40 × $15 = $600 gross, near-zero travel, likely higher net",
              "Neither — wait for bigger offers",
              "Both are bad",
            ],
            answer: 1,
            explanation:
              "Do the full math: B's gross crushes A's guarantee with minimal costs. Guarantees aren't automatically better — net profit per show is the metric.",
          },
          {
            q: "A venue asks for your stage plot and input list and you don't have them. You:",
            options: [
              "Tell them you'll figure it out at soundcheck",
              "Make them this week — one page each, standard format; every professional artist has them",
              "Say you don't use a stage plot",
              "Cancel the show",
            ],
            answer: 1,
            explanation:
              "Stage plot + input list are basic professional documents. Making them once serves every show forever — not having them signals amateur hour.",
          },
          {
            q: "After your first 4-show run, what's the most valuable thing to review?",
            options: [
              "How fun it was",
              "The numbers: profit/loss per show, merch per head, what promo actually moved tickets",
              "Your outfit choices",
              "The green room snacks",
            ],
            answer: 1,
            explanation:
              "Per-show P&L, merch per head, and promo attribution turn a fun weekend into a repeatable business. Review the numbers, then route the next run smarter.",
          },
        ],
      },
    ],
  },
  // ------------------------------------------------------- 17. Beat selling
  {
    slug: "how-to-sell-beats-online",
    sections: [
      {
        id: "watch",
        title: "Watch the Lesson",
        kind: "video",
        eyebrow: "Section 1 of 3",
        body: `Selling beats online is one of the most accessible music businesses: make beats, list them on a beat store, license them to artists worldwide while you sleep. But the producers who win treat it as a business, not a hobby with a upload button.\n\nWatch the lesson, lock the takeaways.`,
        takeaways: [
          "You're selling licenses, not beats — understand what each license grants.",
          "Volume + consistency: catalogues win, singles don't.",
          "Your beat store is a storefront: branding, previews, and checkout matter.",
          "Type beats are discovery — originality is retention.",
        ],
        quiz: [
          {
            q: "When you 'sell a beat' online, what are you actually selling?",
            options: [
              "The beat itself, always with full ownership transfer",
              "A license — permission to use the beat under specific terms",
              "Your producer tag",
              "A record deal",
            ],
            answer: 1,
            explanation:
              "Most beat sales are licenses (lease, premium, unlimited, exclusive) — each grants different rights. Ownership transfer only happens with exclusive/stated buyout terms.",
          },
          {
            q: "Why do catalogues beat single uploads in beat selling?",
            options: [
              "Platforms require 100 beats minimum",
              "More inventory = more discovery chances + more licensing options per visitor",
              "Quality doesn't matter",
              "Singles are illegal",
            ],
            answer: 1,
            explanation:
              "Every beat is a lottery ticket for discovery, and visitors who like one beat browse the catalogue. Volume compounds — one beat can't compound.",
          },
          {
            q: "'Type beats' (e.g., 'Drake type beat') are best understood as:",
            options: [
              "Your permanent artistic identity",
              "A discovery tool — the search term artists use; originality keeps them",
              "Copyright infringement",
              "A scam",
            ],
            answer: 1,
            explanation:
              "Type-beat naming matches how artists search — it's SEO. But producers who only imitate stay replaceable; a recognizable sound retains buyers.",
          },
        ],
      },
      {
        id: "master",
        title: "Know It Cold",
        kind: "lesson",
        eyebrow: "Section 2 of 3",
        body: `## License tiers, decoded\n\n**Basic/MP3 lease:** cheapest, MP3 only, limited streams/sales, you keep selling it to others.\n**Premium/WAV lease:** higher quality, bigger limits, still non-exclusive.\n**Unlimited lease:** no caps on streams/sales, still non-exclusive.\n**Exclusive:** one buyer, you retire the beat (track-outs/stems included). Price it like the asset it is.\n\nNon-exclusive licenses can sell the same beat many times — that's the compounding engine.\n\n## The storefront\n\nBranding that looks professional, tagged previews (protect the product), instant delivery (automation = sales while you sleep), and clear license terms written in plain language. Confusion at checkout kills sales.\n\n## Pricing psychology\n\nPrice tiers ladder buyers up: an affordable entry lease, a mid-tier most buy, a premium exclusive. Underpricing signals low quality; overpricing with no catalogue signals delusion. Research your lane, then commit.\n\n## The splits conversation\n\nLeases should state publishing splits for the underlying composition. If an artist blows up on your leased beat, the paperwork decides who earns what — write it before the money exists.`,
        takeaways: [
          "License ladder: MP3 lease → WAV → unlimited → exclusive. Know each tier's terms.",
          "Non-exclusive = sell the same beat repeatedly = compounding.",
          "Storefront: tagged previews, instant delivery, plain-language terms.",
          "Put publishing splits in writing before anyone blows up.",
        ],
        quiz: [
          {
            q: "An artist buys a basic MP3 lease, then the song blows up past the lease's stream limit. What happens?",
            options: [
              "Nothing — leases are just suggestions",
              "They owe an upgrade per the license terms — this is why limits exist in writing",
              "You lose all rights",
              "The song gets taken down automatically",
            ],
            answer: 1,
            explanation:
              "Lease limits are contractual. Exceeding them triggers the upgrade obligation — but only if your terms are written clearly and you enforce them.",
          },
          {
            q: "Why do tagged previews matter?",
            options: [
              "They sound cool",
              "They protect the product: buyers can't just rip the preview instead of licensing",
              "Tags increase audio quality",
              "Platforms require them",
            ],
            answer: 1,
            explanation:
              "Untagged previews are free beats with extra steps. Tags protect the inventory while still letting artists evaluate the sound.",
          },
          {
            q: "You sell an exclusive license. What must happen to that beat?",
            options: [
              "Keep selling leases quietly",
              "Retire it: remove from the store, stop licensing it — exclusivity is the product",
              "Raise the lease prices",
              "Nothing changes",
            ],
            answer: 1,
            explanation:
              "Exclusivity is what the buyer paid for. Continuing to sell it is breach — and reputation death in producer communities.",
          },
        ],
      },
      {
        id: "apply",
        title: "Do It Now",
        kind: "action",
        eyebrow: "Section 3 of 3",
        body: `Open the store. Start selling this month.\n\n- [ ] Choose your platform: BeatStars, Airbit, or your own site — pick one and commit\n- [ ] Write your license terms in plain language (all 4 tiers)\n- [ ] Upload your first 10 beats: tagged previews, good titles, type-beat SEO\n- [ ] Set tiered pricing after researching your lane\n- [ ] Set up instant delivery + payment processing\n- [ ] Define your publishing split terms for leases\n- [ ] Content plan: beat-making videos are your best marketing (see the video course)\n\nScenario quiz next — then you're done with all 17 courses.`,
        takeaways: [
          "Pick one platform, write plain-language terms, upload 10 beats.",
          "Tiered pricing researched from your lane, not guessed.",
          "Beat-making content markets the store for free.",
        ],
        quiz: [
          {
            q: "Your first 10 beats are up but zero sales after a month. First diagnosis?",
            options: [
              "Your beats are bad — quit",
              "Traffic and catalogue size: 10 beats with no marketing is invisible; make content, grow the catalogue",
              "Raise prices immediately",
              "Delete the store",
            ],
            answer: 1,
            explanation:
              "No traffic + tiny catalogue = no sales, regardless of quality. Beat-making videos drive free traffic; catalogue growth compounds discovery.",
          },
          {
            q: "An artist wants an exclusive but haggles it down to lease price. You:",
            options: [
              "Accept — a sale is a sale",
              "Hold the line: exclusivity retires the asset forever; discounting it destroys your pricing",
              "Give it free for exposure",
              "Sell them two leases instead",
            ],
            answer: 1,
            explanation:
              "Exclusive at lease price sells a lifetime asset for a rental fee — and teaches the market your prices are fiction. Price integrity is the business.",
          },
          {
            q: "A leased beat you sold non-exclusively lands a major placement. What protects your backend?",
            options: [
              "Nothing — leases have no backend",
              "The publishing splits and PRO registration you set up before the money existed",
              "Hope the artist is generous",
              "Your distributor",
            ],
            answer: 1,
            explanation:
              "Written splits + PRO/MLC registration done early are what convert a placement into your royalties. Paperwork before money — always.",
          },
        ],
      },
    ],
  },
];

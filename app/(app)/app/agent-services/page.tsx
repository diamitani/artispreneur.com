import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";

export const metadata: Metadata = {
  title: "Services",
  description: "Every artist-development service the agent runs. Launch any of them in chat.",
};

interface Service {
  name: string;
  blurb: string;
  seed: string;
}

interface Department {
  name: string;
  services: Service[];
}

const DEPARTMENTS: Department[] = [
  {
    name: "EPK",
    services: [
      {
        name: "EPK Builder",
        blurb: "One-sheet, tech rider, and focus track. A booker-ready press kit.",
        seed: "Build my EPK: a one-sheet, a tech rider, and help me pick my focus track. Ask me for my artist name, genre, and links first.",
      },
      {
        name: "Bio Writer",
        blurb: "Spotify, press, and IG lengths. One story, every format.",
        seed: "Write my artist bio in three lengths: a one-line tagline, a 150-word Spotify bio, and a 300-word press bio. Ask me for my artist name, genre, and biggest credits first.",
      },
    ],
  },
  {
    name: "Release & distribution",
    services: [
      {
        name: "Release Engine",
        blurb: "Rollout plan plus a drop-week checklist that actually ships.",
        seed: "Build me a release rollout plan for my next single: a 4-week timeline, a drop-week checklist, and what to post each day. Ask me for the release date and genre first.",
      },
      {
        name: "Distribution Setup",
        blurb: "Pick the right distributor and get the release live everywhere.",
        seed: "Walk me through distribution setup for my next release: which distributor fits my situation, what metadata I need ready, and the timeline. Ask me about my catalog size and budget first.",
      },
      {
        name: "Royalty Registration",
        blurb: "ASCAP/BMI/SESAC walkthrough. Claim every dollar.",
        seed: "Walk me through royalty registration: PRO, SoundExchange, and publishing. What to register, in what order, and what I'll need. Ask me where I'm based and whether I've registered anywhere yet.",
      },
      {
        name: "Release Budget Planner",
        blurb: "Real numbers for the rollout. Spend where it counts.",
        seed: "Help me budget my next release: distribution, promo, visuals, and PR. Ask me for my total budget and release date first.",
      },
    ],
  },
  {
    name: "Business & legal",
    services: [
      {
        name: "Artist Business Plan",
        blurb: "The business behind the music, on one page.",
        seed: "Help me write a one-page artist business plan: revenue streams, costs, and 12-month goals. Ask me where I am now first.",
      },
      {
        name: "Contract Assistant",
        blurb: "Split sheets, collab agreements, fair-terms review.",
        seed: "I need help with a music contract. Explain the key terms I should look for and review fair vs. red-flag language. Ask me what kind of agreement it is first. (General info only, not legal advice.)",
      },
      {
        name: "Resource Hub",
        blurb: "The guides, forms, and checklists in one place.",
        seed: "Point me to the right resources for where I am as an artist: business setup, royalties, and release checklists. Ask me what stage I'm at first.",
      },
    ],
  },
  {
    name: "Promotion & PR",
    services: [
      {
        name: "Campaign Architect",
        blurb: "A promo campaign with a beginning, middle, and payoff.",
        seed: "Design a promo campaign for my upcoming release: phases, content pillars, and timeline. Ask me for the release date and my main platforms first.",
      },
      {
        name: "Press Outreach",
        blurb: "Who to pitch, what to send, when to follow up.",
        seed: "Build me a press outreach plan: which outlets and playlists to target, a pitch email, and follow-up timing. Ask me for my genre and release date first.",
      },
      {
        name: "Email Engine",
        blurb: "Newsletters your fans actually open.",
        seed: "Help me start my artist newsletter: platform pick, welcome sequence, and a content calendar. Ask me about my audience size first.",
      },
      {
        name: "Music Biz Digest",
        blurb: "What changed this week, and what it means for you.",
        seed: "Catch me up on the music business this week: the important headlines and what they mean for an independent artist like me.",
      },
    ],
  },
  {
    name: "Booking & touring",
    services: [
      {
        name: "Venue Finder",
        blurb: "Bookable rooms at your level, plus the pitch.",
        seed: "Help me find venues to pitch: what size rooms to target, how to find bookers, and a pitch email template. Ask me for my city and draw size first.",
      },
      {
        name: "Tour Planner",
        blurb: "Routing, budgets, and logistics for the road.",
        seed: "Help me plan a short tour: routing logic, budget math, and what to lock in first. Ask me for my home city, radius, and band size first.",
      },
      {
        name: "Open Mic Finder",
        blurb: "Rooms to sharpen the set and meet the scene.",
        seed: "Help me find open mics and jam nights near me to test new material. Ask me for my city first.",
      },
      {
        name: "Showcase Finder",
        blurb: "Showcases worth your time, and how to get on them.",
        seed: "Help me find showcases and industry events worth applying to, and how to make the application stand out. Ask me for my genre and city first.",
      },
    ],
  },
  {
    name: "Sync & licensing",
    services: [
      {
        name: "Sync Licensing Guide",
        blurb: "Get your music into film, TV, ads, and games.",
        seed: "Teach me sync licensing from zero: how it works, what supervisors want, and how to pitch. Ask me about my catalog first.",
      },
      {
        name: "Licensing Desk",
        blurb: "Beat leases, sample clearance, usage terms.",
        seed: "Help me with a licensing question: beat leases, sample clearance, or usage terms. Ask me for the specifics first. (General info only, not legal advice.)",
      },
    ],
  },
  {
    name: "Content & creation",
    services: [
      {
        name: "Songwriting Partner",
        blurb: "Hooks, verses, and structure. A second brain in the session.",
        seed: "Be my songwriting partner: help me develop this idea. Ask me for the concept, genre, and what I have so far.",
      },
      {
        name: "Video Concept Studio",
        blurb: "Treatments and shot lists for music videos.",
        seed: "Develop a music video concept for my song: treatment, visual references, and a shot list. Ask me for the song theme and budget range first.",
      },
      {
        name: "Visual Content Engine",
        blurb: "A month of social content from one release.",
        seed: "Build me a content plan: 30 days of posts from my upcoming release: formats, hooks, and cadence. Ask me for my platforms first.",
      },
      {
        name: "YouTube Publisher",
        blurb: "Titles, descriptions, and schedules that get watched.",
        seed: "Help me publish on YouTube properly: title, description, tags, and release cadence for my next video. Ask me what the video is first.",
      },
    ],
  },
  {
    name: "Outreach",
    services: [
      {
        name: "Pitch Sequences",
        blurb: "Multi-touch pitches for press, playlists, and brands.",
        seed: "Write me a pitch sequence: first touch plus two follow-ups for my release. Ask me who I'm pitching and what the release is first.",
      },
      {
        name: "DM Playbooks",
        blurb: "Cold DMs that get replies, not blocks.",
        seed: "Write me a DM playbook for reaching out to collaborators and curators: openers, follow-ups, and what not to do. Ask me who I'm targeting first.",
      },
      {
        name: "Target Finder",
        blurb: "Build the hit list, then work it.",
        seed: "Help me build a target list for my outreach: playlists, press, or collaborators in my lane. Ask me for my genre and goals first.",
      },
    ],
  },
];

export default function ServicesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <header className="mb-10">
        <h1 className="font-display text-3xl sm:text-4xl">Services</h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-soft">
          Every service the agent runs. Pick one and it opens in chat, briefed and ready.
        </p>
      </header>

      <div className="space-y-12">
        {DEPARTMENTS.map((dept) => (
          <section key={dept.name}>
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-faint">
              {dept.name}
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {dept.services.map((s) => (
                <Link
                  key={s.name}
                  href={`/app?seed=${encodeURIComponent(s.seed)}`}
                  className="group rounded-ap border border-line bg-elevated p-5 shadow-ap transition hover:border-brand/60"
                >
                  <h3 className="font-semibold text-ink group-hover:text-brand">{s.name}</h3>
                  <p className="mt-1 text-sm text-ink-soft">{s.blurb}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-ink-faint transition group-hover:text-brand">
                    Launch in chat <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

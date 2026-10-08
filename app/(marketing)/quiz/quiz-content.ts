/**
 * Quiz funnel content for /quiz — the All-Access intake flow.
 * Hook -> 7 one-tap questions -> personalized mirror -> method -> pricing.
 */

export interface QuizOption {
  id: string;
  label: string;
  sub: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: QuizOption[];
}

export type Answers = Record<string, string>;

export const QUESTIONS: QuizQuestion[] = [
  {
    id: "stage",
    question: "Where are you right now?",
    options: [
      { id: "writing", label: "Still writing & recording", sub: "The music comes first." },
      { id: "releasing", label: "Releasing independently", sub: "Putting music out yourself." },
      { id: "performing", label: "Performing & gigging", sub: "Playing out, building a crowd." },
      { id: "catalog", label: "Sitting on a catalog", sub: "Music's done — business isn't." },
    ],
  },
  {
    id: "timeEater",
    question: "What eats most of your week that ISN'T music?",
    options: [
      { id: "admin", label: "Paperwork & admin", sub: "EINs, LLCs, forms, inboxes." },
      { id: "booking", label: "Booking & outreach", sub: "Chasing venues and contacts." },
      { id: "marketing", label: "Marketing & content", sub: "Posting into the void." },
      { id: "money", label: "Money, splits & royalties", sub: "Who owes me what?" },
    ],
  },
  {
    id: "bottleneck",
    question: "What's your biggest bottleneck right now?",
    options: [
      { id: "heard", label: "Getting heard", sub: "The music's good. Nobody knows." },
      { id: "paid", label: "Getting paid", sub: "Streams and gigs aren't turning into income." },
      { id: "organized", label: "Getting organized", sub: "The business is running me." },
      { id: "booked", label: "Getting booked", sub: "No pipeline of gigs." },
    ],
  },
  {
    id: "tried",
    question: "What have you already tried?",
    options: [
      { id: "diy", label: "DIY tools & spreadsheets", sub: "Pieced it together myself." },
      { id: "courses", label: "Courses & YouTube", sub: "Learned a lot. Applied little." },
      { id: "manager", label: "A manager or consultant", sub: "Expensive — or gone." },
      { id: "grinding", label: "Nothing yet — just grinding", sub: "Head down, figuring it out." },
    ],
  },
  {
    id: "royalty",
    question: "How are your royalties handled?",
    options: [
      { id: "collecting", label: "PRO registered, collecting", sub: "ASCAP / BMI / SESAC — money's coming in." },
      { id: "unsure", label: "Registered, not sure it's right", sub: "Something's probably leaking." },
      { id: "notyet", label: "Not registered yet", sub: "It's on the list." },
      { id: "whatpro", label: "What's a PRO?", sub: "No shame. Most artists start here." },
    ],
  },
  {
    id: "catalog",
    question: "How much music is sitting under-monetized?",
    options: [
      { id: "starting", label: "Just getting started", sub: "Building the foundation right." },
      { id: "few", label: "A few tracks", sub: "Released, under-earning." },
      { id: "album", label: "An EP / album's worth", sub: "A body of work, no system." },
      { id: "fullcatalog", label: "A full catalog", sub: "Years of work, leaking money." },
    ],
  },
  {
    id: "valueAnchor",
    question: "What would ONE properly set-up release be worth to you?",
    options: [
      { id: "u100", label: "Under $100", sub: "Every dollar counts right now." },
      { id: "m1k", label: "$100 – $1,000", sub: "A real release budget." },
      { id: "m10k", label: "$1,000 – $10,000", sub: "This is a business." },
      { id: "p10k", label: "$10,000+", sub: "Catalog-level money." },
    ],
  },
];

export interface Profile {
  name: string;
  headline: string;
  pattern: string;
  moves: { team: string; move: string }[];
}

export const PROFILES: Record<string, Profile> = {
  heard: {
    name: "The Unheard",
    headline: "Your music is ready. Your audience machine isn't.",
    pattern:
      "Great records, no distribution engine. You're relying on hope and the algorithm — both are terrible managers.",
    moves: [
      { team: "Press", move: "Builds your story and your EPK — the kit that gets you covered." },
      { team: "Outreach", move: "Runs your pitch system: playlists, press, and partners, on repeat." },
      { team: "Content", move: "Turns one release into 30 days of content without you filming your life away." },
    ],
  },
  paid: {
    name: "The Unpaid",
    headline: "You're leaving money on the table — probably a lot of it.",
    pattern:
      "Unregistered works, handshake splits, royalties you never chased. The money exists; it's just not routed to you.",
    moves: [
      { team: "Business", move: "Audits your PRO registration and closes the leaks." },
      { team: "Release", move: "Sets up royalty routing so every stream pays the right people — starting with you." },
      { team: "Home Base", move: "Unlimited contracts: every split locked in writing, forever." },
    ],
  },
  organized: {
    name: "The Overwhelmed",
    headline: "You're the artist, the manager, and the admin. That's three jobs.",
    pattern:
      "The business has no operating system, so everything lives in your head — and your head is where the music is supposed to live.",
    moves: [
      { team: "Home Base", move: "Gives your business a workspace: everything in one place, nothing in your head." },
      { team: "Business", move: "Handles registration and setup — EIN, LLC, bank checklist, done right." },
      { team: "First Session", move: "Turns the chaos into a plan: pick EIN, EPK, or release plan and start there." },
    ],
  },
  booked: {
    name: "The Ungigged",
    headline: "No gigs, no pipeline. That's a system problem, not a talent problem.",
    pattern:
      "Booking runs on relationships and follow-up — two things that die the moment you're busy making music.",
    moves: [
      { team: "Booking", move: "Works the 78,000-contact industry directory for rooms that fit your act." },
      { team: "Outreach", move: "Runs follow-up sequences so no venue inquiry dies in your inbox." },
      { team: "Press", move: "Builds the EPK that books the room before you walk in." },
    ],
  },
};

export function getProfile(answers: Answers): Profile {
  return PROFILES[answers.bottleneck] ?? PROFILES.organized;
}

export function optionLabel(questionId: string, optionId: string): string {
  const q = QUESTIONS.find((qq) => qq.id === questionId);
  return q?.options.find((o) => o.id === optionId)?.label ?? optionId;
}

export const METHOD_STEPS = [
  {
    n: "01",
    title: "Diagnose",
    body: "You just did this. Seven questions, one pattern — no 40-page onboarding, no discovery call.",
  },
  {
    n: "02",
    title: "Deploy a team",
    body: "Pick a mission — EIN, EPK, release plan. The right agent team runs it while you get back to the music.",
  },
  {
    n: "03",
    title: "Compound",
    body: "Every run lands in your Library. Every release stacks on the last one. The system gets smarter; you get freer.",
  },
];

/**
 * Artist-facing help for the Docs module. Plain words, no jargon.
 * One source of truth: the Docs pages and the rail sub-links read this file.
 * Based on the one-agent architecture doc (v3, 2026-12-09).
 */

export type DocBlock =
  | { type: "p"; text: string }
  | { type: "h"; text: string }
  | { type: "steps"; items: string[] }
  | { type: "list"; items: string[] }
  | { type: "note"; text: string }
  | { type: "link"; href: string; label: string; external?: boolean };

export interface DocPage {
  slug: string;
  title: string;
  summary: string;
  blocks: DocBlock[];
}

export const DOC_PAGES: DocPage[] = [
  {
    slug: "how-artie-works",
    title: "How Artie works",
    summary: "One assistant, one path for every request.",
    blocks: [
      { type: "p", text: "Artie is your artist-manager assistant. There is one Artie. When you ask for something, he works through the same seven steps every time, so you always know what is happening." },
      {
        type: "steps",
        items: [
          "Listen. Artie reads your message with what he already knows about you attached.",
          "Plan. He picks the skill that fits and says what he is about to do.",
          "Check. He confirms the job is allowed, for example that it fits your plan. If not, he tells you why and stops.",
          "Work. The skill runs. For a big job, Artie hands one piece to a helper that does only that piece and reports back.",
          "Approve. Anything that leaves the building, like an email, a post or a filing, waits for your yes.",
          "Deliver. The result is saved to your workspace as a document, not just chat text that scrolls away.",
          "Remember. Artie keeps a short record of what ran and what it made, and updates what he knows about you.",
        ],
      },
      { type: "h", text: "What Artie remembers" },
      { type: "list", items: ["Who you are: your name, genre, goals and links, so he never asks twice.", "Your work: the documents, plans and EPKs he has saved for you.", "A log of what he did, so you can check it."] },
      { type: "p", text: "You can review and remove what Artie remembers in Settings, under Artist memory." },
      { type: "link", href: "/app/settings/memory", label: "Open Artist memory" },
    ],
  },
  {
    slug: "modules",
    title: "Modules",
    summary: "Each part of the app does one job.",
    blocks: [
      { type: "p", text: "Every page in the left menu is a module. Each one has one job, and Artie can work inside any of them for you." },
      {
        type: "list",
        items: [
          "Agent: chat with Artie and run your saved chats.",
          "Profile: your artist facts and your EPKs.",
          "Catalog: your songs, audio, splits and checklists for release and registration.",
          "Contracts: make an agreement from a template, upload one you already have, or paste one to review.",
          "Files: everything you upload and everything Artie makes, in sections you choose.",
          "Directory: searchable industry contacts, plus free tools for artists.",
          "Artist Shop: playbooks, one job each, that you can run in one click.",
          "Academy: courses that explain how the business works.",
          "Docs: this guide.",
          "Settings: your account, AI keys, memory and connected apps.",
        ],
      },
      { type: "link", href: "/app/home", label: "Go to Home" },
    ],
  },
  {
    slug: "sub-apps",
    title: "Sub apps",
    summary: "Separate front doors that use the same account.",
    blocks: [
      { type: "p", text: "Some tools get their own website and their own promise, but they run on the same account and the same Artie. Sign in once and everything you make shows up in your workspace." },
      { type: "list", items: ["Artist EPKs (artistepks.com): build a press kit and share it. Your EPKs also appear under Profile in this app."] },
      { type: "p", text: "Nothing is built twice. If you already have songs in Catalog or contacts in Directory, a sub app can use them." },
    ],
  },
  {
    slug: "skills",
    title: "Skills",
    summary: "One skill is one job Artie knows how to do.",
    blocks: [
      { type: "p", text: "A skill is a single job written down clearly: what it needs from you, the steps, what it makes and what it must never do. Examples are an EPK, a split sheet, a bio or a release plan." },
      { type: "h", text: "Ways to use a skill" },
      { type: "list", items: ["Ask Artie in plain words. He picks the skill.", "Press the plus button in the chat to add up to three skills to your message.", "Open the Artist Shop, read how a skill works, and press Run it."] },
      { type: "h", text: "Rules every skill follows" },
      { type: "list", items: ["Skills never invent quotes, press or numbers. If a fact is missing, Artie asks.", "Skills only use the tools they are allowed to use.", "The result is saved to your workspace."] },
      { type: "link", href: "/app/shop", label: "Browse the Artist Shop" },
    ],
  },
  {
    slug: "approvals",
    title: "Approvals",
    summary: "Artie asks before anything leaves the building.",
    blocks: [
      { type: "p", text: "Reading and drafting are free and happen on their own. Anything that reaches another person or changes something outside Artispreneur waits for your click." },
      { type: "h", text: "Needs your yes" },
      { type: "list", items: ["Sending an email or message", "Posting online", "Filing a form with an agency", "Paying or buying anything"] },
      { type: "h", text: "Does not need your yes" },
      { type: "list", items: ["Reading your catalog or your files", "Searching the directory", "Writing a draft for you to look over"] },
      { type: "note", text: "Computer use, where Artie clicks through a website for you while you watch, is off by default and needs your approval each time." },
    ],
  },
  {
    slug: "get-your-key",
    title: "Get your free AI key",
    summary: "Three ways to keep Artie working after the free trial runs.",
    blocks: [
      { type: "p", text: "Artie needs an AI brain to work. You get a couple of free runs to try him. After that, connect a key of your own so he keeps working. A key is like a password that lets Artie use your account with an AI provider. Pick one of the three below. Most artists pick Google and finish in a few minutes." },
      { type: "note", text: "Treat a key like a password. Never paste it into a chat. Paste it only into Settings, Your AI keys. Free tiers have limits that change, and a provider may use free-tier inputs to improve its products, so keep private details out of your messages." },
      { type: "h", text: "Option 1: Google AI Studio" },
      {
        type: "steps",
        items: [
          "Open aistudio.google.com/apikey and sign in with your Google account.",
          "Accept the terms. Google may create a default project and key for you.",
          "Choose Create API key and pick a project you own.",
          "Copy the key.",
          "In Artispreneur, open Settings, then Your AI keys. Choose Gemini, paste the key, tick the consent boxes and press Save key.",
          "Do not turn on billing unless you are happy to pay Google. The free tier is enough for everyday use.",
        ],
      },
      { type: "link", href: "https://aistudio.google.com/apikey", label: "Open Google AI Studio keys", external: true },
      { type: "note", text: "Google requires you to be 18 or older and in a supported region. Services offered in the EEA, Switzerland and the UK must use Google's paid tier." },
      { type: "h", text: "Option 2: OpenRouter" },
      {
        type: "steps",
        items: [
          "Go to openrouter.ai and create an account.",
          "Open your account menu and choose Keys (openrouter.ai/settings/keys).",
          "Press Create key, give it a name like Artispreneur, and copy it.",
          "In Artispreneur, open Settings, then Your AI keys. Choose OpenRouter, paste the key and press Save key.",
          "Artie uses OpenRouter's free models on your key. Free models have daily request limits, and adding a small amount of credit raises them. You never have to add credit.",
        ],
      },
      { type: "link", href: "https://openrouter.ai/settings/keys", label: "Open OpenRouter keys", external: true },
      { type: "h", text: "Option 3: Ollama on your own computer" },
      {
        type: "steps",
        items: [
          "Go to ollama.com/download, install Ollama for your computer and open it.",
          "Open a terminal (Terminal on Mac, PowerShell on Windows) and run: ollama pull qwen3:8b",
          "Wait for the download to finish. It is a few gigabytes, so use Wi-Fi.",
          "Open Connect your AI in Artispreneur and press Test my Ollama.",
          "If the test cannot reach Ollama, start it with browser access allowed: OLLAMA_ORIGINS=\"https://www.artispreneur.com\" ollama serve",
        ],
      },
      { type: "note", text: "Ollama runs on your machine, so nothing leaves your computer. Your computer needs to be on and Ollama running whenever you use Artie this way. Smaller models can be slower and less sharp." },
      { type: "link", href: "https://ollama.com/download", label: "Download Ollama", external: true },
      { type: "link", href: "/app/connect-ai", label: "Open Connect your AI" },
      { type: "link", href: "/app/settings/keys", label: "Open Your AI keys" },
    ],
  },
];

export const DOC_INDEX_LINKS = DOC_PAGES.map((p) => ({
  href: `/app/docs/${p.slug}`,
  label: p.title,
  description: p.summary,
}));

export function getDocPage(slug: string): DocPage | undefined {
  return DOC_PAGES.find((p) => p.slug === slug);
}

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { PRODUCTS, type Product } from "@/lib/products";
import { isFlagshipSkill } from "@/lib/skills/flagship";
import { getSkill } from "@/lib/skills/catalog";

export const metadata: Metadata = {
  title: "Services",
  description: "Every artist-development service the agent runs. Launch any of them in chat.",
};

/**
 * Chat-launch prompts, keyed by canonical product slug.
 * Departments, names, and blurbs come from lib/products.ts (the single
 * source of truth); only the launch prompts live here because they are
 * presentation-layer for this page.
 */
const SEEDS: Record<string, string> = {
  "create-an-epk":
    "Build my EPK: a one-sheet, a tech rider, and help me pick my focus track. Ask me for my artist name, genre, and links first.",
  "create-an-artist-bio":
    "Write my artist bio in three lengths: a one-line tagline, a 150-word Spotify bio, and a 300-word press bio. Ask me for my artist name, genre, and biggest credits first.",
  "create-brand-logo":
    "Help me design my artist brand logo: concept, wordmark direction, and lockup. Ask me for my artist name, genre, and visual references first.",
  "write-brand-guidelines":
    "Write my artist brand guidelines: voice, palette, type, and merch rules. Ask me for my artist name and existing visuals first.",
  "create-split-sheet-agreement":
    "I need help with a music contract. Explain the key terms I should look for and review fair vs. red-flag language. Ask me what kind of agreement it is first. (General info only, not legal advice.)",
  "license-music":
    "Teach me sync licensing from zero: how it works, what supervisors want, and how to pitch. Ask me about my catalog first.",
  "get-ein":
    "Walk me through getting an EIN for my music business: what I need ready and each step. Ask me about my business structure first.",
  "create-llc":
    "Walk me through forming an LLC for my music business: state choice, filing steps, and costs. Ask me where I'm based first.",
  "create-c-corp":
    "Walk me through incorporating as a C-corp for my music business: when it makes sense and the filing steps. Ask me about my revenue and goals first.",
  "open-business-bank-account":
    "Walk me through opening a business bank account for my music business: what to bring and what to ask. Ask me where I'm based first.",
  "manage-business-expenses":
    "Help me set up expense tracking for my music business: categories, tools, and a simple weekly routine. Ask me what I'm spending on now first.",
  "file-business-taxes":
    "Walk me through filing taxes for my music business: what I can deduct, what records I need, and deadlines. Ask me about my business structure first. (General info only, not tax advice.)",
  "track-royalties-on-dsps":
    "Help me track my royalties across streaming platforms: where to look, what the statements mean, and what to chase. Ask me which distributors and PROs I use first.",
  "write-a-business-plan":
    "Help me write a one-page artist business plan: revenue streams, costs, and 12-month goals. Ask me where I am now first.",
  "register-with-pro":
    "Walk me through royalty registration: PRO, SoundExchange, and publishing. What to register, in what order, and what I'll need. Ask me where I'm based and whether I've registered anywhere yet.",
  "register-tracks-with-pro":
    "Walk me through registering my tracks with my PRO: what metadata I need and the exact steps. Ask me which PRO I'm with first.",
  "claim-tracks-with-pro":
    "Help me find and claim unclaimed royalties owed to me: where to search and how to file claims. Ask me which PROs and distributors I've used first.",
  "set-up-dsp":
    "Walk me through setting up my artist profiles on streaming platforms: Spotify for Artists, Apple Music for Artists, and the rest. Ask me which distributor I use first.",
  "release-music-with-dsp":
    "Build me a release rollout plan for my next single: a 4-week timeline, a drop-week checklist, and what to post each day. Ask me for the release date and genre first.",
  "extract-metadata-from-track":
    "Help me pull clean metadata from my track: what fields matter for distribution and how to format them. Ask me for the track details first.",
  "transcribe-lyrics":
    "Transcribe the lyrics from my track accurately. I'll share the audio or a link first.",
  "upload-track-to-catalogue":
    "Help me add my track to my catalog with proper tags and metadata. Ask me for the track details first.",
  "create-content-calendar":
    "Build me a 30-day content calendar for my upcoming release: formats, hooks, and cadence. Ask me for my platforms first.",
  "generate-social-media-content":
    "Write me a week of social posts for my release in my voice, ready to publish. Ask me for the release details and my tone first.",
  "create-lyric-video":
    "Plan my lyric video: style direction, timing approach, and what I need to film or source. Ask me for the song and budget range first.",
  "write-music-video-treatment":
    "Develop a music video concept for my song: treatment, visual references, and a shot list. Ask me for the song theme and budget range first.",
  "upload-music-video-to-youtube":
    "Help me publish my music video on YouTube properly: title, description, tags, and release cadence. Ask me what the video is first.",
  "analyze-social-media-engagement":
    "Audit my social media engagement: what's working, what to fix, and what to post more of. Ask me for my handles first.",
  "create-merch-designs":
    "Help me design merch my fans actually want to wear: concepts, placement, and print specs. Ask me about my brand and audience first.",
  "set-up-merch-drop-shipping":
    "Walk me through setting up print-on-demand merch with zero inventory: platform pick, margins, and launch steps. Ask me about my designs first.",
  "add-music-to-collaborative-playlist":
    "Help me pitch my music to collaborative playlists: which ones fit, how to approach curators, and what to send. Ask me for my genre and track link first.",
  "build-an-agent":
    "Help me design my own AI agent on this platform: what it should do, what it needs to know, and how to scope it. Ask me what workflow I want to automate first.",
  "build-a-skill":
    "Help me turn my workflow into a sellable skill: define the inputs, steps, and deliverable. Ask me what I do repeatedly first.",
};

function seedFor(product: Product): string {
  return (
    SEEDS[product.slug] ??
    `Run the ${product.name} service for me. Ask me what you need to get started.`
  );
}

interface DepartmentGroup {
  name: string;
  services: Product[];
}

function groupByDepartment(): DepartmentGroup[] {
  const groups: DepartmentGroup[] = [];
  const byName = new Map<string, DepartmentGroup>();
  // One-time marketplace skills only — subscriptions (All-Access, Label)
  // are not chat-launchable services. PRODUCTS order defines section order.
  for (const p of PRODUCTS) {
    if (p.billingModel !== "one-time") continue;
    let g = byName.get(p.department);
    if (!g) {
      g = { name: p.department, services: [] };
      byName.set(p.department, g);
      groups.push(g);
    }
    g.services.push(p);
  }
  return groups;
}

export default function ServicesPage() {
  const departments = groupByDepartment();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <header className="mb-10">
        <h1 className="font-display text-3xl sm:text-4xl">Services</h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-soft">
          Flagship skills open in the right desk with the starter queued. Lab skills are listed for awareness but are not runnable yet.
        </p>
      </header>

      <div className="space-y-12">
        {departments.map((dept) => (
          <section key={dept.name}>
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-faint">
              {dept.name}
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {dept.services.map((s) => {
                const flagship = isFlagshipSkill(s.slug) && Boolean(getSkill(s.slug));
                const href = flagship
                  ? `/app/desks/go?skill=${s.slug}`
                  : `/services/${s.slug}`;
                return (
                <Link
                  key={s.slug}
                  href={href}
                  className="group rounded-ap border border-line bg-elevated p-5 shadow-ap transition hover:border-brand/60"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-ink group-hover:text-brand">{s.name}</h3>
                    {!flagship && (
                      <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">
                        Lab
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-ink-soft">{s.blurb}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-ink-faint transition group-hover:text-brand">
                    {flagship ? (
                      <>Run in desk <ArrowRight className="h-3.5 w-3.5" aria-hidden /></>
                    ) : (
                      <>Coming soon</>
                    )}
                  </span>
                </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

/**
 * Outcome tools and prompts for the public read-only MCP.
 *
 * Deterministic and grounded only in source-controlled product content:
 * the public skill catalog, desk starters, the release playbook's lead times
 * and the EPK variant specs. No auth, DB, AI, network, storage or user data.
 */
import { DESKS, DESK_KINDS, type DeskKind } from "@/lib/desks/config";
import { EPK_VARIANTS, MATERIAL_CLAIM_RULES, type EpkVariant } from "@/lib/epk/variants";
import type { Skill } from "@/lib/skills/catalog";

/* ------------------------------ find_skills ------------------------------ */

const STOPWORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "but", "by", "can", "do", "for", "from", "get", "help", "how", "i", "in", "into",
  "is", "it", "me", "my", "need", "of", "on", "or", "our", "out", "so", "some", "that", "the", "their", "this", "to", "up",
  "want", "we", "what", "with", "you", "your", "make", "set", "should", "would", "like", "about", "music", "artist",
]);

function stem(word: string): string {
  if (word.length > 5 && word.endsWith("ing")) return word.slice(0, -3);
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && word.endsWith("ed")) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

export function searchTerms(text: string): string[] {
  const words = text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9\s-]/g, " ").split(/[\s-]+/);
  return Array.from(new Set(words.filter((w) => w.length > 1 && !STOPWORDS.has(w)).map(stem))).slice(0, 20);
}

const skillFields = (s: Skill): [string[], number][] => [
  [searchTerms(`${s.name} ${s.slug.replace(/-/g, " ")}`), 3],
  [searchTerms(s.tagline), 2],
  [searchTerms(`${s.category} ${DESKS[s.desk].name}`), 1],
  [searchTerms(s.deliverables.join(" ")), 1],
];

/**
 * Weighted keyword match over real catalog fields (name/slug > tagline >
 * category/desk/deliverables), scaled by how rare each term is across the
 * catalog so generic words do not outrank specific ones. Ties keep catalog order.
 */
export function findSkills(skills: Skill[], need: string, opts: { desk?: DeskKind; limit: number }) {
  const terms = searchTerms(need);
  const indexed = skills.map((s) => ({ s, fields: skillFields(s) }));
  const df = new Map<string, number>();
  for (const { fields } of indexed) for (const t of Array.from(new Set(fields.flatMap(([f]) => f)))) df.set(t, (df.get(t) ?? 0) + 1);
  const idf = (t: string) => Math.log(1 + skills.length / (df.get(t) ?? skills.length));
  const scored = indexed
    .filter(({ s }) => !opts.desk || s.desk === opts.desk)
    .map(({ s, fields }, order) => {
      const matched = new Set<string>();
      let raw = 0;
      for (const [fieldTerms, weight] of fields) {
        for (const t of terms) if (fieldTerms.includes(t)) { raw += weight * idf(t); matched.add(t); }
      }
      return { s, score: Math.round(raw * 10), matched: Array.from(matched), order };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, opts.limit);
  return {
    query_terms: terms,
    results: scored.map(({ s, score, matched }) => ({
      slug: s.slug, name: s.name, desk: s.desk, category: s.category, tagline: s.tagline,
      typical_minutes: s.minutes, deliverables: s.deliverables, starter: s.starter, score, matched_terms: matched,
    })),
    next_step: scored.length
      ? "Call get_skill with the best slug for the full playbook, then draft in the conversation from facts the artist supplies."
      : "No public skill matched. Rephrase the need (for example 'register songs for royalties') or call list_skills to browse.",
  };
}

/* ------------------------------ plan_release ----------------------------- */

const DAY_MS = 86_400_000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function parseIsoDate(value: string): number | null {
  if (!ISO_DATE.test(value)) return null;
  const t = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== value) return null;
  return t;
}
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

/** Lead times from the release playbook (release-music-with-dsp, playlist-outreach, Release desk brief). */
export const RELEASE_LEAD_TIMES = {
  distributor_upload_recommended_days: 28,
  distributor_upload_minimum_days: 14,
  editorial_pitch_minimum_days: 7,
  post_release_window_days: 30,
  basis: "Artispreneur release playbook: distributors need 2–4 weeks; submit the Spotify for Artists editorial pitch at least 7 days before release; track the first 30 days after release. Confirm current requirements with your distributor; these are planning defaults, not guarantees.",
} as const;

type MilestoneStatus = "upcoming" | "due_soon" | "passed" | "undated";

export function planRelease(input: { release_date: string; as_of?: string }, now: number = Date.now()) {
  const release = parseIsoDate(input.release_date);
  if (release === null) return { error: "release_date must be a real calendar date in YYYY-MM-DD format." } as const;
  const asOf = input.as_of === undefined ? Date.parse(`${iso(now)}T00:00:00Z`) : parseIsoDate(input.as_of);
  if (asOf === null) return { error: "as_of must be a real calendar date in YYYY-MM-DD format." } as const;
  const daysUntil = Math.round((release - asOf) / DAY_MS);
  if (daysUntil < 0) return { error: "release_date is before as_of. Use plan_release for upcoming releases only." } as const;
  if (daysUntil > 730) return { error: "release_date is more than two years after as_of. Pick a date within two years." } as const;

  const L = RELEASE_LEAD_TIMES;
  const at = (offsetDays: number) => release - offsetDays * DAY_MS;
  const status = (due: number | null): MilestoneStatus => {
    if (due === null) return "undated";
    const left = Math.round((due - asOf) / DAY_MS);
    return left < 0 ? "passed" : left <= 7 ? "due_soon" : "upcoming";
  };
  const m = (key: string, title: string, due: number | null, timing: string, action: string, skills: string[]) =>
    ({ key, title, due_date: due === null ? null : iso(due), status: status(due), timing, action, skills });

  const milestones = [
    m("lock_assets", "Lock final master and artwork", at(L.distributor_upload_recommended_days), "Before the distributor upload.",
      "Confirm the final master meets your distributor's delivery specification and that you have permission to use the artwork.", ["release-music-with-dsp", "distribution-readiness"]),
    m("metadata_splits", "Document metadata and splits", at(L.distributor_upload_recommended_days), "Before the distributor upload.",
      "Check titles, credits, ISRC, UPC, explicit flag, lyrics and language, and get splits agreed in writing.", ["extract-metadata-from-track", "create-split-sheet-agreement"]),
    m("distributor_upload", "Upload to your distributor", at(L.distributor_upload_recommended_days), `Recommended ${L.distributor_upload_recommended_days} days before release; no later than ${L.distributor_upload_minimum_days} days (${iso(at(L.distributor_upload_minimum_days))}).`,
      "Deliver the release and confirm acceptance, destinations and the release date with your distributor.", ["release-music-with-dsp", "set-up-dsp"]),
    m("editorial_pitch", "Submit the Spotify for Artists editorial pitch", at(L.editorial_pitch_minimum_days), `At least ${L.editorial_pitch_minimum_days} days before release, once the release appears in Spotify for Artists.`,
      "Pitch with genre, mood, instruments and the story behind the track.", ["playlist-outreach"]),
    m("pre_save", "Share a pre-save link", null, "After the distributor delivers the release; timing depends on your distributor.",
      "Publish the pre-save link in your bio links and announcement posts.", ["generate-social-media-content"]),
    m("content_schedule", "Schedule release content", null, "Before release week.",
      "Plan announcement, countdown, release-day and follow-up posts with owners and dates.", ["create-content-calendar", "generate-social-media-content"]),
    m("outreach", "Run press and playlist outreach", null, "Before release, with follow-ups after.",
      "Pitch matched press, blogs and curators with a short, specific hook.", ["pr-campaign", "media-outreach", "playlist-outreach"]),
    m("royalties", "Register the release for royalties", null, "Around release, once ISRCs are assigned.",
      "Register the works with your PRO so performance royalties can be collected.", ["register-tracks-with-pro"]),
    m("release_day", "Release day", release, "Release date.", "Run the drop-week checklist day by day.", ["release-music-with-dsp"]),
    m("post_release", "Finish the first 30 days", at(-L.post_release_window_days), `${L.post_release_window_days} days after release.`,
      "Keep posting, follow up on pitches and review what worked.", ["release-music-with-dsp", "analyze-social-media-engagement"]),
  ];

  const warnings: string[] = [];
  if (daysUntil < L.editorial_pitch_minimum_days) warnings.push(`Release is ${daysUntil} days away: the ${L.editorial_pitch_minimum_days}-day editorial pitch window has passed. Consider moving the date if editorial playlists matter.`);
  if (daysUntil < L.distributor_upload_minimum_days) warnings.push(`Release is ${daysUntil} days away, under the ${L.distributor_upload_minimum_days}-day minimum distributor lead time. Confirm with your distributor whether the date is still achievable.`);
  else if (daysUntil < L.distributor_upload_recommended_days) warnings.push(`Release is ${daysUntil} days away, under the recommended ${L.distributor_upload_recommended_days}-day lead time. Upload as soon as possible.`);

  return {
    release_date: iso(release),
    as_of: iso(asOf),
    days_until_release: daysUntil,
    timeline_status: daysUntil < L.distributor_upload_minimum_days ? "at_risk" : daysUntil < L.distributor_upload_recommended_days ? "tight" : "on_track",
    milestones,
    warnings,
    lead_time_basis: L.basis,
    limitations: "Planning checklist computed from the dates you supplied. Not connected to any distributor, DSP or calendar; nothing is scheduled, saved or submitted.",
  } as const;
}

/* ---------------------------- get_epk_outline ---------------------------- */

export const EPK_BIO_WORD_TARGETS = { short: 50, standard: 150, long: 300 } as const;
export const EPK_STORYLINE_BEATS = [
  { beat: "Origin", needs: "A city or the year the artist started." },
  { beat: "Contrast", needs: "What makes the sound different, or the artist's influences." },
  { beat: "Proof", needs: "At least one release, press quote, collaboration or show." },
  { beat: "Mission", needs: "The artist's own one-line identity or mission." },
] as const;

export function epkOutline(audience: EpkVariant) {
  const spec = EPK_VARIANTS[audience];
  const scaffold = [
    `# [CONFIRM: artist name] — EPK (${spec.label})`,
    ...spec.ordered_sections.map((section) => `\n## ${section}\n[CONFIRM: artist-supplied facts for this section; leave empty rather than estimate]`),
  ].join("\n");
  return {
    audience,
    label: spec.label,
    ordered_sections: [...spec.ordered_sections],
    required_content: [...spec.required_content],
    cta: spec.cta,
    constraints: spec.constraints,
    storyline_beats: EPK_STORYLINE_BEATS.map((b) => ({ ...b })),
    bio_word_targets: { ...EPK_BIO_WORD_TARGETS },
    claims_needing_sources: MATERIAL_CLAIM_RULES.map((r) => r.label),
    claim_policy: "Every number, award, placement, press feature, show or collaboration needs an artist-supplied source or is removed. Never estimate.",
    scaffold_markdown: scaffold,
    related_skills: ["create-an-epk", "create-an-artist-bio"],
    next_step: "Ask the artist for the required content, fill the scaffold in the conversation using only their facts, and mark anything missing [CONFIRM].",
  };
}

/* -------------------------------- prompts -------------------------------- */

const slug = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const DESK_PROMPTS = DESK_KINDS.flatMap((kind) =>
  DESKS[kind].starters.map((starter, index) => ({
    name: `${kind}-${slug(starter.title)}`,
    title: `${DESKS[kind].name}: ${starter.title}`,
    description: `${DESKS[kind].tagline} Starter ${index} for the ${DESKS[kind].name} agent.`,
    desk: kind,
    index,
    text: starter.prompt,
  })),
);

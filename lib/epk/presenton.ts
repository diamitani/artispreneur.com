/**
 * Presenton backend adapter: turns an EPK's facts into a slide deck (PPTX or
 * PDF) for kit types that are sent as decks (brand pitches, festival and
 * booking rounds, release campaigns).
 *
 * Presenton is open source (Apache-2.0, github.com/presenton/presenton), run
 * self-hosted (API v1) or as Presenton Cloud (API v3). Nothing from it is
 * bundled here; this file only calls an instance the operator configures:
 *
 *   PRESENTON_URL        e.g. http://localhost:5001 (self-hosted) or https://api.presenton.ai (Cloud)
 *   PRESENTON_API_KEY    bearer key for that instance (server-side only)
 *   PRESENTON_TEMPLATE   optional installed template name (v1) or Standard template id (v3)
 *   PRESENTON_LAYOUT     optional v3 layout id; when set with PRESENTON_TEMPLATE the deck is
 *                        rendered from JSON with no AI rewriting (facts locked)
 *
 * Rules carried from the EPK covenant: the outline is built only from the
 * artist's supplied facts (no model call here), missing facts stay out, the
 * deck is private review material, and nothing is sent or published.
 */
import type { EpkSubmissionInputs } from "./epk-builder-engine";
import { getKitType, type DeckSlideKind, type KitTypeSpec } from "./kit-types";

export interface DeckSlide { kind: DeckSlideKind; title: string; bullets: string[] }
export interface PresentonConfig { url: string; apiKey: string; template?: string; layout?: string }

export function presentonConfigFromEnv(env: Record<string, string | undefined> = process.env): PresentonConfig | null {
  const url = env.PRESENTON_URL?.trim().replace(/\/+$/, "");
  const apiKey = env.PRESENTON_API_KEY?.trim();
  if (!url || !apiKey) return null;
  try {
    const u = new URL(url);
    const local = ["localhost", "127.0.0.1"].includes(u.hostname);
    if (u.username || u.password || (u.protocol !== "https:" && !(local && u.protocol === "http:"))) return null;
  } catch { return null; }
  return { url, apiKey, template: env.PRESENTON_TEMPLATE?.trim() || undefined, layout: env.PRESENTON_LAYOUT?.trim() || undefined };
}

const clean = (v: unknown, max = 220) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const list = (items: (string | undefined | false | null)[]) => items.map((i) => clean(i || "")).filter(Boolean);

/** Facts-only slide outline. A slide with nothing supplied is dropped, never padded. */
export function buildEpkDeck(inputs: EpkSubmissionInputs, kit: KitTypeSpec): DeckSlide[] {
  const name = clean(inputs.artistName, 120);
  const releases = [...(inputs.releases || [])].sort((a, b) => String(b.date || b.year || "").localeCompare(String(a.date || a.year || "")));
  const links: [string, string | undefined][] = [
    ["Spotify", inputs.spotifyLink], ["Apple Music", inputs.appleMusicLink], ["YouTube", inputs.youtubeLink],
    ["SoundCloud", inputs.soundcloudLink], ["Instagram", inputs.instagramLink], ["TikTok", inputs.tiktokLink],
  ];
  const slides: Record<DeckSlideKind, () => DeckSlide> = {
    cover: () => ({ kind: "cover", title: name, bullets: list([inputs.artistIdentity || inputs.tagline, [inputs.genreMain, inputs.currentCity].filter(Boolean).join(" · "), kit.label]) }),
    story: () => ({ kind: "story", title: "The artist", bullets: list([inputs.draftBio && clean(inputs.draftBio, 600), inputs.musicTheme, inputs.yearStarted && `Releasing music since ${inputs.yearStarted}`, inputs.influences && `For fans of ${inputs.influences}`]) }),
    music: () => ({ kind: "music", title: "Music", bullets: list(releases.slice(0, 5).map((r) => [r.title, r.type, r.date || r.year].filter(Boolean).join(" · "))) }),
    proof: () => ({ kind: "proof", title: "Proof", bullets: list([
      ...(inputs.pressQuotes || []).slice(0, 3).map((q) => q.quote && q.outlet ? `"${clean(q.quote, 160)}" - ${q.outlet}` : ""),
      ...(inputs.highlights || []).slice(0, 4).map((h) => typeof h === "string" ? h : [h.label, h.value].filter(Boolean).join(": ")),
    ]) }),
    live: () => ({ kind: "live", title: "Live", bullets: list([inputs.performances, ...(inputs.shows || []).slice(0, 6).map((s) => [s.date, s.venue, s.city].filter(Boolean).join(" · "))]) }),
    audience: () => ({ kind: "audience", title: "Audience", bullets: list((inputs.socialStats || []).slice(0, 5).map((s) => s.followers ? `${s.platform}: ${s.followers}` : "")) }),
    rider: () => ({ kind: "rider", title: "Show & rider", bullets: list([inputs.technicalRider && `Technical: ${inputs.technicalRider}`, inputs.performanceRider && `Performance: ${inputs.performanceRider}`, inputs.hospitalityRider && `Hospitality: ${inputs.hospitalityRider}`]) }),
    links: () => ({ kind: "links", title: "Listen & follow", bullets: list(links.map(([k, v]) => v && /^https:\/\//.test(v) ? `${k}: ${v}` : "")) }),
    contact: () => ({ kind: "contact", title: kit.cta, bullets: list([inputs.emailAddress, inputs.managerName && `Management: ${[inputs.managerName, inputs.managerContact].filter(Boolean).join(" · ")}`]) }),
  };
  return kit.deck.map((k) => slides[k]()).filter((s) => s.kind === "cover" || s.bullets.length > 0);
}

/** The exact request sent to Presenton. Exposed so it can be reviewed and tested. */
export function buildPresentonRequest(deck: DeckSlide[], kit: KitTypeSpec, cfg: PresentonConfig, exportAs: "pptx" | "pdf") {
  const cloud = /(^|\.)presenton\.ai$/.test(new URL(cfg.url).hostname);
  const headers = { Authorization: `Bearer ${cfg.apiKey}`, "Content-Type": "application/json" };
  if (cloud && cfg.template && cfg.layout) {
    return { factsLocked: true, url: `${cfg.url}/api/v3/presentation/from-json`, init: { method: "POST", headers, body: JSON.stringify({
      standard_template: cfg.template,
      slides: deck.map((s) => ({ layout: cfg.layout, content: { title: s.title, bullets: s.bullets } })),
    }) } };
  }
  const content = deck.map((s) => `## ${s.title}\n${s.bullets.map((b) => `- ${b}`).join("\n")}`).join("\n\n");
  const instructions = `${kit.label} for ${kit.reader}. Use only the facts below, word for word where they are names, numbers, dates, titles, links or emails. Do not add statistics, awards, press, shows, collaborators or claims that are not listed. One slide per section.`;
  const body: Record<string, unknown> = { content: `${instructions}\n\n${content}`, n_slides: deck.length, export_as: exportAs };
  if (cfg.template) body[cloud ? "standard_template" : "template"] = cfg.template;
  return { factsLocked: false, url: `${cfg.url}/api/${cloud ? "v3/presentation" : "v1/ppt/presentation"}/generate`, init: { method: "POST", headers, body: JSON.stringify(body) } };
}

export type DeckResult =
  | { status: "not_configured"; deck: DeckSlide[]; message: string }
  | { status: "needs_input"; deck: DeckSlide[]; pending: string[] }
  | { status: "failed"; deck: DeckSlide[]; message: string }
  | { status: "review_required"; deck: DeckSlide[]; factsLocked: boolean; fileUrl: string; editUrl?: string; presentationId?: string; published: false };

/**
 * Generate the deck. Without a configured instance it returns the outline
 * with not_configured (still useful: it is the deck's content). Never throws
 * on provider errors; never logs the API key or artist text.
 */
export async function generateEpkDeck(inputs: EpkSubmissionInputs, kitId: string, opts: {
  config?: PresentonConfig | null; exportAs?: "pptx" | "pdf"; fetchImpl?: typeof fetch; timeoutMs?: number;
} = {}): Promise<DeckResult> {
  const kit = getKitType(kitId) || getKitType("general")!;
  const deck = buildEpkDeck(inputs, kit);
  const pending: string[] = [];
  if (!clean(inputs.artistName)) pending.push("Artist name");
  if (!clean(inputs.emailAddress)) pending.push("A contact email for the last slide");
  if (deck.length < 3) pending.push("More supplied facts: a deck needs at least a cover and two filled sections");
  if (pending.length) return { status: "needs_input", deck, pending };
  const config = opts.config === undefined ? presentonConfigFromEnv() : opts.config;
  if (!config) return { status: "not_configured", deck, message: "Deck outline ready. Set PRESENTON_URL and PRESENTON_API_KEY on the server to render it as PPTX or PDF." };
  const req = buildPresentonRequest(deck, kit, config, opts.exportAs || "pptx");
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 120_000);
  try {
    const res = await (opts.fetchImpl || fetch)(req.url, { ...req.init, signal: ctrl.signal });
    if (!res.ok) return { status: "failed", deck, message: `Presenton returned ${res.status}. The outline is unchanged; try again.` };
    const data = await res.json() as { path?: string; edit_path?: string; presentation_id?: string };
    if (!data.path) return { status: "failed", deck, message: "Presenton did not return a file." };
    const fileUrl = /^https?:\/\//.test(data.path) ? data.path : `${config.url}${data.path.startsWith("/") ? "" : "/"}${data.path}`;
    return { status: "review_required", deck, factsLocked: req.factsLocked, fileUrl, editUrl: data.edit_path, presentationId: data.presentation_id, published: false };
  } catch (error) {
    return { status: "failed", deck, message: error instanceof Error && error.name === "AbortError" ? "Presenton timed out." : "Could not reach Presenton." };
  } finally { clearTimeout(timer); }
}

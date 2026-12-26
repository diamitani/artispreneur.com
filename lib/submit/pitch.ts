/** Song submission helpers. Pure module: nothing here sends or fetches. */
export const OUTLET_CATEGORIES = { playlist: "Playlists", radio: "Radio", blog: "Music Blogs" } as const;
export type OutletKind = keyof typeof OUTLET_CATEGORIES;

const article = (genre: string) => (!genre || /^[aeiou]/i.test(genre) ? "an" : "a");
const clean = (s: string) => s.replace(/[\r\n\t]+/g, " ").trim().slice(0, 160);

export function buildPitch(input: { artistName: string; songTitle: string; songLink: string; outlet: string; genre?: string | null; epkUrl?: string | null }) {
  const artist = clean(input.artistName) || "[your artist name]";
  const song = clean(input.songTitle);
  const genre = input.genre ? `${clean(input.genre)} ` : "";
  const kit = input.epkUrl ? `\nPress kit: ${input.epkUrl}` : "";
  return {
    subject: `Submission: ${artist} - ${song}`,
    body: `Hi ${clean(input.outlet)},\n\nI'm ${artist}, ${article(genre)} ${genre}artist. I'd like to submit "${song}" for your consideration. [Add one line on why it fits what you play or cover.]\n\nListen: ${clean(input.songLink)}${kit}\n\nThank you,\n${artist}`,
  };
}

/** Shared platforms where a site search would not find this outlet's own page. */
const SHARED = ["spotify.com", "facebook.com", "instagram.com", "youtube.com", "twitter.com", "x.com", "soundcloud.com", "tiktok.com", "linktr.ee", "google.com", "apple.com"];

export function outletDomain(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const host = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`).hostname.toLowerCase().replace(/^www\./, "");
    if (!host.includes(".") || SHARED.some((s) => host === s || host.endsWith(`.${s}`))) return null;
    return host;
  } catch {
    return null;
  }
}

export function onDomain(url: string, domain: string): boolean {
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    return u.protocol === "https:" && (host === domain || host.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}

/**
 * The booking email sequence: three short emails to one venue. Pure module so
 * the API, the page and the tests share it. Nothing here sends anything.
 */
export const SEQUENCE = [
  { step: 1, label: "Intro", waitDays: 0 },
  { step: 2, label: "Follow-up", waitDays: 5 },
  { step: 3, label: "Last note", waitDays: 7 },
] as const;
export const LAST_STEP = SEQUENCE.length;

export interface DraftInput {
  artistName: string;
  genre?: string | null;
  city?: string | null;
  venueName: string;
  epkUrl?: string | null;
}

const article = (genre: string) => (!genre || /^[aeiou]/i.test(genre) ? "an" : "a");
const clean = (s: string) => s.replace(/[\r\n\t]+/g, " ").trim().slice(0, 120);

export function buildStep(step: number, input: DraftInput): { subject: string; body: string } {
  const artist = clean(input.artistName) || "[your artist name]";
  const venue = clean(input.venueName);
  const genre = input.genre ? `${clean(input.genre)} ` : "";
  const from = input.city ? ` from ${clean(input.city)}` : "";
  const kit = input.epkUrl ? `\n\nPress kit, music and photos: ${input.epkUrl}` : "";
  const sign = `\n\nThank you,\n${artist}`;
  const subject = `Booking: ${artist} at ${venue}`;
  if (step === 1) {
    return {
      subject,
      body: `Hi ${venue} booking team,\n\nI'm ${artist}, ${article(genre)} ${genre}artist${from}. I'd like to play ${venue}. [Add one line on why this room fits and roughly when you're free.]${kit}\n\nWho handles booking, and what dates are open?${sign}`,
    };
  }
  if (step === 2) {
    return {
      subject: `Re: ${subject}`,
      body: `Hi ${venue} booking team,\n\nFollowing up on my note about playing ${venue}. Happy to send a set list, expected draw or other dates.${kit}${sign}`,
    };
  }
  return {
    subject: `Re: ${subject}`,
    body: `Hi ${venue} booking team,\n\nLast note from me for now. If there's a better person or a better time of year to ask, I'd be glad to know.${kit}${sign}`,
  };
}

export interface Progress {
  /** Next step to send, or null when the sequence is over or stopped. */
  nextStep: number | null;
  dueOn: string | null;
  due: boolean;
}

export function progress(sends: { step: number; sentAt: string }[], stage: string, now = new Date()): Progress {
  const stopped = stage === "replied" || stage === "won" || stage === "dead";
  const last = [...sends].sort((a, b) => b.step - a.step)[0];
  const nextStep = (last?.step ?? 0) + 1;
  if (stopped || nextStep > LAST_STEP) return { nextStep: null, dueOn: null, due: false };
  if (!last) return { nextStep: 1, dueOn: null, due: true };
  const due = new Date(Date.parse(last.sentAt) + SEQUENCE[nextStep - 1].waitDays * 86_400_000);
  const dueOn = due.toISOString().slice(0, 10);
  return { nextStep, dueOn, due: dueOn <= now.toISOString().slice(0, 10) };
}

/** "Chicago, IL" or "Austin TX" -> { city, state }. */
export function parsePlace(location: string | null | undefined): { city: string; state: string } {
  const m = /^\s*(.*?)[,\s]+([A-Za-z]{2})\s*$/.exec(location ?? "");
  return m ? { city: m[1].trim(), state: m[2].toUpperCase() } : { city: (location ?? "").split(",")[0].trim(), state: "" };
}

/**
 * "Get Official" journey: the steps that turn an artist into a real business.
 *
 *   EIN  →  (optional) LLC / corp  →  business bank account  →  PRO  →  claim your tracks
 *
 * Plain data + small pure functions so the page stays simple and everything here is unit
 * tested (tests/official.test.ts). Every outbound link goes through /go/<partner> so we can
 * count how many artists we actually sent to the IRS, the state, a bank or a PRO.
 *
 * Rules that keep this honest:
 *  - The IRS, state filing offices, PROs, The MLC and SoundExchange are free and are NEVER
 *    affiliate links. Only private companies (formation services, banks) can carry a referral
 *    URL, set through an env var (see .env.example). Without the env var we send people to the
 *    company's normal homepage.
 *  - We never ask for, store or send a Social Security number. The artist types it only on IRS.gov.
 *
 * IRS facts checked on irs.gov "Get an employer identification number" on 2026-10-07:
 * free, online, one session (15 minutes idle timeout), 1 EIN per responsible party per day,
 * LLCs/corps must form with the state first, hours below.
 * Educational guidance only, not legal or tax advice.
 */

export type StepId = "entity" | "ein" | "bank" | "pro" | "claim";
export type Path = "sole-prop" | "company";

export const STEP_IDS: readonly StepId[] = ["entity", "ein", "bank", "pro", "claim"] as const;

export function isStepId(v: unknown): v is StepId {
  return typeof v === "string" && (STEP_IDS as readonly string[]).includes(v);
}

export interface Partner {
  id: string;
  name: string;
  step: StepId;
  /** Default destination (the company's own site). */
  url: string;
  /** One line on who it's best for. */
  blurb: string;
  /** free = government / nonprofit / free service. partner = private company, may pay a referral fee. */
  kind: "free" | "partner";
  /** Env var holding a referral URL. Only for kind "partner". */
  affiliateEnv?: string;
}

export const IRS_EIN_URL = "https://sa.www4.irs.gov/modiein/individual/index.jsp";
export const IRS_EIN_INFO_URL =
  "https://www.irs.gov/businesses/small-businesses-self-employed/get-an-employer-identification-number";

export const PARTNERS: Partner[] = [
  // ── EIN ──
  { id: "irs-ein", name: "IRS.gov EIN application", step: "ein", url: IRS_EIN_URL, blurb: "Review the official IRS application route and current requirements before beginning.", kind: "free" },
  { id: "irs-ein-info", name: "IRS EIN information page", step: "ein", url: IRS_EIN_INFO_URL, blurb: "Hours, rules and other ways to apply (phone, fax, mail).", kind: "free" },

  // ── Entity (optional) ──
  { id: "rocketlawyer", name: "Rocket Lawyer", step: "entity", url: "https://www.rocketlawyer.com/", blurb: "Forms your LLC plus legal documents and on-demand attorney help.", kind: "partner", affiliateEnv: "AFFILIATE_URL_ROCKETLAWYER" },
  { id: "legalzoom", name: "LegalZoom", step: "entity", url: "https://www.legalzoom.com/", blurb: "Filing plus legal documents and attorney plans.", kind: "partner", affiliateEnv: "AFFILIATE_URL_LEGALZOOM" },
  { id: "every", name: "Every", step: "entity", url: "https://www.every.io/", blurb: "Company formation bundled with banking, bookkeeping and taxes.", kind: "partner", affiliateEnv: "AFFILIATE_URL_EVERY" },

  // ── Bank ──
  { id: "found", name: "Found", step: "bank", url: "https://found.com/", blurb: "Built for self-employed people. Tracks expenses and sets aside taxes.", kind: "partner", affiliateEnv: "AFFILIATE_URL_FOUND" },
  { id: "novo", name: "Novo", step: "bank", url: "https://www.novo.co/", blurb: "Simple online business checking for small businesses.", kind: "partner", affiliateEnv: "AFFILIATE_URL_NOVO" },
  { id: "bluevine", name: "Bluevine", step: "bank", url: "https://www.bluevine.com/", blurb: "Online business checking that pays interest on balances.", kind: "partner", affiliateEnv: "AFFILIATE_URL_BLUEVINE" },
  { id: "relay", name: "Relay", step: "bank", url: "https://relayfi.com/", blurb: "Multiple accounts to split money into buckets (taxes, recording, marketing).", kind: "partner", affiliateEnv: "AFFILIATE_URL_RELAY" },
  { id: "mercury", name: "Mercury", step: "bank", url: "https://mercury.com/", blurb: "Online banking that fits LLCs and corporations well.", kind: "partner", affiliateEnv: "AFFILIATE_URL_MERCURY" },

  // ── PRO ──
  { id: "bmi", name: "BMI", step: "pro", url: "https://www.bmi.com/join", blurb: "Check current songwriter eligibility, fees and terms on BMI's own site.", kind: "free" },
  { id: "ascap", name: "ASCAP", step: "pro", url: "https://www.ascap.com/join", blurb: "Check current songwriter eligibility, fees and terms on ASCAP's own site.", kind: "free" },
  { id: "sesac", name: "SESAC", step: "pro", url: "https://www.sesac.com/", blurb: "Invitation only. Worth knowing about, but most artists start with BMI or ASCAP.", kind: "free" },

  // ── Claim & register your tracks ──
  { id: "mlc", name: "The MLC", step: "claim", url: "https://www.themlc.com/", blurb: "Free. Collects mechanical royalties from US streaming for your songs.", kind: "free" },
  { id: "soundexchange", name: "SoundExchange", step: "claim", url: "https://www.soundexchange.com/", blurb: "Free. Collects digital radio royalties (Pandora, SiriusXM) for your recordings.", kind: "free" },
  { id: "spotify-artists", name: "Spotify for Artists", step: "claim", url: "https://artists.spotify.com/", blurb: "Claim your artist profile: photo, bio, stats and playlist pitching.", kind: "free" },
  { id: "apple-artists", name: "Apple Music for Artists", step: "claim", url: "https://artists.apple.com/", blurb: "Claim your Apple Music profile and see who's listening.", kind: "free" },
  { id: "youtube-artists", name: "YouTube for Artists", step: "claim", url: "https://artists.youtube/", blurb: "Get an Official Artist Channel and merge your music in one place.", kind: "free" },
  { id: "amazon-artists", name: "Amazon Music for Artists", step: "claim", url: "https://artists.amazonmusic.com/", blurb: "Claim your Amazon Music profile and stats.", kind: "free" },
];

/** Partner ids look like "rocketlawyer"; state filing offices use "state-DE" (handled in the route). */
export function getPartner(id: string): Partner | undefined {
  return PARTNERS.find((p) => p.id === id);
}

export function partnersFor(step: StepId): Partner[] {
  return PARTNERS.filter((p) => p.step === step);
}

/**
 * Where /go/<id> sends people. A referral URL from env wins only for private partners and only
 * when it is https. Free/government links ignore env entirely.
 */
export function resolvePartnerUrl(p: Partner, env: Record<string, string | undefined> = process.env): string {
  if (p.kind !== "partner" || !p.affiliateEnv) return p.url;
  const override = env[p.affiliateEnv]?.trim();
  if (override && /^https:\/\//i.test(override)) return override;
  return p.url;
}

/** Tracked outbound link. `journey` is the anonymous id kept on the device. */
export function goHref(partnerId: string, journey?: string | null): string {
  return journey ? `/go/${partnerId}?j=${encodeURIComponent(journey)}` : `/go/${partnerId}`;
}

export interface JourneyStep {
  id: StepId;
  title: string;
  /** One plain-English line on what this is and why. */
  summary: string;
  cost: string;
  time: string;
  optional?: boolean;
  /** What the "I did it" button says. */
  doneLabel: string;
}

export const STEPS: Record<StepId, JourneyStep> = {
  entity: {
    id: "entity",
    title: "Form your LLC or corporation",
    summary: "Optional. Compare entity options and their limits before filing with your state. An LLC does not remove every personal liability.",
    cost: "Check your state's current filing fee",
    time: "Check your state's current processing times",
    optional: true,
    doneLabel: "My company is formed",
  },
  ein: {
    id: "ein",
    title: "Get your EIN",
    summary: "A federal tax ID from the IRS. Apply free if eligible. An EIN does not replace your SSN on every tax or bank form; follow the instructions for your entity.",
    cost: "Free (never pay a website for it)",
    time: "Check current IRS eligibility and application options",
    doneLabel: "I got my EIN",
  },
  bank: {
    id: "bank",
    title: "Open a business bank account",
    summary: "Keep business income and expenses separate for clearer records. Compare account requirements, fees and terms before applying.",
    cost: "Check the bank's current fees",
    time: "Varies by bank and verification",
    doneLabel: "My business account is open",
  },
  pro: {
    id: "pro",
    title: "Join a PRO",
    summary: "Compare societies for your country, rights role and existing agreements. Check eligibility and terms before choosing; affiliation alone does not register every work.",
    cost: "Check the selected society's current fees",
    time: "Varies by society and application",
    doneLabel: "I joined a PRO",
  },
  claim: {
    id: "claim",
    title: "Register and claim your tracks",
    summary: "Review the relevant song, recording and artist-profile destinations for your country and rights. A checklist cannot guarantee every royalty will be collected.",
    cost: "Check each destination's current terms",
    time: "Varies by destination and verification",
    doneLabel: "My tracks are registered and claimed",
  },
};

/**
 * Step order depends on the path. The IRS says LLCs and corporations must form with the state
 * before applying for an EIN, so "company" puts entity first. Sole proprietors go straight to the
 * EIN and can form an LLC later.
 */
export function orderedSteps(path: Path): JourneyStep[] {
  const ids: StepId[] = path === "company" ? ["entity", "ein", "bank", "pro", "claim"] : ["ein", "bank", "pro", "claim", "entity"];
  return ids.map((id) => STEPS[id]);
}

/** Steps that count toward "officially in business". The optional LLC never blocks it. */
export function requiredSteps(path: Path): StepId[] {
  return path === "company" ? ["entity", "ein", "bank", "pro", "claim"] : ["ein", "bank", "pro", "claim"];
}

export function journeyProgress(path: Path, done: ReadonlySet<StepId>): { done: number; total: number; percent: number; next: StepId | null } {
  const req = requiredSteps(path);
  const count = req.filter((s) => done.has(s)).length;
  const next = orderedSteps(path).find((s) => !done.has(s.id))?.id ?? null;
  return { done: count, total: req.length, percent: Math.round((count / req.length) * 100), next };
}

// ───────────────────────── IRS hours ─────────────────────────

/** Minutes after midnight Eastern, per weekday (0 = Sunday). Windows can cross midnight. */
interface Window {
  day: number;
  start: number;
  end: number;
}

/** Mon–Fri 6:00 a.m.–1:00 a.m. (next day), Sat 6:00 a.m.–9:00 p.m., Sun 6:00 p.m.–midnight. */
const IRS_WINDOWS: Window[] = [
  { day: 0, start: 18 * 60, end: 24 * 60 },
  ...[1, 2, 3, 4, 5].map((day) => ({ day, start: 6 * 60, end: 25 * 60 })),
  { day: 6, start: 6 * 60, end: 21 * 60 },
];

export const IRS_HOURS_TEXT = "Mon–Fri 6 a.m.–1 a.m., Sat 6 a.m.–9 p.m., Sun 6 p.m.–midnight (Eastern)";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function easternParts(now: Date): { day: number; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { day, minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

function fmtTime(minutes: number): string {
  const m = minutes % (24 * 60);
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const suffix = h < 12 ? "a.m." : "p.m.";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return mm === 0 ? `${h12} ${suffix}` : `${h12}:${String(mm).padStart(2, "0")} ${suffix}`;
}

export interface IrsStatus {
  open: boolean;
  /** Plain sentence for the page, e.g. "Open now until 1 a.m. Eastern". */
  message: string;
}

/** Is the IRS online EIN application open right now? */
export function irsEinStatus(now: Date = new Date()): IrsStatus {
  const { day, minutes } = easternParts(now);
  // Weekly minute index, so windows that run past midnight (Mon–Fri until 1 a.m.) just work.
  const week = 7 * 24 * 60;
  const t = day * 24 * 60 + minutes;
  for (const w of IRS_WINDOWS) {
    const s = w.day * 24 * 60 + w.start;
    const e = w.day * 24 * 60 + w.end;
    for (const shift of [0, -week]) {
      if (t >= s + shift && t < e + shift) {
        return { open: true, message: `Open now until ${fmtTime(w.end)} Eastern` };
      }
    }
  }
  // Closed: find the next opening.
  let best: { at: number; w: Window } | null = null;
  for (const w of IRS_WINDOWS) {
    let s = w.day * 24 * 60 + w.start;
    if (s <= t) s += week;
    if (!best || s < best.at) best = { at: s, w };
  }
  const w = best!.w;
  const dayLabel = w.day === day ? "today" : w.day === (day + 1) % 7 ? "tomorrow" : DAY_NAMES[w.day];
  return { open: false, message: `Closed right now. Opens ${dayLabel} at ${fmtTime(w.start)} Eastern` };
}

// ───────────────────────── EIN prep worksheet ─────────────────────────

/** What the IRS form asks for, in the order it asks. No SSN field on purpose. */
export const EIN_PREP: Array<{ q: string; tip: string }> = [
  { q: "What type of business?", tip: "Just you, no LLC: choose Sole Proprietor. Formed an LLC or corp: choose that (form it with the state first)." },
  { q: "Your legal name and address", tip: "Exactly as it appears on your ID. Use a mailing address you check: the IRS mails a copy of your letter." },
  { q: "Business name (optional for sole proprietors)", tip: "Your artist or label name can go in 'trade name' (DBA)." },
  { q: "Why are you applying?", tip: "Starting a new business, or banking purposes." },
  { q: "When did you start?", tip: "The month and year you started making money from music is fine." },
  { q: "What do you do?", tip: "Pick 'Other', then describe it, e.g. 'Music recording, performance and songwriting'." },
  { q: "Employees in the next 12 months?", tip: "Count employees based on the actual working relationship. Per-project payment alone does not decide contractor status; review IRS classification guidance when unsure." },
  { q: "How do you want your letter?", tip: "Pick 'Receive letter online' so you can download your EIN confirmation (CP 575) as a PDF right away." },
];

export const OFFICIAL_DISCLAIMER =
  "Educational guidance, not legal, tax or financial advice. Linked organizations set their own eligibility, fees and terms. The IRS does not charge for an EIN. Some bank and formation partner links may pay Artispreneur a referral fee. Check current provider terms before choosing a service.";

export function isValidEmail(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && v.length <= 200;
}

/** Anonymous journey ids are random UUIDs made in the browser. */
export function isValidJourneyId(v: unknown): v is string {
  return typeof v === "string" && /^[A-Za-z0-9-]{8,64}$/.test(v);
}

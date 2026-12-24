import { isValidSiteSlug } from "../epk/publish";
import { checkDraft, DRAFT_CRITERIA, verifyCompletion } from "../rostr/verification";

export const BOOKING_JOB = "booking-follow-up";
export const MAX_PASTE = 24_000;
const REVIEW = "Artist reviews and approves the draft before using it";
const CHECKS = [...Object.values(DRAFT_CRITERIA), REVIEW];
const unsafe = /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/;
const email = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i;
const notForDraft = /(?:https?:\/\/|www\.|\b\S+@\S+\b|\b(?:ssn|itin|passcode|routing number|account number|password)\b|\b\d{3}[- ]?\d{2}[- ]?\d{4}\b|(?:\d[ -]?){12,}|[<>])/i;
const oneLine = (s: string) => s.trim().replace(/\s+/g, " ");

/** The pasted thread never leaves the browser. Only an artist-selected short fact goes to the job. */
export function selectedBookingDetail(paste: string, detail: string): string | null {
  if (!paste.trim() || paste.length > MAX_PASTE || !cleanDetail(detail)) return null;
  const normalized = oneLine(detail);
  return paste.split(/\r?\n/).some((line) => oneLine(line.replace(/^\s*>+\s?/, "")).includes(normalized)) ? normalized : null;
}

/** Only the first header block may suggest fields; never pick an address from quoted replies. */
export function readPastedBookingHeaders(paste: string): { subject: string; suggestedTo: string; detail: string } {
  const empty = { subject: "", suggestedTo: "", detail: "" };
  if (paste.length > MAX_PASTE) return empty;
  const lines = paste.trimStart().split(/\r?\n/, 25);
  let subject = "", suggestedTo = "";
  const seen = new Set<string>();
  for (const line of lines) {
    const match = /^(from|to|cc|date|sent|subject):[ \t]*(.+)$/i.exec(line);
    if (!match) break;
    const key = match[1].toLowerCase();
    if (seen.has(key)) break;
    seen.add(key);
    const text = match[2].trim();
    if (key === "subject" && text.length <= 180 && !unsafe.test(text) && !notForDraft.test(text)) subject = text;
    if (key === "from") {
      const address = /^(?:[^<>]*<([^<>]+)>|([^<>]+))$/.exec(text);
      const value = (address?.[1] ?? address?.[2] ?? "").trim();
      if (email.test(value) && value.length <= 254) suggestedTo = value;
    }
  }
  const withoutPrefix = subject.replace(/^(?:(?:re|fwd?):\s*)+/i, "");
  return { subject, suggestedTo, detail: cleanDetail(withoutPrefix) ?? "" };
}

function cleanDetail(value: string): string | null {
  if (value.length > 160 || unsafe.test(value) || notForDraft.test(value)) return null;
  const text = oneLine(value);
  return text.length >= 3 && text.toLowerCase() !== text.toUpperCase() ? text : null;
}

export type BookingInput = { to: string; subject: string; detail: string; epkId: string };

export function readBookingInput(value: unknown): BookingInput | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const j = value as Record<string, unknown>;
  if (Object.keys(j).some((key) => !["to", "subject", "detail", "epkId"].includes(key))) return null;
  const { to, subject, detail, epkId } = j;
  if (typeof to !== "string" || to.length > 254 || unsafe.test(to) || !email.test(to.trim())) return null;
  if (typeof subject !== "string" || subject.length > 180 || unsafe.test(subject) || !subject.trim() || notForDraft.test(subject)) return null;
  if (typeof detail !== "string" || typeof epkId !== "string" || !/^[a-z0-9][a-z0-9_-]{0,119}$/i.test(epkId)) return null;
  const context = cleanDetail(detail);
  return context ? { to: to.trim(), subject: subject.trim(), detail: context, epkId } : null;
}

/** Pure, zero-model job. No email, connector call, or private-thread persistence. */
export function buildBookingDraft(input: BookingInput, slug: string, evidenceId: string) {
  if (!isValidSiteSlug(slug)) throw new Error("invalid_published_epk");
  const epkUrl = `https://www.artispreneur.com/sites/${slug}`;
  const subject = /^re:/i.test(input.subject) ? input.subject : `Re: ${input.subject}`;
  const body = `Hi there,\n\nI wanted to follow up on our booking conversation about ${input.detail}. Is this still something you'd like to discuss?\n\nHere's my press kit if it's helpful: ${epkUrl}\n\nThanks for your time.`;
  const checks = checkDraft(`${input.subject}\n${input.detail}\n${epkUrl}`, `${subject}\n${body}`, CHECKS, evidenceId);
  if (checks.some((check) => check.state === "failed")) return null;
  return {
    to: input.to, subject, body, epkUrl,
    status: "draft_pending_review" as const,
    verification: verifyCompletion("Prepare a booking follow-up for the artist to review", CHECKS, checks),
  };
}

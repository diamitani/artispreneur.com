/**
 * The EIN walkthrough, ported from github.com/diamitani/irs-ein-registration (SKILL.md):
 * IRS hours, eligibility stops, one question at a time, a summary, and a hard submit gate.
 * One deliberate difference: there is no SSN/ITIN question. The artist types it on IRS.gov.
 * Pure and stateless: pass every answer so far, get the next step back.
 */
export const IRS_EIN_URL = "https://www.irs.gov/businesses/small-businesses-self-employed/get-an-employer-identification-number";

/** Hours and outage as listed on IRS_EIN_URL, read 2026-12-23. Re-check when the IRS changes them. */
export const IRS_HOURS = "Eastern Time: Mon-Fri 6am-1am (next day), Sat 6am-9pm, Sun 6pm-midnight";
const OUTAGES = [{ from: "2026-12-29T19:00:00Z", to: "2027-01-04T11:00:00Z", label: "Dec 29 2pm to Jan 4 6am Eastern" }];

export function irsWindow(now: Date): { open: boolean; note: string } {
  const outage = OUTAGES.find((o) => now >= new Date(o.from) && now < new Date(o.to));
  if (outage) return { open: false, note: `The IRS online EIN tool has a planned outage from ${outage.label}.` };
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", hour: "numeric", hourCycle: "h23" })
    .formatToParts(now).map((p) => [p.type, p.value]));
  const hour = Number(parts.hour);
  const day = parts.weekday;
  const afterMidnight = hour < 1 && ["Tue", "Wed", "Thu", "Fri", "Sat"].includes(day);
  const open = afterMidnight
    || (day === "Sat" ? hour >= 6 && hour < 21 : day === "Sun" ? hour >= 18 : hour >= 6);
  const upcoming = OUTAGES.find((o) => now < new Date(o.from) && new Date(o.from).getTime() - now.getTime() < 14 * 86_400_000);
  const warning = upcoming ? ` Note: planned outage ${upcoming.label}.` : "";
  return { open, note: `${open ? "The IRS online EIN tool is open now." : "The IRS online EIN tool is closed now."} Hours, ${IRS_HOURS}.${warning}` };
}

export const ENTITY_TYPES = ["Sole proprietor", "LLC", "Corporation", "Partnership"] as const;

type Question = { key: string; ask: string; optional?: boolean; when?: (a: EinAnswers) => boolean };
export type EinAnswers = Record<string, string | undefined>;

const registeredEntity = (a: EinAnswers) => /llc|corp|partnership/i.test(a.entityType ?? "");

export const EIN_QUESTIONS: Question[] = [
  { key: "entityType", ask: `What type of entity? ${ENTITY_TYPES.map((t, i) => `${i + 1}. ${t}`).join("  ")}` },
  { key: "stateRegistered", ask: "Is it registered with your state's Secretary of State? (yes/no)", when: registeredEntity },
  { key: "einToday", ask: "Has the responsible party already gotten an EIN today? (yes/no)" },
  { key: "legalName", ask: "Legal name (exactly as registered)?" },
  { key: "tradeName", ask: "Trade name or DBA? (say none to skip)", optional: true },
  { key: "responsibleParty", ask: "Responsible party's full name?" },
  { key: "street", ask: "Street address?" },
  { key: "city", ask: "City?" },
  { key: "state", ask: "State (2 letters)?" },
  { key: "zip", ask: "ZIP code?" },
  { key: "county", ask: "County and state where the business is located?" },
  { key: "reason", ask: "Reason for applying? (new business, hired employees, banking, changed entity type, bought a business, other)" },
  { key: "startDate", ask: "Date the business started (MM/DD/YYYY)?" },
  { key: "closingMonth", ask: "Closing month of your accounting year? (usually December)" },
  { key: "employees", ask: "Employees you expect in the next 12 months?" },
  { key: "activity", ask: "Principal business activity?" },
  { key: "product", ask: "Main product or service?" },
  { key: "priorEin", ask: "Has this business had an EIN before? (yes/no)" },
];

const TAX_ID = /\b\d{3}[- ]?\d{2}[- ]?\d{4}\b|\b\d{2}-\d{7}\b/;
const yes = (v?: string) => /^\s*y(es)?\b/i.test(v ?? "");
const no = (v?: string) => /^\s*no?\b/i.test(v ?? "");

export type EinStep =
  | { status: "refused" | "stop"; message: string }
  | { status: "ask"; key: string; question: string; answered: number }
  | { status: "review"; answerSheet: string; gate: string };

export function nextEinStep(answers: EinAnswers): EinStep {
  if (Object.values(answers).some((v) => v && TAX_ID.test(v))) {
    return { status: "refused", message: "That looks like a tax ID. Do not repeat or save it. The artist types it only on IRS.gov." };
  }
  // Stops come first, as soon as the answer that triggers them exists.
  if (registeredEntity(answers) && no(answers.stateRegistered)) return { status: "stop", message: "Register with your state first, then come back for the EIN." };
  if (yes(answers.einToday)) return { status: "stop", message: "The IRS limit is 1 EIN per responsible party per day. Try again tomorrow." };

  const applicable = EIN_QUESTIONS.filter((q) => !q.when || q.when(answers));
  let answered = 0;
  for (const q of applicable) {
    if (!answers[q.key]?.trim() && !(q.optional && answers[q.key] !== undefined)) return { status: "ask", key: q.key, question: q.ask, answered };
    // A yes/no gate that got neither is asked again, never assumed.
    if ((q.key === "stateRegistered" || q.key === "einToday") && !yes(answers[q.key]) && !no(answers[q.key])) {
      return { status: "ask", key: q.key, question: q.ask, answered };
    }
    answered++;
  }
  const label = (key: string) => EIN_QUESTIONS.find((q) => q.key === key)!.ask.split("?")[0];
  const answerSheet = [
    ...applicable.map((q) => `- ${label(q.key)}: ${answers[q.key]?.trim() || "none"}`),
    "- SSN or ITIN: you type it on IRS.gov. It is never shared here.",
  ].join("\n");
  return { status: "review", answerSheet, gate: "Check every line. Nothing is submitted until you say yes, and you press Submit on the IRS form yourself." };
}

/**
 * Artist contacts (the artist's private mini CRM): types, labels and input
 * validation. Pure module with no server-only imports, so the API route, the
 * UI and the tests can all share it.
 */
import { z } from "zod";

export const CONTACT_ROLES = ["booker", "press", "curator", "label", "collaborator", "other"] as const;
export type ContactRole = (typeof CONTACT_ROLES)[number];

export const CONTACT_STAGES = ["to_contact", "pitched", "replied", "won", "dead"] as const;
export type ContactStage = (typeof CONTACT_STAGES)[number];

export const ROLE_LABELS: Record<ContactRole, string> = {
  booker: "Booker / venue",
  press: "Press",
  curator: "Playlist curator",
  label: "Label / A&R",
  collaborator: "Collaborator",
  other: "Other",
};

export const STAGE_LABELS: Record<ContactStage, string> = {
  to_contact: "To contact",
  pitched: "Pitched",
  replied: "Replied",
  won: "Booked / placed",
  dead: "Not a fit",
};

/** Hard cap per artist so a runaway client can't fill the table. */
export const MAX_CONTACTS_PER_USER = 500;

/** Empty strings from forms become null so the DB never stores "". */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

const optionalDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  .optional()
  .nullable()
  .or(z.literal("").transform(() => null));

/** Fields shared by create and update. No defaults here: PATCH must never reset what it didn't send. */
const contactFields = {
  name: z.string().trim().min(1, "Name is required").max(120),
  role: z.enum(CONTACT_ROLES),
  email: optionalText(200),
  url: optionalText(500),
  stage: z.enum(CONTACT_STAGES),
  notes: optionalText(2000),
  nextFollowUp: optionalDate,
};

export const ContactCreateSchema = z.object({
  ...contactFields,
  role: contactFields.role.default("other"),
  stage: contactFields.stage.default("to_contact"),
});

/** PATCH accepts any subset of the fields and applies no defaults. */
export const ContactUpdateSchema = z.object(contactFields).partial();

export type ContactCreateInput = z.infer<typeof ContactCreateSchema>;
export type ContactUpdateInput = z.infer<typeof ContactUpdateSchema>;

export interface ArtistContact {
  id: string;
  name: string;
  role: ContactRole;
  email: string | null;
  url: string | null;
  stage: ContactStage;
  notes: string | null;
  nextFollowUp: string | null;
  lastContactedAt: string | null;
  updatedAt: string;
}

/** Map a DB row to the shape the UI uses. Unknown values fall back safely. */
export function contactFromRow(row: Record<string, unknown>): ArtistContact {
  const role = CONTACT_ROLES.includes(row.role as ContactRole) ? (row.role as ContactRole) : "other";
  const stage = CONTACT_STAGES.includes(row.stage as ContactStage) ? (row.stage as ContactStage) : "to_contact";
  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    role,
    email: (row.email as string | null) ?? null,
    url: (row.url as string | null) ?? null,
    stage,
    notes: (row.notes as string | null) ?? null,
    nextFollowUp: (row.next_follow_up as string | null) ?? null,
    lastContactedAt: (row.last_contacted_at as string | null) ?? null,
    updatedAt: String(row.updated_at ?? ""),
  };
}

/**
 * Turn validated input into DB columns. Only keys the caller sent are
 * included, so a PATCH never wipes fields it didn't mention. Moving a contact
 * to "pitched" stamps last_contacted_at.
 */
export function rowFromInput(input: ContactUpdateInput, now = new Date()): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (input.name !== undefined) row.name = input.name;
  if (input.role !== undefined) row.role = input.role;
  if (input.email !== undefined) row.email = input.email;
  if (input.url !== undefined) row.url = input.url;
  if (input.stage !== undefined) {
    row.stage = input.stage;
    if (input.stage === "pitched") row.last_contacted_at = now.toISOString();
  }
  if (input.notes !== undefined) row.notes = input.notes;
  if (input.nextFollowUp !== undefined) row.next_follow_up = input.nextFollowUp;
  return row;
}

/** A follow-up is due when its date is today or earlier and the contact is still open. */
export function isFollowUpDue(c: Pick<ArtistContact, "nextFollowUp" | "stage">, today = new Date()): boolean {
  if (!c.nextFollowUp || c.stage === "won" || c.stage === "dead") return false;
  return c.nextFollowUp <= today.toISOString().slice(0, 10);
}

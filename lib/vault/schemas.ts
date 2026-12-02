/**
 * Request shapes for the Contracts API. Pure (no server imports) so tests and
 * routes can share them; the route guards live in lib/vault/api.ts.
 */
import { z } from "zod";
import { IDENTITY_FIELDS } from "@/lib/contracts/prefill";

const short = (n: number) => z.string().trim().max(n).default("");

export const IdentitySchema = z.object(
  Object.fromEntries(IDENTITY_FIELDS.map((f) => [f, short(200)])) as Record<(typeof IDENTITY_FIELDS)[number], ReturnType<typeof short>>,
);

export const CounterpartySchema = z.object({
  name: short(200),
  company: short(200),
  email: short(200),
  address: short(300),
});

export const TermsSchema = z.object({
  effectiveDate: z
    .string()
    .trim()
    .regex(/^(\d{4}-\d{2}-\d{2})?$/, "Use a date like 2026-10-06.")
    .default(""),
  governingState: short(80),
  workTitle: short(200),
  isrc: short(20),
  fee: short(200),
  term: short(200),
});

export const CreateContractSchema = z.object({
  templateId: z.string().trim().min(2).max(80),
  yourSide: z.number().int().min(0).max(1).default(0),
  you: IdentitySchema,
  counterparty: CounterpartySchema,
  terms: TermsSchema,
  answers: z.array(z.string().max(1200)).max(20).default([]),
  trackId: z.string().uuid().nullable().optional(),
  includeSplits: z.boolean().default(false),
  saveIdentity: z.boolean().default(true),
  /** Optional section to file the new contract in. Checked against the artist's own sections. */
  folderId: z.string().uuid().nullable().optional(),
});

export const UpdateContractSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    status: z.enum(["draft", "final", "sent", "signed", "archived"]).optional(),
    body: z.string().min(1).max(400000).optional(),
    /** Move to a section, or null to take it out of its section. */
    folderId: z.string().uuid().nullable().optional(),
  })
  .refine(
    (v) => v.title !== undefined || v.status !== undefined || v.body !== undefined || v.folderId !== undefined,
    "Nothing to update.",
  );

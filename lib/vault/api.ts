/**
 * Shared guards for The Artist Vault API routes.
 */
import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient, getRequestUser, isSupabaseConfigured, type RequestUser } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { IDENTITY_FIELDS } from "@/lib/contracts/prefill";
import type { SupabaseClient } from "@supabase/supabase-js";

export const MIGRATION_NOTICE = "The Artist Vault's contract storage isn't set up yet. Apply migration 024 in Supabase.";

/** Signed-in user + service client, optionally rate limited. Returns a response on failure. */
export async function requireVaultUser(
  rateBucket?: "vault-contracts" | "vault-contracts-ai",
): Promise<{ user: RequestUser; sb: SupabaseClient } | { error: NextResponse }> {
  if (!isSupabaseConfigured()) {
    return { error: NextResponse.json({ error: "Storage isn't configured in this environment." }, { status: 503 }) };
  }
  const user = await getRequestUser();
  if (!user) return { error: NextResponse.json({ error: "Sign in required." }, { status: 401 }) };
  if (rateBucket) {
    const rate = await checkEndpointRateLimit(user.id, rateBucket);
    if (!rate.allowed) {
      return {
        error: NextResponse.json(
          { error: `Too many requests. Try again in ${rate.retryAfterSeconds} seconds.` },
          { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
        ),
      };
    }
  }
  return { user, sb: createServiceClient() };
}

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
});

export const UpdateContractSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    status: z.enum(["draft", "final", "sent", "signed", "archived"]).optional(),
    body: z.string().min(1).max(400000).optional(),
  })
  .refine((v) => v.title !== undefined || v.status !== undefined || v.body !== undefined, "Nothing to update.");

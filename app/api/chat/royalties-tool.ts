/**
 * Chat tool for the PRO & Royalties work (Release Manager / Business Manager).
 * Plans a portal registration from non-sensitive facts and returns a review
 * link. It cannot see, accept or return a tax ID or card, and it cannot
 * confirm or submit: the artist does both in /app/royalties/runs/<id>.
 */
import { tool } from "ai";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DESTINATIONS, apiSummary } from "@/lib/royalties/destinations";
import { containsSensitive } from "@/lib/mcp/royalties-tools";
import { buildLlcHandoff } from "@/lib/llc/states";

export const ROYALTIES_PLAN_TOOL_NAME = "plan_royalty_registration";

export function createRoyaltiesPlanTool(ctx: { sb: SupabaseClient; userId: string }) {
  return tool({
    description:
      "Plan a royalties registration or claim that Artispreneur's portal runner fills for the artist (BMI, ASCAP, The MLC, SoundExchange, IRS EIN). " +
      "Use after the artist chose a destination and gave their non-sensitive details. NEVER ask for, repeat or pass an SSN, ITIN, EIN or card number: tell the artist to add it in the secure form on the review page. " +
      "Most PROs have no public registration API, so this builds a reviewed portal plan; nothing is submitted until the artist confirms it in the app. Give them the review_url. " +
      "For llc_formation it returns a copy-ready hand-off (official state link, answers to paste, fee) instead of a runner plan; relay reply_template as written.",
    inputSchema: z.object({
      destination: z.enum(["bmi", "ascap", "sesac", "gmr", "mlc", "soundexchange", "songtrust", "irs-ein", "state-sos"]),
      purpose: z.enum(["writer_registration", "publisher_registration", "work_registration", "claim", "ein", "llc_formation"]),
      profile: z
        .object({
          legalFirstName: z.string().optional(),
          legalLastName: z.string().optional(),
          stageName: z.string().optional(),
          email: z.string().optional(),
          phone: z.string().optional(),
          addressLine1: z.string().optional(),
          city: z.string().optional(),
          region: z.string().optional(),
          postalCode: z.string().optional(),
          country: z.string().optional(),
          publisherName: z.string().optional(),
          citizenship: z.string().optional(),
        })
        .optional()
        .describe("Only what the artist said. Date of birth and tax IDs are entered by the artist on the review page."),
      llc: z.object({ state: z.string().describe("State name or 2-letter code"), name: z.string().describe("Proposed LLC name"), registeredAgent: z.string().optional() }).optional().describe("For llc_formation with destination state-sos."),
      work: z
        .object({ title: z.string(), isrc: z.string().optional(), writers: z.array(z.object({ name: z.string(), share: z.number(), ipi: z.string().optional() })) })
        .optional(),
    }),
    execute: async (input) => {
      if (containsSensitive(input)) {
        return { planned: false, error: "Refused: that looks like a tax ID or card number. Ask the artist to enter it only in the secure form at /app/royalties. Do not repeat it." };
      }
      if (input.purpose === "llc_formation") {
        if (!input.llc?.state || !input.llc.name) return { planned: false, error: "Ask the artist for the state and the LLC name first." };
        const h = buildLlcHandoff({ ...input.profile, state: input.llc.state, name: input.llc.name, registeredAgent: input.llc.registeredAgent });
        if (!h) return { planned: false, error: "Unknown state. Ask which U.S. state." };
        return {
          planned: false,
          handoff: true,
          ...h,
          next: "Paste reply_template to the artist word for word. Do not mention a tax ID, EIN or SSN as part of the state filing. Do not promise the portal runner for LLC formation.",
        };
      }
      const d = DESTINATIONS.find((x) => x.id === input.destination);
      const { CreateRunSchema, createRun } = await import("@/lib/royalties/service");
      const parsed = CreateRunSchema.omit({ taxIdToken: true }).safeParse({ ...input, profile: input.profile ?? {} });
      if (!parsed.success) return { planned: false, error: "Some fields are invalid.", details: parsed.error.flatten().fieldErrors };
      const r = await createRun(ctx.sb, ctx.userId, parsed.data);
      if (!r.ok) {
        return {
          planned: false,
          error: r.error,
          ...(d?.needsTaxId ? { secure_form: "/app/royalties", note: "The artist adds the tax ID there; you never see it." } : {}),
        };
      }
      return {
        planned: true,
        review_url: r.run.review_url,
        status: r.run.status,
        missing_fields: r.missing,
        api_reality: d ? apiSummary(d) : undefined,
        fee_note: d?.feeNote,
        next: "Send the artist to review_url: they add their tax ID in the secure form (if needed), check every field and confirm. Pauses for login, ID checks and payment are done by the artist in Live View.",
      };
    },
  });
}

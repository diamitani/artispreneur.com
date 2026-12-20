/**
 * Claim, correction, and permissioned contact-routing rules.
 *
 * Contact requests are queued, never sent, by this module. Sending requires
 * Patrick's separate approval and a reviewed delivery path.
 */
import { domainOf, normalizeEmail } from "./normalize";
import { isUsableContactRoute } from "./privacy";
import type { TalentContactPoint, TalentEntity } from "./types";

export type ClaimEvidence =
  | "matching_email"
  | "matching_domain"
  | "social_profile"
  | "distributor_or_label"
  | "manual_review";

export function evaluateClaimEvidence(input: {
  claimantEmail: string | null;
  entity: TalentEntity;
  contactPoints: TalentContactPoint[];
  evidence: ClaimEvidence[];
}): { decision: "auto_approve" | "manual_review" | "reject"; reasons: string[] } {
  const reasons: string[] = [];
  const email = normalizeEmail(input.claimantEmail);
  if (!email) return { decision: "reject", reasons: ["valid_claimant_email_required"] };

  const emailMatches = input.contactPoints.some(
    (point) => point.channel === "email" && point.normalizedValue === email,
  );
  if (emailMatches) reasons.push("claimant_email_matches_private_contact_route");

  const claimantDomain = domainOf(email.split("@")[1]);
  const domainMatches =
    claimantDomain !== null &&
    input.contactPoints.some(
      (point) =>
        point.channel === "email" &&
        point.normalizedValue?.endsWith(`@${claimantDomain}`),
    );
  if (domainMatches) reasons.push("claimant_domain_matches_contact_route");

  const strongEvidence = input.evidence.filter((e) =>
    ["social_profile", "distributor_or_label", "manual_review"].includes(e),
  );
  if (emailMatches && strongEvidence.length > 0) {
    return { decision: "auto_approve", reasons };
  }
  if (emailMatches || domainMatches || strongEvidence.length > 0) {
    return { decision: "manual_review", reasons };
  }
  return { decision: "manual_review", reasons: ["insufficient_evidence_for_auto_approval"] };
}

export interface ContactRequestInput {
  senderUserId: string;
  entity: TalentEntity;
  contactPoints: TalentContactPoint[];
  purpose: string;
  message: string;
  recentRequestsFromSender: number;
  recentRequestsToEntity: number;
}

export function evaluateContactRequest(input: ContactRequestInput): {
  decision: "queue_not_sent" | "reject";
  reasons: string[];
} {
  const reasons: string[] = [];
  if (!input.senderUserId) reasons.push("sign_in_required");
  if (input.purpose.trim().length < 3) reasons.push("purpose_required");
  if (input.message.trim().length < 20) reasons.push("message_too_short");
  if (input.message.length > 4000) reasons.push("message_too_long");
  if (input.recentRequestsFromSender >= 20) reasons.push("sender_rate_limit");
  if (input.recentRequestsToEntity >= 50) reasons.push("entity_rate_limit");
  if (!input.contactPoints.some(isUsableContactRoute)) {
    reasons.push("no_lawful_contact_route");
  }
  if (input.entity.status === "hidden" || input.entity.status === "merged") {
    reasons.push("entity_not_contactable");
  }
  if (reasons.length > 0) return { decision: "reject", reasons };
  return {
    decision: "queue_not_sent",
    reasons: ["queued_for_review_not_sent"],
  };
}

export const CORRECTION_FIELDS = [
  "canonical_name",
  "aliases",
  "city",
  "region",
  "country_code",
  "summary",
  "roles",
  "genres",
  "skills",
  "instruments",
  "languages",
  "organization_name",
  "availability",
  "contact_preferences",
  "hide_profile",
  "delete_profile",
] as const;

export function validateCorrection(field: string, value: unknown): string | null {
  if (!(CORRECTION_FIELDS as readonly string[]).includes(field)) {
    return "unsupported_correction_field";
  }
  if (typeof value === "string" && value.length > 2000) return "correction_too_long";
  if (value === undefined || value === null || value === "") return "correction_value_required";
  return null;
}

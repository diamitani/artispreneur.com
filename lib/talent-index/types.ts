/**
 * Music Talent Index core types.
 *
 * One canonical entity per real-world person, group, company, venue,
 * festival, label, publisher, studio, school, or organization. Roles,
 * relationships, credits, identifiers, and contact routes hang off the
 * entity. Private contact values live only in TalentContactPoint and must
 * never reach a public projection.
 */

export type TalentEntityType =
  | "person"
  | "group"
  | "company"
  | "venue"
  | "festival"
  | "label"
  | "publisher"
  | "studio"
  | "school"
  | "organization";

export type VerificationStatus =
  | "unverified"
  | "source_verified"
  | "claimed"
  | "identity_verified";

export interface TalentEntity {
  id: string;
  publicId: string;
  entityType: TalentEntityType;
  canonicalName: string;
  aliases: string[];
  status: "active" | "inactive" | "deceased" | "dissolved" | "merged" | "hidden";
  city: string | null;
  region: string | null;
  countryCode: string | null;
  summary: string | null;
  roles: string[];
  genres: string[];
  skills: string[];
  instruments: string[];
  languages: string[];
  organizationName: string | null;
  availability: string | null;
  verificationStatus: VerificationStatus;
  /** Verified direct image URL from source, or null. Never fabricated. */
  imageUrl?: string | null;
  /** Public external links only (website/social/music). */
  publicLinks?: { scheme: string; url: string }[];
  /** Latest public follower stat, when the source provides one. */
  followers?: number | null;
  confidence: number;
  completenessScore: number;
  contactabilityScore: number;
  contactRouteExists: boolean;
  lastVerifiedAt: string | null;
  updatedAt: string;
  /** Links to existing Artispreneur systems. Never a parallel universe. */
  artistListingId: string | null;
  directoryListingId: string | null;
  venueId: string | null;
}

/** The only shape public search/profile surfaces may return. */
export type PublicTalentEntity = Omit<
  TalentEntity,
  "artistListingId" | "directoryListingId" | "venueId"
>;

export interface TalentExternalIdentifier {
  entityId: string;
  scheme: string;
  value: string;
  normalizedValue: string;
  url: string | null;
  confidence: number;
  verifiedAt: string | null;
}

export type ContactVisibility = "public_business" | "permissioned" | "private";
export type ConsentStatus = "unknown" | "consented" | "opted_out" | "do_not_contact";

/** Private by default. Never serialize into public search/profile output. */
export interface TalentContactPoint {
  id: string;
  entityId: string;
  channel: "email" | "phone" | "booking_form" | "contact_form" | "social_dm" | "agent_route" | "manager_route";
  value: string | null;
  normalizedValue: string | null;
  routeEntityId: string | null;
  visibility: ContactVisibility;
  lawfulBasis: string | null;
  consentStatus: ConsentStatus;
  verificationStatus: "unverified" | "deliverable" | "bounced" | "confirmed";
  sourceId: string | null;
  verifiedAt: string | null;
}

export interface SourceManifest {
  name: string;
  sourceType: "import" | "api" | "partner_feed" | "user_submission" | "manual" | "open_dataset";
  owner?: string;
  licenseOrTerms: string;
  contactBasis: string;
  homepageUrl?: string;
}

/** A normalized incoming record, before entity resolution. */
export interface IncomingRecord {
  sourceRecordId: string;
  entityType: TalentEntityType;
  canonicalName: string;
  aliases: string[];
  city: string | null;
  region: string | null;
  countryCode: string | null;
  summary: string | null;
  roles: string[];
  genres: string[];
  skills: string[];
  instruments: string[];
  languages: string[];
  organizationName: string | null;
  identifiers: { scheme: string; value: string; url: string | null }[];
  contactPoints: {
    channel: TalentContactPoint["channel"];
    value: string;
    visibility: ContactVisibility;
    lawfulBasis: string | null;
    consentStatus: ConsentStatus;
  }[];
  observedAt: string;
  raw: Record<string, unknown>;
}

export interface MatchCandidate {
  leftId: string;
  rightId: string;
  probability: number;
  reasons: string[];
  decision: "pending" | "merge" | "separate" | "needs_info";
}

export interface ImportReport {
  sourceName: string;
  fileName: string | null;
  fileSha256: string | null;
  mode: "dry-run" | "apply-local" | "apply-supabase";
  rowsRead: number;
  rowsValid: number;
  rowsQuarantined: number;
  quarantineReasons: Record<string, number>;
  entitiesCreated: number;
  entitiesMatched: number;
  duplicatesSkipped: number;
  reviewCandidates: number;
  contactPointsStored: number;
  idempotentRerun: boolean;
}

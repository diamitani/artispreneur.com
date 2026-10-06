/**
 * The Artist Vault contract library — 30 music-business agreements imported
 * from the Contract Agent (diamitani/contract_agent) by
 * scripts/import-contract-library.mjs.
 *
 * `listContracts()` returns card data only (no template text) so public pages
 * and lists stay light. `getLibraryContract()` returns the full template and
 * should only be called on the server.
 */
import library from "@/content/contracts/library.json";

export type ContractCategory =
  | "management_and_booking"
  | "recording_and_production"
  | "songwriting_and_publishing"
  | "licensing"
  | "live_performance_and_venue"
  | "brand_and_content"
  | "release_forms"
  | "business_formation"
  | "protective_and_general";

export type RiskSeverity = "red" | "yellow" | "green";

export interface RiskFlag {
  severity: RiskSeverity;
  text: string;
}

export interface LibraryContract {
  id: string;
  title: string;
  status: "sourced" | "original" | "adapted";
  category: ContractCategory;
  rightsAffected: string[];
  parties: string[];
  moneyFields: string[];
  rightsGrantNotes: string[];
  controlFields: string[];
  riskFlags: RiskFlag[];
  intakeQuestions: string[];
  whenToUse: string;
  template: string;
  agentNotes: string;
  questionnaire: string;
}

export interface ContractCard {
  id: string;
  title: string;
  category: ContractCategory;
  categoryLabel: string;
  summary: string;
  parties: string[];
  rightsAffected: string[];
  redFlags: number;
  questions: number;
}

export const CATEGORY_LABELS: Record<ContractCategory, string> = {
  songwriting_and_publishing: "Songwriting & splits",
  recording_and_production: "Recording & production",
  licensing: "Licensing & distribution",
  management_and_booking: "Management & booking",
  live_performance_and_venue: "Live & venues",
  brand_and_content: "Brands & content",
  release_forms: "Release forms",
  business_formation: "Business formation",
  protective_and_general: "Protection & general",
};

/** Display order for category filters. */
export const CATEGORY_ORDER: ContractCategory[] = [
  "songwriting_and_publishing",
  "recording_and_production",
  "licensing",
  "management_and_booking",
  "live_performance_and_venue",
  "brand_and_content",
  "release_forms",
  "business_formation",
  "protective_and_general",
];

export const RIGHTS_LABELS: Record<string, string> = {
  composition_publishing: "Publishing",
  sound_recording_master: "Masters",
  name_image_likeness: "Name & likeness",
  income_royalty_recoupment: "Money & royalties",
  exclusivity_noncompete: "Exclusivity",
  term_renewal_termination: "Term & exit",
  approvals_creative_control: "Creative control",
  liability_indemnification_insurance: "Liability",
  dispute_resolution_governing_law: "Disputes",
  confidentiality: "Confidentiality",
};

/** Plain-English one-liners: what the agreement is for, from the artist's side. */
export const CONTRACT_SUMMARIES: Record<string, string> = {
  "split-sheet": "Lock in who wrote what, right after the session. Percentages must total 100%.",
  "songwriter-split-sheet": "The detailed split sheet with PRO, IPI and publisher details, ready for registration.",
  "songwriter-collaboration-agreement": "Ground rules for co-writing: ownership, credit, approvals and what happens if someone leaves.",
  "joint-venture-publishing-agreement": "Two companies co-own and co-administer a catalog of songs and split the income.",
  "producer-composer-agreement": "Hire a producer or composer: fee, points, credit and who owns the master.",
  "producer-royalties-agreement": "Sets a producer's royalty points, recoupment and how and when they get paid.",
  "production-agreement": "A production company records you and shops the deal; covers ownership and income split.",
  "talent-producer-agreement": "Talent and producer agree on services, compensation and rights in the recordings.",
  "artist-label-recording-agreement": "A record deal: advances, royalties, recoupment, term and who owns the masters.",
  "studio-time-agreement": "Book studio time: rate, hours, cancellations, file delivery and ownership of the session.",
  "work-for-hire-agreement": "Pay a musician or creative a flat fee and own what they make outright.",
  "exclusive-beat-license-agreement": "Buy exclusive rights to a beat: price, ownership, credit and producer's publishing share.",
  "non-exclusive-beat-license-agreement": "Lease a beat: stream and sales caps, credit and what the producer keeps.",
  "copyright-license-agreement": "License a copyrighted work to a company for a set use, term and fee.",
  "sync-master-use-license-agreement": "License your recording for film, TV, ads or games: fee, media, term and territory.",
  "music-distribution-agreement": "Put your music on streaming stores: fees, revenue share, term and how to leave.",
  "merchandise-license-agreement": "Let a company make and sell merch with your name and art in exchange for royalties.",
  "artist-management-agreement": "Hire a manager: commission rate, what's commissionable, term and post-term sunset.",
  "booking-agent-agreement": "Hire a booking agent: commission, exclusivity, territory and how either side can exit.",
  "artist-booking-agreement": "Book a band or artist for a show: fee, deposit, set times, rider and cancellation.",
  "dj-booking-agreement": "Book a DJ set: fee, hours, equipment, travel and cancellation terms.",
  "venue-performance-agreement": "Play a venue: guarantee or door split, load-in, merch cut and cancellation.",
  "venue-rental-contract": "Rent a venue for your own event: rate, deposit, insurance and damage terms.",
  "brand-sponsorship-agreement": "A brand sponsors your event or tour: money, deliverables, logo use and exclusivity.",
  "influencer-content-creator-agreement": "Paid content for a brand: deliverables, FTC disclosure, usage rights and payment.",
  "talent-likeness-release-form": "Permission to use someone's name, image and likeness in your content.",
  "videographer-photographer-release": "Who owns photos and video from a shoot, and how each side can use them.",
  "llc-operating-agreement": "The rulebook for your LLC: members, ownership, voting, money and exits.",
  "independent-contractor-agreement": "Hire a freelancer (PR, session player, designer) without making them an employee.",
  "nda-non-circumvention-agreement": "Keep shared deal info private and stop the other side from going around you.",
};

const CONTRACTS = (library as { contracts: LibraryContract[] }).contracts;

function toCard(c: LibraryContract): ContractCard {
  return {
    id: c.id,
    title: c.title,
    category: c.category,
    categoryLabel: CATEGORY_LABELS[c.category] ?? "General",
    summary: CONTRACT_SUMMARIES[c.id] ?? c.whenToUse,
    parties: c.parties,
    rightsAffected: c.rightsAffected,
    redFlags: c.riskFlags.filter((f) => f.severity === "red").length,
    questions: c.intakeQuestions.length,
  };
}

/** The agreements independent artists reach for most; they lead their category. */
const MOST_USED = [
  "split-sheet",
  "songwriter-split-sheet",
  "non-exclusive-beat-license-agreement",
  "exclusive-beat-license-agreement",
  "producer-composer-agreement",
  "sync-master-use-license-agreement",
  "artist-management-agreement",
  "venue-performance-agreement",
];

function rank(id: string): number {
  const i = MOST_USED.indexOf(id);
  return i === -1 ? MOST_USED.length : i;
}

/** Card data for every contract: category order, most-used first within each. */
export function listContracts(): ContractCard[] {
  return CATEGORY_ORDER.flatMap((cat) =>
    CONTRACTS.filter((c) => c.category === cat)
      .sort((a, b) => rank(a.id) - rank(b.id) || a.title.localeCompare(b.title))
      .map(toCard),
  );
}

export function getLibraryContract(id: string): LibraryContract | null {
  return CONTRACTS.find((c) => c.id === id) ?? null;
}

export const CONTRACT_COUNT = CONTRACTS.length;

export { TRACK_LINKED_CONTRACTS, SPLIT_CONTRACTS } from "./prefill";

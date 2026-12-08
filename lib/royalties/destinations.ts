/**
 * Where an independent artist registers and claims royalties, and what
 * programmatic access each one really offers (checked Nov 2026).
 *
 * Plain truth: none of the US PROs (BMI, ASCAP, SESAC, GMR) has a public API
 * for writer/publisher sign-up or work registration. Publishers with volume
 * can send CWR files (MusicMark for ASCAP/BMI, The MLC via FTP) after a
 * testing and approval process. Everything else is a web portal, so the
 * fallback is the computer-use runner with the artist confirming every submit.
 */

export type DestinationId = "bmi" | "ascap" | "sesac" | "gmr" | "mlc" | "soundexchange" | "songtrust" | "irs-ein" | "state-sos";

export type ApiStatus =
  /** No public API: portal only. */
  | "none"
  /** Bulk CWR/EBR file delivery for publishers after approval. */
  | "bulk_cwr"
  /** Read-only search API that needs an access request. */
  | "search_only"
  /** Partner/enterprise API by agreement. */
  | "partner_only";

export type RoyaltyStream = "performance" | "mechanical" | "digital_performance" | "admin" | "business";

export interface Destination {
  id: DestinationId;
  name: string;
  stream: RoyaltyStream;
  roles: ("writer" | "publisher" | "artist" | "master_owner" | "business")[];
  portalUrl: string;
  signupUrl: string;
  inviteOnly: boolean;
  api: { status: ApiStatus; notes: string; contact?: string };
  /** Needs the artist's SSN/TIN on the application. */
  needsTaxId: boolean;
  /** Fees change; the agent tells the artist to confirm on the site. */
  feeNote: string;
  /** Portal runner template exists (still needs a recorded run before enabling). */
  runner: "template" | "assisted_only" | "none";
}

export const DESTINATIONS: Destination[] = [
  {
    id: "bmi",
    name: "BMI",
    stream: "performance",
    roles: ["writer", "publisher"],
    portalUrl: "https://www.bmi.com/login",
    signupUrl: "https://www.bmi.com/join",
    inviteOnly: false,
    api: { status: "bulk_cwr", notes: "No public registration API. Publishers can deliver CWR/EBR through MusicMark after testing; writers use the online application." , contact: "MusicMark@MusicMark.com" },
    needsTaxId: true,
    feeNote: "Writers join free; publisher affiliation has a one-time fee. Confirm current fees on bmi.com.",
    runner: "template",
  },
  {
    id: "ascap",
    name: "ASCAP",
    stream: "performance",
    roles: ["writer", "publisher"],
    portalUrl: "https://www.ascap.com/member-access",
    signupUrl: "https://www.ascap.com/join",
    inviteOnly: false,
    api: { status: "bulk_cwr", notes: "No public registration API. Publishers can deliver CWR through MusicMark after testing; writers apply online.", contact: "MusicMark@MusicMark.com" },
    needsTaxId: true,
    feeNote: "Writers join free online. Confirm current terms on ascap.com.",
    runner: "template",
  },
  {
    id: "sesac",
    name: "SESAC",
    stream: "performance",
    roles: ["writer", "publisher"],
    portalUrl: "https://www.sesac.com",
    signupUrl: "https://www.sesac.com/#!/affiliation",
    inviteOnly: true,
    api: { status: "none", notes: "Invitation-only affiliation; no public API." },
    needsTaxId: true,
    feeNote: "By invitation. The agent prepares an inquiry, not an application.",
    runner: "assisted_only",
  },
  {
    id: "gmr",
    name: "Global Music Rights",
    stream: "performance",
    roles: ["writer", "publisher"],
    portalUrl: "https://globalmusicrights.com",
    signupUrl: "https://globalmusicrights.com/Contact",
    inviteOnly: true,
    api: { status: "none", notes: "Invitation-only; no public API." },
    needsTaxId: true,
    feeNote: "By invitation.",
    runner: "none",
  },
  {
    id: "mlc",
    name: "The MLC (US mechanicals)",
    stream: "mechanical",
    roles: ["publisher", "writer"],
    portalUrl: "https://portal.themlc.com",
    signupUrl: "https://portal.themlc.com/onboarding",
    inviteOnly: false,
    api: { status: "bulk_cwr", notes: "Work registration by portal, bulk template, or CWR 2.1/2.2 over FTP for approved members. The Public Search API (beta) is read-only and needs access via the Data Access Hub or publicapi@themlc.com.", contact: "publicapi@themlc.com" },
    needsTaxId: true,
    feeNote: "Free for self-administered songwriters and publishers.",
    runner: "template",
  },
  {
    id: "soundexchange",
    name: "SoundExchange (digital performance)",
    stream: "digital_performance",
    roles: ["artist", "master_owner"],
    portalUrl: "https://www.soundexchange.com/artist-copyright-owner/",
    signupUrl: "https://www.soundexchange.com/registration/",
    inviteOnly: false,
    api: { status: "search_only", notes: "No public registration API. ISRC Search (isrc.soundexchange.com) is a public site; the Repertoire Search API needs approval.", contact: "repertoire@soundexchange.com" },
    needsTaxId: true,
    feeNote: "Free to register.",
    runner: "template",
  },
  {
    id: "songtrust",
    name: "Publishing administrator (e.g. Songtrust)",
    stream: "admin",
    roles: ["writer", "publisher"],
    portalUrl: "https://app.songtrust.com",
    signupUrl: "https://www.songtrust.com/pricing",
    inviteOnly: false,
    api: { status: "partner_only", notes: "Admins collect worldwide publishing; API access is by partnership only." },
    needsTaxId: true,
    feeNote: "Admins charge a setup fee and/or a commission. Confirm on their site.",
    runner: "assisted_only",
  },
  {
    id: "irs-ein",
    name: "IRS EIN Assistant",
    stream: "business",
    roles: ["business"],
    portalUrl: "https://www.irs.gov/businesses/small-businesses-self-employed/apply-for-an-employer-identification-number-ein-online",
    signupUrl: "https://sa.www4.irs.gov/modiein/individual/index.jsp",
    inviteOnly: false,
    api: { status: "none", notes: "No API. The IRS online assistant is free and has session time limits; paid 'EIN services' are unnecessary." },
    needsTaxId: false,
    feeNote: "Free from the IRS. The responsible party applies in one sitting (15 minutes idle ends the session) and types their own SSN/ITIN. A third party filing for someone needs a signed SS-4 and authorization kept on file, so the runner does not type the SSN for you.",
    runner: "assisted_only",
  },
  {
    id: "state-sos",
    name: "State Secretary of State (LLC filing)",
    stream: "business",
    roles: ["business"],
    // The real portal comes from lib/llc/states.ts for the chosen state.
    portalUrl: "https://www.usa.gov/state-business",
    signupUrl: "https://www.usa.gov/state-business",
    inviteOnly: false,
    api: { status: "none", notes: "Each state runs its own filing site. No API; the runner fills the state form for review and stops before submit and payment." },
    needsTaxId: false,
    feeNote: "State filing fees vary. The plan shows the fee read from the state's own page; the artist pays the state themselves.",
    runner: "template",
  },
];

export function destination(id: string): Destination | undefined {
  return DESTINATIONS.find((d) => d.id === id);
}

/** Honest one-line access summary for UI, chat and docs. */
export function apiSummary(d: Destination): string {
  switch (d.api.status) {
    case "none":
      return `${d.name}: no public API — web portal only.`;
    case "bulk_cwr":
      return `${d.name}: no public registration API — portal, or CWR files for approved publishers.`;
    case "search_only":
      return `${d.name}: no registration API — read-only search with approval.`;
    case "partner_only":
      return `${d.name}: partner API by agreement only.`;
  }
}

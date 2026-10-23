/**
 * WS10 e-sign template registry.
 *
 * Seeded from the contract library already in this repo:
 *   - content/contracts/library.json via lib/contracts/library.ts (30 templates)
 *   - data/contracts/index.ts (the canonical split sheet and work-for-hire slugs)
 *
 * Only the Release 1 sendable set lives here, in send order: split sheet
 * first, then producer agreement, then work-for-hire. The other library
 * templates stay draft-only in the Vault until a matching template is
 * created in the e-sign provider and its id is set in env.
 *
 * Pure and client-safe. No provider calls, no server imports.
 */
import { getLibraryContract } from "./library";

export const CONTRACT_TEMPLATE_DISCLAIMER =
  "This template is a starting draft, not legal advice. Have an attorney review before relying on it.";

export const CONTRACT_SENDING_UNAVAILABLE =
  "Contract sending is not switched on yet. You can still draft, review and download contracts from your Vault.";

export interface TemplateField {
  name: string;
  role: string;
  type: "signature" | "text" | "date";
  required: boolean;
}

export interface ESignTemplate {
  /** Stable registry slug used by API routes, sends and tests. */
  slug: string;
  title: string;
  /** Id in content/contracts/library.json. */
  libraryId: string;
  /** Slug in data/contracts/index.ts when that catalogue carries the same form, else null. */
  dataSlug: string | null;
  signerRoles: string[];
  fields: TemplateField[];
  /** Env var that will hold the provider-side template id once Patrick creates it. */
  providerTemplateEnv: string;
  disclaimer: string;
}

function sig(role: string): TemplateField {
  return { name: `${role} signature`, role, type: "signature", required: true };
}
function signedDate(role: string): TemplateField {
  return { name: `${role} signed date`, role, type: "date", required: true };
}

function build(
  slug: string,
  libraryId: string,
  dataSlug: string | null,
  signerRoles: string[],
  extraFields: TemplateField[] = [],
): ESignTemplate {
  const lib = getLibraryContract(libraryId);
  const fields: TemplateField[] = [
    ...signerRoles.flatMap((r) => [sig(r), signedDate(r)]),
    ...extraFields,
  ];
  return {
    slug,
    title: lib?.title ?? slug,
    libraryId,
    dataSlug,
    signerRoles,
    fields,
    providerTemplateEnv: `ESIGN_TEMPLATE_${slug.toUpperCase().replace(/[^A-Z0-9]+/g, "_")}`,
    disclaimer: CONTRACT_TEMPLATE_DISCLAIMER,
  };
}

/** Send order matters: the split sheet is the policy gate, so it leads. */
export const ESIGN_TEMPLATES: ESignTemplate[] = [
  build("split-sheet", "split-sheet", "split-sheet-agreement", ["Writer", "Co-Writer"], [
    { name: "Song title", role: "Writer", type: "text", required: true },
    { name: "Publishing share percent", role: "Writer", type: "text", required: true },
    { name: "Publishing share percent", role: "Co-Writer", type: "text", required: true },
  ]),
  build("producer-agreement", "producer-composer-agreement", null, ["Producer", "Artist"]),
  build("work-for-hire", "work-for-hire-agreement", "producer-work-for-hire", ["Hiring Party", "Contractor"]),
];

export function listESignTemplates(): ESignTemplate[] {
  return [...ESIGN_TEMPLATES];
}

export function getESignTemplate(slug: string): ESignTemplate | null {
  return ESIGN_TEMPLATES.find((t) => t.slug === slug) ?? null;
}

/** Provider-side template id for a slug, from env only. Null means not configured yet. */
export function providerTemplateIdFor(
  slug: string,
  env: Record<string, string | undefined> = process.env,
): string | null {
  const t = getESignTemplate(slug);
  if (!t) return null;
  const v = env[t.providerTemplateEnv]?.trim();
  return v ? v : null;
}

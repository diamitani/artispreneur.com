/**
 * Entity formation guidance for the label path: LLC vs C corporation.
 *
 * Sequences follow standard formation practice (articles → governing documents → EIN → bank):
 *  - LLC: operating agreement is the internal rulebook and is not filed with the state.
 *  - C corp: articles are filed; bylaws are internal; the board then adopts bylaws, elects officers,
 *    and authorizes stock via initial resolutions (Rho, Zenind, and a formation-order summary).
 * Educational guidance only, not legal or tax advice.
 */

export type EntityKind = "llc" | "c-corp";

export interface FormationStep {
  id: string;
  title: string;
  detail: string;
  /** True when this step produces a document the app can draft for you. */
  generates?: "operating-agreement" | "bylaws" | "board-consent";
}

export const ENTITY_LABELS: Record<EntityKind, { name: string; filing: string; governing: string }> = {
  llc: { name: "LLC", filing: "Articles of Organization (some states: Certificate of Formation)", governing: "Operating Agreement" },
  "c-corp": { name: "C corporation", filing: "Articles of Incorporation (some states: Certificate of Incorporation)", governing: "Bylaws + initial board consent" },
};

export const FORMATION_STEPS: Record<EntityKind, FormationStep[]> = {
  llc: [
    { id: "name", title: "Check the name", detail: "Search your state's business-name database, your domain, and trademarks before you commit." },
    { id: "agent", title: "Pick a registered agent", detail: "Someone with a physical address in your state who receives legal mail. You can be your own agent or hire a service." },
    { id: "file", title: "File the Articles of Organization", detail: "File with your state's filing office (link below), online if possible. Keep the stamped copy." },
    { id: "oa", title: "Sign the operating agreement", detail: "Your internal rulebook: who owns what, who decides, how money is split, what happens if someone leaves. It is not filed with the state, but banks ask for it.", generates: "operating-agreement" },
    { id: "ein", title: "Get the LLC's EIN", detail: "Free from IRS.gov, after the state approves your filing. Use your skill: get-ein." },
    { id: "bank", title: "Open the business bank account", detail: "Bring the state approval, EIN letter, and operating agreement. Put all label money through it." },
    { id: "ongoing", title: "Calendar the annual items", detail: "Annual or biennial report and fees, registered agent renewal, and any beneficial-ownership reporting that applies to you (check FinCEN)." },
  ],
  "c-corp": [
    { id: "name", title: "Check the name", detail: "Search your state's business-name database, your domain, and trademarks before you commit." },
    { id: "agent", title: "Pick a registered agent", detail: "A physical in-state address that receives legal mail. A service is common." },
    { id: "file", title: "File the Articles of Incorporation", detail: "Filed with the state. This creates the corporation and is a public record. It sets the authorized shares." },
    { id: "incorporator", title: "Incorporator appoints the first directors", detail: "The person who signed the articles records the first board in a short written action (some states handle this in the articles)." },
    { id: "bylaws", title: "Adopt the bylaws", detail: "Your internal rulebook for meetings, voting, officers, and stock. Not filed with the state.", generates: "bylaws" },
    { id: "consent", title: "Initial board consent", detail: "The board adopts the bylaws, elects officers, authorizes stock to the founders, approves the EIN and bank account, and ratifies the incorporation.", generates: "board-consent" },
    { id: "stock", title: "Issue the stock", detail: "Issue founder shares for money or assets, record them in a stock ledger, and talk to a CPA/attorney about vesting and an 83(b) election before you issue." },
    { id: "ein", title: "Get the corporation's EIN", detail: "Free from IRS.gov, after the state approves your articles." },
    { id: "bank", title: "Open the business bank account", detail: "Bring the articles, EIN letter, bylaws, and the signed board consent." },
    { id: "ongoing", title: "Calendar the annual items", detail: "Annual meeting minutes, annual report and franchise or privilege taxes, registered agent renewal, and corporate tax filings (Form 1120)." },
  ],
};

export interface FormationService {
  id: string;
  name: string;
  url: string;
  bestFor: string;
}

/**
 * Optional hand-offs. Plain links, no affiliate tracking, no endorsement. Prices and plans change:
 * the artist compares on the provider's own site. URLs checked 2026-10-05 (all loaded).
 */
export const FORMATION_SERVICES: FormationService[] = [
  { id: "legalzoom", name: "LegalZoom", url: "https://www.legalzoom.com/", bestFor: "Filing plus legal documents and attorney help under one roof." },
  { id: "rocketlawyer", name: "Rocket Lawyer", url: "https://www.rocketlawyer.com/", bestFor: "Document templates and on-demand attorney access." },
  { id: "every", name: "Every", url: "https://www.every.io/", bestFor: "Formation bundled with bookkeeping, taxes, and payroll for a startup." },
  { id: "bizee", name: "Bizee (formerly Incfile)", url: "https://bizee.com/", bestFor: "Low-cost state filing and registered agent." },
  { id: "zenbusiness", name: "ZenBusiness", url: "https://www.zenbusiness.com/", bestFor: "Guided formation with ongoing compliance reminders." },
  { id: "northwest", name: "Northwest Registered Agent", url: "https://www.northwestregisteredagent.com/", bestFor: "Registered agent service with a privacy focus." },
  { id: "stripeatlas", name: "Stripe Atlas", url: "https://stripe.com/atlas", bestFor: "Delaware C corporation (or LLC) for companies planning to raise investor money." },
];

export const FORMATION_DISCLAIMER =
  "Educational starter material, not legal or tax advice. State rules differ and change. Have an attorney review your documents before you sign, especially if you have partners, investors, or other artists in the company.";

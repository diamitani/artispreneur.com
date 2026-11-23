import type {SplitSheetDraft} from "./split-sheets";
const text=(value:string|undefined)=> (value?.trim() || "Not supplied").replace(/[\\`*_{}\[\]<>|]/g,"\\$&").replace(/[\r\n]+/g," ");
/** A readable Library copy, not HTML source rendered as Markdown. */
export function splitSheetReviewMarkdown(draft:SplitSheetDraft):string {
 return [
  `# ${text(draft.composition_title)}: unsigned split-sheet review`,
  "This is an unsigned review draft, not proof of ownership, consent, clearance or signatures. No signature request has been sent.",
  `Artist: ${text(draft.artist_name)}\n\nJurisdiction: ${text(draft.governing_jurisdiction)}`,
  "## Composition / publishing",
  ...draft.publishing_splits.map(p=>`- ${text(p.contributor_name)}: ${p.total_composition_share_percent.toFixed(2)}% (${text(p.role)}). Legal name: ${text(p.legal_name)}. PRO: ${text(p.pro_affiliation)}. IPI: ${text(p.pro_cae_ipi)}. Publisher: ${text(p.publisher_name)}. Email: ${text(p.email)}.`),
  `Declared composition total: ${draft.validation.publishing_total.toFixed(2)}%.`,
  "## Master recording",
  ...draft.master_splits.map(m=>`- ${text(m.contributor_name)}: ${m.ownership_percent.toFixed(2)}% ownership, ${m.revenue_share_percent.toFixed(2)}% revenue share (${text(m.role)}). Legal name: ${text(m.legal_name)}. Master owner: ${text(m.label_or_master_owner)}. Recoupment: ${text(m.recoupment_terms)}. Email: ${text(m.email)}.`),
  `Declared master total: ${draft.validation.master_total.toFixed(2)}%.`,
  "## Review before signing",
  "Confirm every party's legal name, contact, role, rights and percentages. Check any publisher, label, sample-clearance and recoupment terms. A 100% total does not prove agreement or authority. Have the draft reviewed and arrange signatures separately. Only retrievable executed evidence can establish that every required party has signed.",
 ].join("\n\n");
}

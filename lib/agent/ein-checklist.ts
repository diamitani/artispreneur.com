import { safeRemoteFetch } from "@/lib/catana/safe-remote-fetch";
import { readableHtml } from "./source-artifacts";

export const EIN_SOURCES = [
  "https://www.irs.gov/businesses/employer-identification-number",
  "https://www.irs.gov/businesses/small-businesses-self-employed/independent-contractor-self-employed-or-employee",
];
export function isEinChecklistRequest(text: string, skillSlug = "") {
  if (skillSlug && !["get-ein", "apply-for-ein"].includes(skillSlug)) return false;
  return /\b(ein|employer identification number)\b/i.test(text) && /\b(checklist|readiness|draft|prepare|plan)\b/i.test(text);
}

/** A bounded readiness document, not an EIN application or classification decision. */
export async function buildEinChecklist() {
  const checked = await Promise.all(EIN_SOURCES.map(async url => {
    try {
      const result = await safeRemoteFetch(url, {maxBytes:1000000, allowedHost:h=>h==="www.irs.gov" || h==="irs.gov"});
      const text = readableHtml(result.body.toString("utf8"));
      return {url,read:result.status===200 && text.length>500,text};
    } catch { return {url,read:false,text:""}; }
  }));
  const ein = checked[0], worker = checked[1];
  const verified = (source:typeof ein, pattern:RegExp, statement:string) => source.read && pattern.test(source.text) ? statement : "Not verified in this check. Review the linked IRS source before relying on this point.";
  const content = `# EIN readiness checklist\n\nPrivate educational draft only. No application was prepared or submitted. No tax ID or other secret was collected. No entity type, state formation, employee status or tax treatment is assumed. A checklist is not legal or tax advice.\n\n## Confirm before applying\n\n- [ ] Confirm the legal entity type and whether it already has an EIN. Do not create a duplicate application.\n- [ ] Confirm the principal place of business and the applicable IRS application route.\n- [ ] Confirm whether state formation is required and completed for the selected entity.\n- [ ] Review the IRS responsible-party and identity requirements on the official page. Enter sensitive identity information only in the official application, not this chat.\n- [ ] Confirm the business's legal name and address from its actual records.\n- [ ] Confirm the selected application route is available and applicable before beginning.\n\n## Current IRS source checks\n\n${verified(ein,/EIN for free|free directly from the IRS|Get an EIN now, free/i,"The IRS says an EIN can be obtained free directly from the IRS. A third-party filing service is not required to obtain one.")} [IRS EIN source](${ein.url})\n\n${verified(ein,/register it with your state before you apply/i,"The IRS EIN page says to register a newly created legal entity with the state before applying. Whether this applies depends on the entity actually selected.")} [IRS EIN source](${ein.url})\n\n## Employee versus independent contractor is separate\n\nAn EIN does not decide whether a worker is an employee or contractor. Do not infer worker classification from an EIN, invoice, stage name or contract label.\n\n${verified(worker,/Behavioral[\s\S]*Financial[\s\S]*Type of relationship/i,"The IRS worker-classification page groups relevant evidence into behavioral control, financial control and type of relationship. No worker facts were evaluated here, so no classification is made.")} [IRS worker-classification source](${worker.url})\n\n## Unresolved facts\n\nEntity type, state/jurisdiction, formation status, existing EIN, responsible party, principal place of business, employees and tax obligations remain unconfirmed unless supplied and reviewed separately. This draft does not turn missing information into none or zero.\n\n## Source receipt\n\nChecked at ${new Date().toISOString()}.\n${checked.map(s=>`- [${s.url}](${s.url}): ${s.read?"page text read in this request; specific statements above require matching text":"not read successfully; current contents unverified"}`).join("\n")}\n\n## Next step\n\nReview the official EIN page, confirm entity type and formation status, then choose the applicable application route. No filing, payment, contact or submission is authorized by this checklist.`;
  return {title:"EIN readiness checklist",content,sourceChecks:checked.map(({url,read})=>({url,read}))};
}

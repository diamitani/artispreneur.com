import { safeRemoteFetch } from "@/lib/catana/safe-remote-fetch";
import { readPage } from "./page-reader";

export const EIN_SOURCES = [
  "https://www.irs.gov/businesses/employer-identification-number",
  "https://www.irs.gov/businesses/small-businesses-self-employed/independent-contractor-self-employed-or-employee",
  "https://www.irs.gov/businesses/small-businesses-self-employed/get-an-employer-identification-number",
];

/** The IRS tool's hours, quoted from the page text itself (never from memory). */
export function irsHoursFrom(text: string): string[] {
  const lines: string[] = [];
  for (const day of ["Mon[–-]Fri", "Sat", "Sun"]) {
    const m = text.match(new RegExp(`(${day}):\\s*([0-9:apm.\\s–-]+(?:\\(next day\\))?)`, "i"));
    if (m) lines.push(`${m[1]}: ${m[2].replace(/\s+/g, " ").replace(/[\s–-]+$/, "").trim()}`);
  }
  return lines.length === 3 ? lines : [];
}
export function isEinChecklistRequest(text: string, skillSlug = "") {
  if (skillSlug && !["get-ein", "apply-for-ein"].includes(skillSlug)) return false;
  return /\b(ein|employer identification number)\b/i.test(text) && /\b(checklist|readiness|draft|prepare|plan)\b/i.test(text);
}

/** A bounded readiness document, not an EIN application or classification decision. */
export async function buildEinChecklist() {
  const checked = await Promise.all(EIN_SOURCES.map(async url => {
    try {
      // Direct read first; Firecrawl / Apify only if the IRS blocks it and their keys are set.
      const result = await readPage(url, {fetcher:safeRemoteFetch, env:process.env, maxBytes:1000000, allowedHost:h=>h==="www.irs.gov" || h==="irs.gov"});
      return {url,read:result.ok,text:result.ok ? result.text : ""};
    } catch { return {url,read:false,text:""}; }
  }));
  const ein = checked[0], worker = checked[1], apply = checked[2];
  const hours = apply.read ? irsHoursFrom(apply.text) : [];
  const verified = (source:typeof ein, pattern:RegExp, statement:string) => source.read && pattern.test(source.text) ? statement : "Not verified in this check. Review the linked IRS source before relying on this point.";
  const content = `# EIN readiness checklist\n\nPrivate educational draft only. No application was prepared or submitted. No tax ID or other secret was collected. No entity type, state formation, employee status or tax treatment is assumed. A checklist is not legal or tax advice.\n\n## Confirm before applying\n\n- [ ] Confirm the legal entity type and whether it already has an EIN. Do not create a duplicate application.\n- [ ] Confirm the principal place of business and the applicable IRS application route.\n- [ ] Confirm whether state formation is required and completed for the selected entity.\n- [ ] Review the IRS responsible-party and identity requirements on the official page. Enter sensitive identity information only in the official application, not this chat.\n- [ ] Confirm the business's legal name and address from its actual records.\n- [ ] Confirm the selected application route is available and applicable before beginning.\n\n## Current IRS source checks\n\n${verified(ein,/EIN for free|free directly from the IRS|Get an EIN now, free/i,"The IRS says an EIN can be obtained free directly from the IRS. A third-party filing service is not required to obtain one.")} [IRS EIN source](${ein.url})\n\n${verified(ein,/register it with your state before you apply/i,"The IRS EIN page says to register a newly created legal entity with the state before applying. Whether this applies depends on the entity actually selected.")} [IRS EIN source](${ein.url})\n\n${hours.length ? `The IRS lists these hours for the online EIN tool (Eastern Time): ${hours.join("; ")}.` : "Online tool hours: not verified in this check. Read them on the IRS page before you start."} [IRS online EIN source](${apply.url})\n\n${verified(apply,/only 1 EIN per responsible party per day/i,"The IRS allows only 1 EIN per responsible party per day.")} [IRS online EIN source](${apply.url})\n\n${verified(apply,/15 minutes of inactivity/i,"The IRS application must be finished in one session and expires after 15 minutes of inactivity, so have every answer ready first.")} [IRS online EIN source](${apply.url})\n\n## Optional: let Artie open the IRS form for you\n\nAsk Artie to prepare an IRS EIN registration. You review every answer first; then Artispreneur's portal runner opens the official IRS form in a secure cloud browser and types your name. You type your own SSN or ITIN in the live browser (Artispreneur never types or stores it) and nothing is submitted until you confirm. If the IRS site refuses the cloud browser, apply in your own browser with this checklist instead.\n\n## Employee versus independent contractor is separate\n\nAn EIN does not decide whether a worker is an employee or contractor. Do not infer worker classification from an EIN, invoice, stage name or contract label.\n\n${verified(worker,/Behavioral[\s\S]*Financial[\s\S]*Type of relationship/i,"The IRS worker-classification page groups relevant evidence into behavioral control, financial control and type of relationship. No worker facts were evaluated here, so no classification is made.")} [IRS worker-classification source](${worker.url})\n\n## Unresolved facts\n\nEntity type, state/jurisdiction, formation status, existing EIN, responsible party, principal place of business, employees and tax obligations remain unconfirmed unless supplied and reviewed separately. This draft does not turn missing information into none or zero.\n\n## Source receipt\n\nChecked at ${new Date().toISOString()}.\n${checked.map(s=>`- [${s.url}](${s.url}): ${s.read?"page text read in this request; specific statements above require matching text":"not read successfully; current contents unverified"}`).join("\n")}\n\n## Next step\n\nReview the official EIN page, confirm entity type and formation status, then choose the applicable application route. No filing, payment, contact or submission is authorized by this checklist.`;
  return {title:"EIN readiness checklist",content,sourceChecks:checked.map(({url,read})=>({url,read}))};
}

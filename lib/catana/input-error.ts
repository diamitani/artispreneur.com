import type {ZodError} from "zod";
const labels:Record<string,string>={title:"Song title",publishing_splits:"Publishing splits",master_splits:"Master splits",agreements:"Agreements",contributor_name:"contributor name",role:"role",email:"email",total_composition_share_percent:"composition share",writer_share_percent:"writer share",publisher_share_percent:"publisher share",ownership_percent:"ownership share",revenue_share_percent:"revenue share"};
export function catalogInputError(error:ZodError):string {
 const messages=error.issues.slice(0,3).map(issue=>{
  const path=issue.path.map(key=>typeof key==="number"?`row ${key+1}`:labels[String(key)]??String(key).replace(/_/g," ")).join(", ");
  const reason=issue.code==="too_small"?"is missing or below the allowed minimum":issue.code==="too_big"?"exceeds the allowed limit":issue.code==="invalid_type"?"has an invalid value":issue.code==="invalid_format"?"has an invalid format":"needs checking";
  return `${path||"Track details"} ${reason}.`;
 });
 return `Your changes were not saved. ${messages.join(" ")}`;
}

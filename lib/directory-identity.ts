/** Read-time quarantine, no edits to imported source rows or guessed replacements.
 * Reviewed 2026-11-20 against http://www.mackeyshideout.com/about.html,
 * https://www.hideoutchicago.com/location and https://www.hideoutchicago.com/faqs.
 * The observed imports attach inconsistent identities to contact/location data.
 */
export const QUARANTINED_DIRECTORY_IDS = new Set([
  "8ac66dfd-6d7d-4065-bee9-476d65ee0cfa",
  "5f9c7535-3645-4142-8440-d3924dd34ae7",
  "e377e784-2fbb-4b73-95ec-01bee0f65057",
]);
export function directoryIdentitySafe<T extends {id:string}>(row:T):T {
  if (!QUARANTINED_DIRECTORY_IDS.has(row.id)) return row;
  return {...row,city:null,state:null,url:null,contact_email:null,contact_phone:null,verified:false,verification_status:"unchecked",description:"Imported identity conflict. Contact and location fields are withheld pending source-row review. Do not use this listing as an outreach target."};
}

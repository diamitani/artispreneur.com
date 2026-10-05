/**
 * Official business-filing office for each U.S. state + DC.
 *
 * URLs were fetched on 2026-10-05. `status`:
 *  - "ok"        loaded and the page title matched a business-filing office
 *  - "blocked"   the site exists but refuses automated requests (could not be machine-checked)
 *  - "unchecked" the host was unreachable from the build network; confirm the link
 * The UI shows a small "confirm this link" note for anything that is not "ok".
 * Fees and forms change often, so we never hard-code them here: send people to the state page.
 */

export type LinkStatus = "ok" | "blocked" | "unchecked";

export interface StateOffice {
  code: string;
  name: string;
  url: string;
  status: LinkStatus;
}

export const STATE_OFFICES: StateOffice[] = [
  { code: "AL", name: "Alabama", url: "https://www.sos.alabama.gov/business-entities", status: "ok" },
  { code: "AK", name: "Alaska", url: "https://www.commerce.alaska.gov/web/cbpl/corporations.aspx", status: "blocked" },
  { code: "AZ", name: "Arizona", url: "https://azcc.gov/corporations", status: "ok" },
  { code: "AR", name: "Arkansas", url: "https://www.sos.arkansas.gov/business-commercial-services-bcs", status: "ok" },
  { code: "CA", name: "California", url: "https://www.sos.ca.gov/business-programs", status: "ok" },
  { code: "CO", name: "Colorado", url: "https://www.sos.state.co.us/pubs/business/businessHome.html", status: "blocked" },
  { code: "CT", name: "Connecticut", url: "https://business.ct.gov/", status: "ok" },
  { code: "DE", name: "Delaware", url: "https://corp.delaware.gov/", status: "ok" },
  { code: "DC", name: "District of Columbia", url: "https://dlcp.dc.gov/", status: "ok" },
  { code: "FL", name: "Florida", url: "https://dos.fl.gov/sunbiz/", status: "ok" },
  { code: "GA", name: "Georgia", url: "https://sos.ga.gov/corporations-division", status: "blocked" },
  { code: "HI", name: "Hawaii", url: "https://cca.hawaii.gov/breg/", status: "ok" },
  { code: "ID", name: "Idaho", url: "https://sos.idaho.gov/business-resources/", status: "ok" },
  { code: "IL", name: "Illinois", url: "https://www.ilsos.gov/departments/business_services/home.html", status: "unchecked" },
  { code: "IN", name: "Indiana", url: "https://inbiz.in.gov/", status: "ok" },
  { code: "IA", name: "Iowa", url: "https://sos.iowa.gov/business-services", status: "ok" },
  { code: "KS", name: "Kansas", url: "https://sos.ks.gov/businesses/information-reports.html", status: "ok" },
  { code: "KY", name: "Kentucky", url: "https://www.sos.ky.gov/bus/business-filings/Pages/default.aspx", status: "ok" },
  { code: "LA", name: "Louisiana", url: "https://geauxbiz.sos.la.gov/", status: "ok" },
  { code: "ME", name: "Maine", url: "https://www.maine.gov/sos/corporations-commissions", status: "ok" },
  { code: "MD", name: "Maryland", url: "https://dat.maryland.gov/businesses/Pages/default.aspx", status: "ok" },
  { code: "MA", name: "Massachusetts", url: "https://www.sec.state.ma.us/cor/coridx.htm", status: "ok" },
  { code: "MI", name: "Michigan", url: "https://www.michigan.gov/lara/bureau-list/cscl", status: "ok" },
  { code: "MN", name: "Minnesota", url: "https://www.sos.mn.gov/business-liens/", status: "ok" },
  { code: "MS", name: "Mississippi", url: "https://www.sos.ms.gov/business-services", status: "blocked" },
  { code: "MO", name: "Missouri", url: "https://www.sos.mo.gov/business", status: "ok" },
  { code: "MT", name: "Montana", url: "https://sosmt.gov/business/", status: "ok" },
  { code: "NE", name: "Nebraska", url: "https://sos.nebraska.gov/business-services/business-services", status: "ok" },
  { code: "NV", name: "Nevada", url: "https://www.nvsos.gov/sos/businesses", status: "ok" },
  { code: "NH", name: "New Hampshire", url: "https://www.sos.nh.gov/corporation-division", status: "blocked" },
  { code: "NJ", name: "New Jersey", url: "https://www.njportal.com/DOR/BusinessFormation/Home/Welcome", status: "ok" },
  { code: "NM", name: "New Mexico", url: "https://www.sos.nm.gov/business-services/", status: "ok" },
  { code: "NY", name: "New York", url: "https://www.businessexpress.ny.gov/", status: "ok" },
  { code: "NC", name: "North Carolina", url: "https://www.sosnc.gov/divisions/business_registration", status: "ok" },
  { code: "ND", name: "North Dakota", url: "https://www.sos.nd.gov/business", status: "ok" },
  { code: "OH", name: "Ohio", url: "https://www.ohiosos.gov/businesses/", status: "blocked" },
  { code: "OK", name: "Oklahoma", url: "https://www.sos.ok.gov/business/default.aspx", status: "ok" },
  { code: "OR", name: "Oregon", url: "https://sos.oregon.gov/business/Pages/default.aspx", status: "ok" },
  { code: "PA", name: "Pennsylvania", url: "https://hub.business.pa.gov/", status: "ok" },
  { code: "RI", name: "Rhode Island", url: "https://business.sos.ri.gov/", status: "ok" },
  { code: "SC", name: "South Carolina", url: "https://sos.sc.gov/online-filings", status: "ok" },
  { code: "SD", name: "South Dakota", url: "https://sdsos.gov/business-services/", status: "ok" },
  { code: "TN", name: "Tennessee", url: "https://sos.tn.gov/businesses", status: "ok" },
  { code: "TX", name: "Texas", url: "https://www.sos.state.tx.us/corp/index.shtml", status: "ok" },
  { code: "UT", name: "Utah", url: "https://commerce.utah.gov/corporations/", status: "ok" },
  { code: "VT", name: "Vermont", url: "https://www.vtsosonline.com/online/", status: "ok" },
  { code: "VA", name: "Virginia", url: "https://www.scc.virginia.gov/pages/Business-Entities", status: "ok" },
  { code: "WA", name: "Washington", url: "https://www.sos.wa.gov/corporations-charities", status: "ok" },
  { code: "WV", name: "West Virginia", url: "https://sos.wv.gov/business", status: "ok" },
  { code: "WI", name: "Wisconsin", url: "https://www.wdfi.org/corporations/", status: "unchecked" },
  { code: "WY", name: "Wyoming", url: "https://sos.wyo.gov/Business/", status: "ok" },
];

/**
 * States commonly listed as requiring an LLC to have an operating agreement: CA, DE, ME, MO, NY
 * (Patriot Software, which also notes no state requires you to FILE it; the U.S. Chamber notes not
 * every state requires one at all). The New York "written, within 90 days" detail comes from search
 * summaries and could not be checked against the statute here, so the copy says "reported" and tells
 * people to confirm with the state. Rules change.
 */
const COMMON_LIST =
  " is on commonly cited lists of states that require an LLC to have an operating agreement. Confirm the current rule with the state.";
export const OPERATING_AGREEMENT_REQUIRED: Readonly<Record<string, string>> = {
  CA: "California" + COMMON_LIST,
  DE: "Delaware" + COMMON_LIST,
  ME: "Maine" + COMMON_LIST,
  MO: "Missouri" + COMMON_LIST,
  NY: "New York is on commonly cited lists of states that require one, and is reported to require it in writing within 90 days of forming the LLC. Confirm with the New York Department of State.",
};

export function getStateOffice(code: string): StateOffice | undefined {
  return STATE_OFFICES.find((s) => s.code === code.toUpperCase());
}

export function operatingAgreementNote(code: string): string {
  return (
    OPERATING_AGREEMENT_REQUIRED[code.toUpperCase()] ??
    "Many states do not require an operating agreement, but you should still have one. Banks ask for it, and it helps show you run the LLC as a separate business."
  );
}

/**
 * State-by-state LLC formation directory (50 states + DC).
 * Each row points at the state's own filing site. Sources were read from official state pages
 * on 2026-12-07; where a fee was not read from an official page it is null and the artist is told
 * to check the state site. Nothing here is legal advice, and the runner never pays a state fee.
 */
export type LlcFilingMode = "online" | "online_upload" | "mail_only";

export interface LlcState {
  code: string;
  name: string;
  slug: string;
  agency: string;
  portalUrl: string;
  infoUrl: string;
  feeUsd: number | null;
  feeNote: string;
  mode: LlcFilingMode;
  note: string;
}

export const LLC_VERIFIED_ON = "2026-12-07";

export const LLC_STATES: LlcState[] = [
  {
    "code": "AL",
    "name": "Alabama",
    "slug": "alabama",
    "agency": "Secretary of State",
    "portalUrl": "https://www.alabamainteractive.org/sos/v2/welcome_domesticMenu.action",
    "infoUrl": "https://www.sos.alabama.gov/business-entities/llcs",
    "feeUsd": 200,
    "feeNote": "Certificate of Formation",
    "mode": "online",
    "note": "Filed through Alabama Interactive, the state's online services vendor. Alabama also needs a name reservation or check first; confirm county probate steps on the SOS page."
  },
  {
    "code": "AK",
    "name": "Alaska",
    "slug": "alaska",
    "agency": "Division of Corporations, Business and Professional Licensing",
    "portalUrl": "https://www.commerce.alaska.gov/CBP/Corporation/startpage.aspx?entity=LLCO&file=CRFIL&isforeign=N",
    "infoUrl": "https://www.commerce.alaska.gov/web/cbpl/Corporations/CorpFormsFees/FormsbyEvent.aspx",
    "feeUsd": 250,
    "feeNote": "Articles of Organization (form 08-484)",
    "mode": "online",
    "note": ""
  },
  {
    "code": "AZ",
    "name": "Arizona",
    "slug": "arizona",
    "agency": "Arizona Corporation Commission",
    "portalUrl": "https://azcc.gov/faqs/BusinessServicesFAQs",
    "infoUrl": "https://www.azcc.gov/docs/default-source/corps-files/fee-schedules/fee-schedule-llcs.pdf",
    "feeUsd": 50,
    "feeNote": "Articles of Organization, regular processing",
    "mode": "online",
    "note": "The ACC recommends filing through its online ABC portal. Arizona also has a publication requirement for some counties; check the ACC instructions."
  },
  {
    "code": "AR",
    "name": "Arkansas",
    "slug": "arkansas",
    "agency": "Secretary of State",
    "portalUrl": "https://sos-corpfilings.ark.org/",
    "infoUrl": "https://sos.arkansas.gov/business-commercial-services-bcs/forms-fees/llc",
    "feeUsd": 50,
    "feeNote": "Certificate of Organization (form LL-01)",
    "mode": "online",
    "note": "Online filing is paid by credit card. Arkansas needs an organizer on the initial filing."
  },
  {
    "code": "CA",
    "name": "California",
    "slug": "california",
    "agency": "Secretary of State",
    "portalUrl": "https://bizfileonline.sos.ca.gov",
    "infoUrl": "https://www.sos.ca.gov/business-programs/business-entities/forms",
    "feeUsd": 70,
    "feeNote": "Articles of Organization (LLC-1), online",
    "mode": "online",
    "note": "California adds an annual minimum franchise tax after formation; check the Franchise Tax Board."
  },
  {
    "code": "CO",
    "name": "Colorado",
    "slug": "colorado",
    "agency": "Secretary of State",
    "portalUrl": "https://coloradosos.gov/biz/FileDoc.do",
    "infoUrl": "https://www.coloradosos.gov/pubs/info_center/fees/business.html",
    "feeUsd": 50,
    "feeNote": "Articles of Organization, online",
    "mode": "online",
    "note": ""
  },
  {
    "code": "CT",
    "name": "Connecticut",
    "slug": "connecticut",
    "agency": "Secretary of the State (Business.CT.gov)",
    "portalUrl": "https://business.ct.gov/knowledge-base/articles/domestic-limited-liability-companies-forms-and-fees",
    "infoUrl": "https://business.ct.gov/knowledge-base/articles/domestic-limited-liability-companies-forms-and-fees",
    "feeUsd": 120,
    "feeNote": "Certificate of Organization incl. statutory agent",
    "mode": "online",
    "note": "Needs a Business.CT.gov account."
  },
  {
    "code": "DE",
    "name": "Delaware",
    "slug": "delaware",
    "agency": "Division of Corporations",
    "portalUrl": "https://corp.delaware.gov/howtoform/",
    "infoUrl": "https://corp.delaware.gov/howtoform/",
    "feeUsd": 110,
    "feeNote": "Formation, domestic (Aug 2026 fee schedule)",
    "mode": "online_upload",
    "note": "Delaware's online route is the Document Filing and Certificate Request Service, with a prepared certificate. Mail is the alternative."
  },
  {
    "code": "DC",
    "name": "District of Columbia",
    "slug": "district-of-columbia",
    "agency": "Dept. of Licensing and Consumer Protection",
    "portalUrl": "https://boss.dc.gov",
    "infoUrl": "https://dlcp.dc.gov/service/domestic-limited-liability-company",
    "feeUsd": 99,
    "feeNote": "Certificate of Organization",
    "mode": "online",
    "note": "Filed in the BOSS portal. Needs an Access DC account."
  },
  {
    "code": "FL",
    "name": "Florida",
    "slug": "florida",
    "agency": "Division of Corporations (Sunbiz)",
    "portalUrl": "https://efile.sunbiz.org",
    "infoUrl": "https://dos.fl.gov/sunbiz/start-business/efile/fl-llc/",
    "feeUsd": 125,
    "feeNote": "Articles of Organization incl. registered agent designation (per Sunbiz form CR2E047, rev. 2017; verify)",
    "mode": "online",
    "note": "Card payments go through a third-party processor."
  },
  {
    "code": "GA",
    "name": "Georgia",
    "slug": "georgia",
    "agency": "Secretary of State",
    "portalUrl": "https://georgia.gov/register-llc",
    "infoUrl": "https://georgia.gov/register-llc",
    "feeUsd": 110,
    "feeNote": "Articles of Organization by mail (online fee not read; verify)",
    "mode": "online",
    "note": "Online filing needs a user account. Expedite costs extra."
  },
  {
    "code": "HI",
    "name": "Hawaii",
    "slug": "hawaii",
    "agency": "Dept. of Commerce and Consumer Affairs",
    "portalUrl": "https://hbe.ehawaii.gov/BizEx/home.eb",
    "infoUrl": "https://cca.hawaii.gov/breg/registration/dllc/fees/",
    "feeUsd": 50,
    "feeNote": "Articles of Organization (LLC-1)",
    "mode": "online",
    "note": "Needs a myHawaii account. Expedited review costs extra."
  },
  {
    "code": "ID",
    "name": "Idaho",
    "slug": "idaho",
    "agency": "Secretary of State",
    "portalUrl": "https://sosbiz.idaho.gov",
    "infoUrl": "https://sos.idaho.gov/business-forms/",
    "feeUsd": 100,
    "feeNote": "Certificate of Organization, base fee",
    "mode": "online",
    "note": "Log in to SOSBiz to file."
  },
  {
    "code": "IL",
    "name": "Illinois",
    "slug": "illinois",
    "agency": "Secretary of State, Business Services",
    "portalUrl": "https://apps.ilsos.gov/llcarticles/index.do",
    "infoUrl": "https://www.ilsos.gov/departments/business-services/organization/llc-instructions.html",
    "feeUsd": 150,
    "feeNote": "Articles of Organization (10 business days; expedite costs more)",
    "mode": "online",
    "note": "Illinois recommends credit cards; debit cards are not recommended for this filing."
  },
  {
    "code": "IN",
    "name": "Indiana",
    "slug": "indiana",
    "agency": "Secretary of State (INBiz)",
    "portalUrl": "https://inbiz.in.gov/BOS/Home/Index/",
    "infoUrl": "https://inbiz.in.gov/start-business/step-one/",
    "feeUsd": 75,
    "feeNote": "Articles of Organization, electronic filing (Indiana Code 23-0.5-9-19; $100 on paper). The portal may add its own fee",
    "mode": "online",
    "note": "INBiz also has a fee calculator at https://inbiz.in.gov/Inbiz/FeeCalculator/Index"
  },
  {
    "code": "IA",
    "name": "Iowa",
    "slug": "iowa",
    "agency": "Secretary of State",
    "portalUrl": "https://help.sos.iowa.gov/how-do-i-form-llc",
    "infoUrl": "https://sos.iowa.gov/businesses/business-entity-forms-and-fees",
    "feeUsd": 50,
    "feeNote": "Certificate of Organization",
    "mode": "online_upload",
    "note": "Fast Track filing needs the Certificate of Organization uploaded as a PDF."
  },
  {
    "code": "KS",
    "name": "Kansas",
    "slug": "kansas",
    "agency": "Secretary of State",
    "portalUrl": "https://sos.ks.gov/businesses/register-a-business.html",
    "infoUrl": "https://sos.ks.gov/forms/business_services/DL.pdf",
    "feeUsd": 85,
    "feeNote": "Articles of Organization, online (paper is $90)",
    "mode": "online",
    "note": ""
  },
  {
    "code": "KY",
    "name": "Kentucky",
    "slug": "kentucky",
    "agency": "Secretary of State",
    "portalUrl": "https://web.sos.ky.gov/",
    "infoUrl": "https://www.sos.ky.gov/bus/business-filings/Pages/Fees.aspx",
    "feeUsd": 40,
    "feeNote": "Articles of Organization (shown on the online form)",
    "mode": "online",
    "note": "Online services start from the SOS FastTrack page."
  },
  {
    "code": "LA",
    "name": "Louisiana",
    "slug": "louisiana",
    "agency": "Secretary of State",
    "portalUrl": "https://geauxbiz.sos.la.gov/",
    "infoUrl": "https://www.sos.la.gov/business-services/forms-fee-schedule",
    "feeUsd": 125,
    "feeNote": "Articles of Organization (form 365). Fee schedule changed Oct 1 2026; verify",
    "mode": "online",
    "note": "Create a geauxBIZ account."
  },
  {
    "code": "ME",
    "name": "Maine",
    "slug": "maine",
    "agency": "Secretary of State, Corporations",
    "portalUrl": "https://www.maine.gov/sos/corporations-commissions/i-need-a-business-form/limited-liability-company-forms",
    "infoUrl": "https://www.maine.gov/sos/corporations-commissions/i-need-a-business-form/limited-liability-company-forms",
    "feeUsd": 175,
    "feeNote": "Certificate of Formation (MLLC-6)",
    "mode": "mail_only",
    "note": "The official page offers a fillable PDF to print and mail. An online route was not confirmed, so the runner stops at the filled form."
  },
  {
    "code": "MD",
    "name": "Maryland",
    "slug": "maryland",
    "agency": "Dept. of Assessments and Taxation (Business Express)",
    "portalUrl": "https://egov.maryland.gov/BusinessExpress",
    "infoUrl": "https://egov.maryland.gov/BusinessExpress/Payment/FeesSchedule",
    "feeUsd": 100,
    "feeNote": "Articles of Organization (online adds a 3% technology fee)",
    "mode": "online",
    "note": ""
  },
  {
    "code": "MA",
    "name": "Massachusetts",
    "slug": "massachusetts",
    "agency": "Secretary of the Commonwealth, Corporations Division",
    "portalUrl": "https://corp.sec.state.ma.us/corpweb/loginsystem/ListNewFilings.aspx?FilingMethod=I",
    "infoUrl": "https://www.sec.state.ma.us/divisions/corporations/filing-by-subject/limited-liability/corporations-limited-liability-company.htm",
    "feeUsd": 500,
    "feeNote": "Certificate of Organization",
    "mode": "online",
    "note": "Annual report is also $500."
  },
  {
    "code": "MI",
    "name": "Michigan",
    "slug": "michigan",
    "agency": "LARA, Corporations Division",
    "portalUrl": "https://mibusinessregistry.lara.state.mi.us",
    "infoUrl": "https://www.michigan.gov/lara/bureau-list/cscl/corps/limited-liability-co",
    "feeUsd": 50,
    "feeNote": "Articles of Organization (form CD-700, per the state form)",
    "mode": "online",
    "note": ""
  },
  {
    "code": "MN",
    "name": "Minnesota",
    "slug": "minnesota",
    "agency": "Secretary of State",
    "portalUrl": "https://mblsportal.sos.mn.gov",
    "infoUrl": "http://www.sos.state.mn.us/business-liens/business-filing-and-certification-fee-schedule/",
    "feeUsd": 155,
    "feeNote": "Articles of Organization, online (mail is $135)",
    "mode": "online",
    "note": ""
  },
  {
    "code": "MS",
    "name": "Mississippi",
    "slug": "mississippi",
    "agency": "Secretary of State",
    "portalUrl": "https://corp.sos.ms.gov/corp/portal/c/page/corpNewFilings/portal.aspx",
    "infoUrl": "https://www.sos.ms.gov/content/documents/Business/FeeSchedule.pdf",
    "feeUsd": 50,
    "feeNote": "Certificate of Formation (F0100)",
    "mode": "online",
    "note": "Mississippi documents can only be filed in the online system. Register a filing account first."
  },
  {
    "code": "MO",
    "name": "Missouri",
    "slug": "missouri",
    "agency": "Secretary of State",
    "portalUrl": "https://bsd.sos.mo.gov/",
    "infoUrl": "https://www.sos.mo.gov/CMSImages/Business/BRSGuides/RegisteringaLLC.pdf",
    "feeUsd": 50,
    "feeNote": "Certificate of LLC, online ($105 on paper)",
    "mode": "online",
    "note": ""
  },
  {
    "code": "MT",
    "name": "Montana",
    "slug": "montana",
    "agency": "Secretary of State",
    "portalUrl": "https://biz.sosmt.gov/",
    "infoUrl": "https://sosmt.gov/business/fees/",
    "feeUsd": 35,
    "feeNote": "Articles of Organization (verify extra per-item fees)",
    "mode": "online",
    "note": "Sign in to the portal to register."
  },
  {
    "code": "NE",
    "name": "Nebraska",
    "slug": "nebraska",
    "agency": "Secretary of State",
    "portalUrl": "https://www.nebraska.gov/apps-sos-edocs/",
    "infoUrl": "https://sos.nebraska.gov/business-services/forms-and-fee-information",
    "feeUsd": 100,
    "feeNote": "Certificate of Organization online ($110 in office), per a 2022 form",
    "mode": "mail_only",
    "note": "The online filing page says submissions are unavailable while the state moves to a new system. Check again before filing."
  },
  {
    "code": "NV",
    "name": "Nevada",
    "slug": "nevada",
    "agency": "Secretary of State (SilverFlume)",
    "portalUrl": "https://www.nvsilverflume.gov/home",
    "infoUrl": "https://www.nvsos.gov/businesses/commercial-recordings/forms-fees/all-business-forms",
    "feeUsd": 225,
    "feeNote": "Articles $75 + initial list $150 (per formation instructions). Also needs a state business license; verify",
    "mode": "online",
    "note": "Most filings are done in SilverFlume."
  },
  {
    "code": "NH",
    "name": "New Hampshire",
    "slug": "new-hampshire",
    "agency": "Secretary of State (QuickStart)",
    "portalUrl": "https://quickstart.sos.nh.gov/online",
    "infoUrl": "https://quickstart.sos.nh.gov/online/Home/FillingFee",
    "feeUsd": 100,
    "feeNote": "Certificate of Formation (+$2 handling)",
    "mode": "online",
    "note": ""
  },
  {
    "code": "NJ",
    "name": "New Jersey",
    "slug": "new-jersey",
    "agency": "Division of Revenue and Enterprise Services",
    "portalUrl": "https://www.njportal.com/DOR/BusinessFormation",
    "infoUrl": "https://www.nj.gov/treasury/revenue/gettingregistered.shtml",
    "feeUsd": 100,
    "feeNote": "Certificate of formation (nj.gov fee schedule)",
    "mode": "online",
    "note": ""
  },
  {
    "code": "NM",
    "name": "New Mexico",
    "slug": "new-mexico",
    "agency": "Secretary of State",
    "portalUrl": "https://enterprise.sos.nm.gov/",
    "infoUrl": "https://www.sos.nm.gov/business-services/",
    "feeUsd": 50,
    "feeNote": "Articles of Organization, non-refundable application fee",
    "mode": "online",
    "note": "The SOS says all business filings are online only."
  },
  {
    "code": "NY",
    "name": "New York",
    "slug": "new-york",
    "agency": "Department of State",
    "portalUrl": "https://dos.ny.gov/forming-limited-liability-company-new-york",
    "infoUrl": "https://dos.ny.gov/articles-organization-domestic-limited-liability-company-0",
    "feeUsd": 200,
    "feeNote": "Articles of Organization",
    "mode": "online",
    "note": "New York has a publication requirement after filing, with a separate cost."
  },
  {
    "code": "NC",
    "name": "North Carolina",
    "slug": "north-carolina",
    "agency": "Secretary of State",
    "portalUrl": "https://sosnc.gov/divisions/business_registration/business_creation_home",
    "infoUrl": "https://sosnc.gov/fees/by_title/_Business_Registration_limited_liability_companies",
    "feeUsd": 125,
    "feeNote": "Articles of Organization",
    "mode": "online",
    "note": ""
  },
  {
    "code": "ND",
    "name": "North Dakota",
    "slug": "north-dakota",
    "agency": "Secretary of State (FirstStop)",
    "portalUrl": "https://firststop.sos.nd.gov/",
    "infoUrl": "https://www.sos.nd.gov/business/business-services/business-structures/limited-liability-company-llc",
    "feeUsd": 135,
    "feeNote": "Registration (domestic)",
    "mode": "online",
    "note": ""
  },
  {
    "code": "OH",
    "name": "Ohio",
    "slug": "ohio",
    "agency": "Secretary of State",
    "portalUrl": "https://www.ohiosos.gov/businesses/filing-forms--fee-schedule/business-central-forms/",
    "infoUrl": "https://www.ohiosos.gov/businesses/filing-forms--fee-schedule/",
    "feeUsd": 99,
    "feeNote": "Articles of Organization (form 533A, 2014 sheet; verify)",
    "mode": "online",
    "note": ""
  },
  {
    "code": "OK",
    "name": "Oklahoma",
    "slug": "oklahoma",
    "agency": "Secretary of State",
    "portalUrl": "https://oklahoma.gov/sos/businesses/business-services/forms.html",
    "infoUrl": "https://oklahoma.gov/sos/businesses/business-services/fees.html",
    "feeUsd": 100,
    "feeNote": "Articles of Organization",
    "mode": "online",
    "note": "Pick the ONLINE link next to the LLC form."
  },
  {
    "code": "OR",
    "name": "Oregon",
    "slug": "oregon",
    "agency": "Secretary of State, Corporation Division",
    "portalUrl": "https://sos.oregon.gov/business/pages/domestic-limited-liability-companies-forms.aspx",
    "infoUrl": "https://sos.oregon.gov/business/Documents/business-registry-forms/br-fee-schedule.pdf",
    "feeUsd": 100,
    "feeNote": "Articles of Organization",
    "mode": "online",
    "note": ""
  },
  {
    "code": "PA",
    "name": "Pennsylvania",
    "slug": "pennsylvania",
    "agency": "Department of State",
    "portalUrl": "https://hub.business.pa.gov/Home/HelpCenterDetail/RegisteraPADomesticLLC",
    "infoUrl": "https://www.pa.gov/agencies/dos/programs/business/fees-and-payments",
    "feeUsd": 125,
    "feeNote": "Certificate of Organization (form 15 Pa.C.S. 8821)",
    "mode": "online",
    "note": "Filed in the PA Business One-Stop Hub."
  },
  {
    "code": "RI",
    "name": "Rhode Island",
    "slug": "rhode-island",
    "agency": "Department of State, Business Services",
    "portalUrl": "https://business.sos.ri.gov/CorpWeb/CorpSearch/CorpSearch.aspx",
    "infoUrl": "https://docs.sos.ri.gov/documents/BusinessServices/LLCArticlesOfOrganizationFilingGuide.pdf",
    "feeUsd": 150,
    "feeNote": "Articles of Organization",
    "mode": "online",
    "note": ""
  },
  {
    "code": "SC",
    "name": "South Carolina",
    "slug": "south-carolina",
    "agency": "Secretary of State",
    "portalUrl": "https://businessfilings.sc.gov/",
    "infoUrl": "https://sos.sc.gov/online-filings/business-entities",
    "feeUsd": null,
    "feeNote": "",
    "mode": "online",
    "note": "Fee not read from an official page this run. The portal shows it before payment. Official mail warns of scam solicitations."
  },
  {
    "code": "SD",
    "name": "South Dakota",
    "slug": "south-dakota",
    "agency": "Secretary of State",
    "portalUrl": "https://sosenterprise.sd.gov/BusinessServices/Default.aspx",
    "infoUrl": "https://sdsos.gov/business-services/corporations/corporate-fees.aspx",
    "feeUsd": 150,
    "feeNote": "Articles of Organization filed online ($165 on paper)",
    "mode": "online",
    "note": ""
  },
  {
    "code": "TN",
    "name": "Tennessee",
    "slug": "tennessee",
    "agency": "Secretary of State (TNCaB)",
    "portalUrl": "https://tncab.tnsos.gov/portal/",
    "infoUrl": "https://sos.tn.gov/businesses/services/business-forms-fees",
    "feeUsd": 300,
    "feeNote": "Articles of Organization: $50 per member, min $300, max $3,000",
    "mode": "online",
    "note": "Create a TNCaB account the first time."
  },
  {
    "code": "TX",
    "name": "Texas",
    "slug": "texas",
    "agency": "Secretary of State (SOSDirect)",
    "portalUrl": "https://www.sos.state.tx.us/corp/forms_boc.shtml",
    "infoUrl": "https://www.sos.texas.gov/business/fee-schedule",
    "feeUsd": 300,
    "feeNote": "Certificate of Formation (form 205)",
    "mode": "online",
    "note": "Online filing runs through SOSDirect with a paid account."
  },
  {
    "code": "UT",
    "name": "Utah",
    "slug": "utah",
    "agency": "Division of Corporations and Commercial Code",
    "portalUrl": "https://businessregistration.utah.gov/",
    "infoUrl": "https://commerce.utah.gov/corporations/business-entities/domestic-limited-liability-company/",
    "feeUsd": 59,
    "feeNote": "Certificate of Organization (state fee sheet, 2023; verify)",
    "mode": "online",
    "note": "Most filings are approved instantly."
  },
  {
    "code": "VT",
    "name": "Vermont",
    "slug": "vermont",
    "agency": "Secretary of State",
    "portalUrl": "https://bizfilings.vermont.gov/online/",
    "infoUrl": "https://sos.vermont.gov/business-services/fees-statutes",
    "feeUsd": 155,
    "feeNote": "Articles of Organization (11 V.S.A. 4023)",
    "mode": "online",
    "note": ""
  },
  {
    "code": "VA",
    "name": "Virginia",
    "slug": "virginia",
    "agency": "State Corporation Commission",
    "portalUrl": "https://cis.scc.virginia.gov",
    "infoUrl": "https://www.scc.virginia.gov/businesses/forms-and-fees/virginia-limited-liability-companies/",
    "feeUsd": 100,
    "feeNote": "Articles of Organization",
    "mode": "online",
    "note": ""
  },
  {
    "code": "WA",
    "name": "Washington",
    "slug": "washington",
    "agency": "Secretary of State, Corporations and Charities",
    "portalUrl": "https://ccfs.sos.wa.gov",
    "infoUrl": "https://www.sos.wa.gov/corporations-charities/business-entities/online-filing-instructions/start-domestic-wa-limited-liability-company-llc-online",
    "feeUsd": 200,
    "feeNote": "Certificate of Formation online ($180 by mail)",
    "mode": "online",
    "note": "Also needs a Washington business license separately."
  },
  {
    "code": "WV",
    "name": "West Virginia",
    "slug": "west-virginia",
    "agency": "Secretary of State (One Stop Business Portal)",
    "portalUrl": "https://onestop.wv.gov",
    "infoUrl": "https://sos.wv.gov/register-new-wv-business",
    "feeUsd": 100,
    "feeNote": "Articles of Organization",
    "mode": "online",
    "note": "Create a user account in the portal."
  },
  {
    "code": "WI",
    "name": "Wisconsin",
    "slug": "wisconsin",
    "agency": "Dept. of Financial Institutions",
    "portalUrl": "https://apps.dfi.wi.gov/apps/CorpFormation/directions.aspx?type=12",
    "infoUrl": "https://dfi.wi.gov/Pages/BusinessServices/BusinessEntities/Fees.aspx",
    "feeUsd": 130,
    "feeNote": "Articles of Organization online ($170 on paper)",
    "mode": "online",
    "note": ""
  },
  {
    "code": "WY",
    "name": "Wyoming",
    "slug": "wyoming",
    "agency": "Secretary of State",
    "portalUrl": "https://wyobiz.wyo.gov/Business/RegistrationInstr.aspx",
    "infoUrl": "https://sos.wyo.gov/Business/Docs/BusinessFees.pdf",
    "feeUsd": 100,
    "feeNote": "Articles of Organization",
    "mode": "online",
    "note": ""
  }
];

export function llcState(input: string): LlcState | undefined {
  const q = input.trim().toLowerCase();
  return LLC_STATES.find((s) => s.code.toLowerCase() === q || s.slug === q || s.name.toLowerCase() === q);
}

export function llcFeeLabel(s: LlcState): string {
  return s.feeUsd == null ? "Verify on the state site" : `$${s.feeUsd}`;
}

export interface LlcAnswers {
  state: string;
  name: string;
  registeredAgent?: string;
  legalFirstName?: string;
  legalLastName?: string;
  email?: string;
  phone?: string;
  addressLine1?: string;
  city?: string;
  region?: string;
  postalCode?: string;
}

/**
 * Copy-ready hand-off for a state LLC filing. Some state portals (Illinois is
 * confirmed) refuse the runner's datacenter browser, so LLC formation hands the
 * artist the official link and every answer to paste. No SSN or tax ID is used:
 * a state LLC filing does not need one. The state fee is paid by the artist.
 */
export function buildLlcHandoff(a: LlcAnswers) {
  const st = llcState(a.state);
  if (!st) return null;
  const missing: string[] = [];
  const row = (label: string, v?: string) => {
    if (!v || !v.trim()) { missing.push(label); return `${label}: [add this]`; }
    return `${label}: ${v.trim()}`;
  };
  const person = [a.legalFirstName, a.legalLastName].filter(Boolean).join(" ");
  const address = [a.addressLine1, a.city, [a.region, a.postalCode].filter(Boolean).join(" ")].filter((x) => x && x.trim()).join(", ");
  const lines = [
    row("LLC name", a.name),
    row("Registered agent", a.registeredAgent && a.registeredAgent !== "self" ? a.registeredAgent : person ? `${person} (yourself, at the address below)` : ""),
    row("Your name (organizer)", person),
    row("Address", address),
    row("Email", a.email),
    row("Phone", a.phone),
  ];
  const mail = st.mode === "mail_only";
  const feeLabel = llcFeeLabel(st);
  const reply = [
    `Here is your ${st.name} LLC filing, ready to paste. I can't open this state's site for you from here, so you file it yourself. Everything you need is below.`,
    "",
    `1. Open the official site: ${st.portalUrl}`,
    mail ? `   (${st.name} files by mail. Instructions: ${st.infoUrl})` : `   (${st.agency}. Instructions: ${st.infoUrl})`,
    "2. Paste these answers:",
    ...lines.map((l) => `   - ${l}`),
    `3. Pay the state fee yourself on the state site: ${feeLabel}${st.feeNote ? ` (${st.feeNote})` : ""}. ${st.note}`.trim(),
    "4. Save the confirmation they give you. Come back and I'll help with your EIN next.",
    "",
    "No Social Security number is needed for the state filing. The EIN comes after, on the IRS site, and you type that yourself.",
  ].join("\n");
  return { state: st.name, portal_url: st.portalUrl, info_url: st.infoUrl, fee: feeLabel, missing_fields: missing, reply_template: reply };
}
